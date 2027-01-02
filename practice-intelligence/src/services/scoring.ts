import type { HintLevel } from '@/types';

/** Points available for each part of a challenge. They add up to 100. */
export const scoring = { correctness: 50, independence: 25, diagnosis: 15, pace: 10 } as const;

/** What opening each hint level costs, per fault. */
export const hintPoints: Record<HintLevel, number> = { 1: 2, 2: 3, 3: 7 };

/** Total cost for one fault when the deepest hint opened was `level`. */
export const hintCost = (level: 0 | HintLevel) =>
  ([1, 2, 3] as const).reduce((sum, step) => sum + (step <= level ? hintPoints[step] : 0), 0);

/** Full marks within the suggested time, falling evenly to none at three times that. */
export const paceScore = (elapsedSeconds: number, targetMinutes: number) =>
  Math.round(scoring.pace * Math.min(1, Math.max(0, (3 - elapsedSeconds / 60 / targetMinutes) / 2)));
