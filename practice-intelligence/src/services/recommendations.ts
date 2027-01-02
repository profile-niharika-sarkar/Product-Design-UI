import { challenges } from '@/data/challenges';
import { findLesson } from '@/data/paths';
import { skillName } from '@/data/skills';
import type { Attempt, ChallengeSummary, LearnerState, Level, Recommendation, RecommendationFactor } from '@/types';
import { plural, relativeDay } from '@/utils/dates';
import { attemptsIn, completedLessonIds, findCompletedLessons, usedSolution } from './progress';
import { lowestSkill, skillLevels, type SkillLevels } from './skills';

/** Points each factor can add. They add up to 100. */
export const weights: Record<RecommendationFactor, number> = { 'knowledge-gap': 35, retry: 25, path: 20, 'level-fit': 20 };
const order = Object.keys(weights) as RecommendationFactor[];

/** The skill level each difficulty suits, and how far above the learner the ideal challenge sits. */
const suits: Record<Level, number> = { beginner: 30, intermediate: 60, advanced: 85 };
const stretch = 15;



interface Factor {
  factor: RecommendationFactor;
  /** 0 to 1. */
  strength: number;
  text: string;
}

/**
 * Playable challenges the learner is ready for, best first. The reasons shown are the factors that
 * produced the ranking, so the explanation can't disagree with the order.
 */
export function recommend(state: Pick<LearnerState, 'baseline' | 'events'>, now: Date): Recommendation[] {
  const { baseline, events } = state;
  const lessons = completedLessonIds(events);
  const levels = skillLevels(baseline, events);
  const attempts = attemptsIn(events);
  const latest = (id: string) => attempts.findLast((attempt) => attempt.challengeId === id);

  const ready = challenges.filter(
    (challenge) => challenge.playable && challenge.prerequisiteLessonIds.every((id) => lessons.has(id)),
  );
  const open = ready.filter((challenge) => {
    const last = latest(challenge.id);
    return !last || last.outcome === 'abandoned' || usedSolution(last);
  });

  // Everything solved unaided: offer the ones that took most help, so there is always a next step.
  if (open.length === 0) {
    return ready
      .map((challenge) => ({ challenge, last: latest(challenge.id)! }))
      .sort((a, b) => a.last.score.independence - b.last.score.independence || a.last.score.total - b.last.score.total)
      .map(({ challenge, last }) => ({
        challengeId: challenge.id,
        score: 100 - last.score.total,
        factors: [],
        reasons: [
          {
            factor: 'retry',
            text: last.hintsUsed.length > 0 ? `You opened ${plural(last.hintsUsed.length, 'hint')} last time. Try it unaided` : `You scored ${last.score.total}. Try to beat it`,
          },
        ],
      }));
  }

  return open
    .map((challenge): Recommendation => {
      const factors = [
        gap(challenge, levels),
        retry(latest(challenge.id), now),
        path(challenge, events),
        fit(challenge, levels),
      ].filter((factor) => factor !== undefined);
      // Whole points, so that what is shown adds up to what was ranked.
      const points = order.map((factor) => {
        const strength = factors.find((item) => item.factor === factor)?.strength ?? 0;
        return { factor, points: Math.round(weights[factor] * strength), of: weights[factor] };
      });
      return {
        challengeId: challenge.id,
        score: points.reduce((sum, item) => sum + item.points, 0),
        factors: points,
        reasons: factors
          .filter(({ strength }) => strength >= 0.4)
          .sort((a, b) => weights[b.factor] * b.strength - weights[a.factor] * a.strength)
          .slice(0, 3)
          .map(({ factor, text }) => ({ factor, text })),
      };
    })
    .sort((a, b) => b.score - a.score);
}

/** Playable challenges the learner isn't ready for, with the lessons in the way. Nearest first. */
export function upcoming({ events }: Pick<LearnerState, 'events'>) {
  const done = completedLessonIds(events);
  return challenges
    .filter((challenge) => challenge.playable)
    .map((challenge) => ({ challenge, missing: challenge.prerequisiteLessonIds.filter((id) => !done.has(id)).flatMap((id) => findLesson(id) ?? []) }))
    .filter(({ missing }) => missing.length > 0)
    .sort((a, b) => a.missing.length - b.missing.length);
}

function gap(challenge: ChallengeSummary, levels: SkillLevels): Factor {
  const weakest = [challenge.primarySkill, ...challenge.secondarySkills].reduce((low, id) => (levels[id] < levels[low] ? id : low));
  const level = Math.round(levels[weakest]);
  const isLowest = lowestSkill(levels)[0] === weakest;
  return {
    factor: 'knowledge-gap',
    strength: 1 - levels[weakest] / 100,
    text: isLowest ? `${skillName(weakest)} is your lowest skill, at ${level}` : `Builds ${skillName(weakest)}, where you are at ${level}`,
  };
}

function retry(last: Attempt | undefined, now: Date): Factor | undefined {
  if (!last) return undefined;
  const when = relativeDay(last.finishedAt, now);
  return {
    factor: 'retry',
    strength: 1,
    text:
      last.outcome === 'abandoned'
        ? `You left this one unfinished (${when})`
        : `You needed the full solution last time (${when}). Try it unaided`,
  };
}

function path(challenge: ChallengeSummary, events: LearnerState['events']): Factor | undefined {
  // The newest lesson that leads to practice counts most.
  const leading = findCompletedLessons(events).filter((lesson) => lesson.practiceChallengeId);
  const index = leading.findIndex((lesson) => lesson.practiceChallengeId === challenge.id);
  if (index < 0) return undefined;
  const { lesson } = findLesson(leading[index]!.id)!;
  return { factor: 'path', strength: 1 / (index + 1), text: `Follows your “${lesson.title}” lesson` };
}

function fit(challenge: ChallengeSummary, levels: SkillLevels): Factor {
  const level = levels[challenge.primarySkill];
  const suited = suits[challenge.difficulty];
  return {
    factor: 'level-fit',
    strength: Math.max(0, 1 - Math.abs(suited - (level + stretch)) / 50),
    text: suited > level + 5 ? 'A step above your current level' : suited < level - 5 ? 'Comfortable at your current level' : 'Matches your current level',
  };
}
