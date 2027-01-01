import { findChallenge } from '@/data/challenges';
import { skills } from '@/data/skills';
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
