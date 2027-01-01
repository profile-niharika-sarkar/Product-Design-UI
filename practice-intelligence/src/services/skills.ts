import { findChallenge } from '@/data/challenges';
import type { ActivityEvent, Level, SkillId } from '@/types';

/** The highest level each difficulty can prove. Easy challenges can't make anyone an expert. */
const ceiling: Record<Level, number> = { beginner: 60, intermediate: 80, advanced: 100 };
const primaryRate = 0.3;
const secondaryRate = 0.15;

export type SkillLevels = Record<SkillId, number>;

/** Replays completed challenges over the baseline. Levels never fall, and lessons don't raise them. */
export function skillLevels(baseline: SkillLevels, events: ActivityEvent[]): SkillLevels {
  const levels = { ...baseline };
  for (const event of events) {
    if (event.kind !== 'challenge-finished' || event.attempt.outcome !== 'completed') continue;
    const challenge = findChallenge(event.attempt.challengeId);
    if (!challenge) continue;
    const evidence = (ceiling[challenge.difficulty] * event.attempt.score.total) / 100;
    const raise = (id: SkillId, rate: number) => {
      levels[id] += rate * Math.max(0, evidence - levels[id]);
    };
    raise(challenge.primarySkill, primaryRate);
    challenge.secondarySkills.forEach((id) => raise(id, secondaryRate));
  }
  return levels;
}

export const lowestSkill = (levels: SkillLevels) =>
  (Object.entries(levels) as [SkillId, number][]).reduce((low, entry) => (entry[1] < low[1] ? entry : low));
