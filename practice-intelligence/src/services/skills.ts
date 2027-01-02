import { findChallenge } from '@/data/challenges';
import { skills } from '@/data/skills';
import type { ActivityEvent, Attempt, Level, SkillId } from '@/types';
import { attemptsIn } from './progress';

/** The highest level each difficulty can prove. Easy challenges can't make anyone an expert. */
const ceiling: Record<Level, number> = { beginner: 60, intermediate: 80, advanced: 100 };
const primaryRate = 0.3;
const secondaryRate = 0.15;

export type SkillLevels = Record<SkillId, number>;

/** One solved challenge, and the skill levels on either side of it. */
export interface LevelStep {
  attempt: Attempt;
  before: SkillLevels;
  after: SkillLevels;
}

/** Replays completed challenges over the baseline. Levels never fall, and lessons don't raise them. */
export function levelSteps(baseline: SkillLevels, events: ActivityEvent[]): LevelStep[] {
  let levels = baseline;
  return attemptsIn(events).flatMap((attempt) => {
    const challenge = findChallenge(attempt.challengeId);
    if (attempt.outcome !== 'completed' || !challenge) return [];
    const before = levels;
    const evidence = (ceiling[challenge.difficulty] * attempt.score.total) / 100;
    const raised = (id: SkillId, rate: number) => ({ [id]: before[id] + rate * Math.max(0, evidence - before[id]) });
    levels = { ...before, ...Object.assign({}, ...challenge.secondarySkills.map((id) => raised(id, secondaryRate))), ...raised(challenge.primarySkill, primaryRate) };
    return [{ attempt, before, after: levels }];
  });
}

export const skillLevels = (baseline: SkillLevels, events: ActivityEvent[]): SkillLevels => levelSteps(baseline, events).at(-1)?.after ?? baseline;

export const lowestSkill = (levels: SkillLevels) =>
  (Object.entries(levels) as [SkillId, number][]).reduce((low, entry) => (entry[1] < low[1] ? entry : low));

export interface SkillProgress {
  id: SkillId;
  name: string;
  level: number;
  /** Points gained since `since`. Levels never fall, so this is never negative. */
  gained: number;
  /** Different challenges solved that practise this skill. */
  solved: number;
}

/** Weakest first, since that is where practice helps most. */
export function skillProgress(baseline: SkillLevels, events: ActivityEvent[], since: Date): SkillProgress[] {
  const now = skillLevels(baseline, events);
  const then = skillLevels(baseline, events.filter((event) => new Date(event.at) < since));
  const solved = new Set(
    events.flatMap((event) => (event.kind === 'challenge-finished' && event.attempt.outcome === 'completed' ? [event.attempt.challengeId] : [])),
  );
  return skills
    .map(({ id, name }) => ({
      id,
      name,
      level: Math.round(now[id]),
      // From the rounded levels, so that the numbers on screen always add up.
      gained: Math.round(now[id]) - Math.round(then[id]),
      solved: [...solved].filter((challengeId) => {
        const challenge = findChallenge(challengeId);
        return challenge && [challenge.primarySkill, ...challenge.secondarySkills].includes(id);
      }).length,
    }))
    .sort((a, b) => a.level - b.level);
}
