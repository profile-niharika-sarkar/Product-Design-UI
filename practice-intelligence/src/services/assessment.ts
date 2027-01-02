import { challenges, findChallenge } from '@/data/challenges';
import { allLessons, lessonPath } from '@/data/paths';
import { skills } from '@/data/skills';
import type { ActivityEvent, ChallengeSummary, Concept, LearnerState, SkillId } from '@/types';
import { attemptsIn, completedChallengeIds, completedLessonIds, usedSolution } from './progress';
import { levelSteps, skillLevels, type LevelStep } from './skills';

/** What a level means in practice. */
const bands = [
  { from: 80, name: 'Strong', meaning: 'Solves hard problems with little or no help.' },
  { from: 60, name: 'Independent', meaning: 'Handles the usual faults alone.' },
  { from: 40, name: 'Developing', meaning: 'Solves everyday problems, sometimes with a hint.' },
  { from: 0, name: 'Starting', meaning: 'Knows the ideas and needs guided practice.' },
];
export const bandFor = (level: number) => bands.find(({ from }) => level >= from)!;

/**
 * `shown`: solved a challenge that needs it, without the full solution. `practise`: tried one, but
 * left it or needed the solution. `studied`: read about it only. `new`: none of these.
 */
export type ConceptStatus = 'shown' | 'practise' | 'studied' | 'new';

export interface ConceptStep {
  label: string;
  to: string;
  /** False when it leads to a challenge that can only be read about here. */
  ready: boolean;
}

export interface ConceptProgress {
  concept: Concept;
  status: ConceptStatus;
  /** Where that came from, in words. */
  evidence: string;
  /** What would move it on. Absent once it has been shown. */
  next?: ConceptStep;
}

export function conceptProgress(concept: Concept, events: ActivityEvent[]): ConceptProgress {
  const practises = (challenge: ChallengeSummary | undefined) => challenge?.conceptIds.includes(concept.id) ?? false;
  const attempts = attemptsIn(events).filter((attempt) => practises(findChallenge(attempt.challengeId)));
  const proof = attempts.findLast((attempt) => attempt.outcome === 'completed' && !usedSolution(attempt));
  if (proof) return { concept, status: 'shown', evidence: `Shown in “${findChallenge(proof.challengeId)!.title}”` };

  const done = completedLessonIds(events);
  const lessons = allLessons.filter(({ lesson }) => lesson.conceptIds.includes(concept.id));
  const unread = lessons.find(({ lesson }) => !done.has(lesson.id));
  const studied = lessons.some(({ lesson }) => done.has(lesson.id));
  const last = attempts.at(-1);

  // Something playable first; otherwise a briefing is better than nothing.
  const practice = challenges.filter(practises).toSorted((a, b) => Number(b.playable) - Number(a.playable))[0];
  const practise: ConceptStep | undefined = practice && { label: practice.playable ? (last ? 'Try it again' : 'Practise it') : 'Read the briefing', to: `/challenges/${practice.id}`, ready: practice.playable };
  const read: ConceptStep | undefined = unread && { label: 'Read the lesson', to: lessonPath(unread.module.id, unread.lesson.id), ready: true };
  const sandbox: ConceptStep = { label: 'Try it in the sandbox', to: '/labs', ready: true };

  if (last) {
    const title = findChallenge(last.challengeId)!.title;
    return { concept, status: 'practise', evidence: last.outcome === 'abandoned' ? `You left “${title}” unfinished` : `“${title}” took the full solution`, next: practise };
  }
  if (studied) return { concept, status: 'studied', evidence: 'Lesson read, not used in a challenge yet', next: practise ?? sandbox };
  return { concept, status: 'new', evidence: 'Not studied or practised yet', next: read ?? practise ?? sandbox };
}

const urgency: Record<ConceptStatus, number> = { practise: 0, studied: 1, new: 2, shown: 3 };

/**
 * The concepts where practice helps most. Those that can be worked on here come first; among them,
 * tried and not managed, then read but unproven, then new, each with the weakest skill first.
 */
export function knowledgeGaps({ baseline, events }: Pick<LearnerState, 'baseline' | 'events'>, count = 3): ConceptProgress[] {
  const levels = skillLevels(baseline, events);
  return skills
    .toSorted((a, b) => levels[a.id] - levels[b.id])
    .flatMap((skill) => skill.concepts.map((concept) => conceptProgress(concept, events)))
    .filter(({ status }) => status !== 'shown')
    .toSorted((a, b) => Number(b.next?.ready) - Number(a.next?.ready) || urgency[a.status] - urgency[b.status])
    .slice(0, count);
}

/** The solved challenges behind a level, newest first. */
export const levelHistory = ({ baseline, events }: Pick<LearnerState, 'baseline' | 'events'>, skill: SkillId): LevelStep[] =>
  levelSteps(baseline, events)
    .filter(({ attempt }) => {
      const challenge = findChallenge(attempt.challengeId)!;
      return challenge.primarySkill === skill || challenge.secondarySkills.includes(skill);
    })
    .toReversed();

/** Challenges that could still raise a skill: unsolved ones, playable first. */
export function challengesFor(skill: SkillId, events: ActivityEvent[], count = 2): ChallengeSummary[] {
  const solved = completedChallengeIds(events);
  return challenges
    .filter((challenge) => !solved.has(challenge.id) && (challenge.primarySkill === skill || challenge.secondarySkills.includes(skill)))
    .toSorted((a, b) => Number(b.playable) - Number(a.playable))
    .slice(0, count);
}
