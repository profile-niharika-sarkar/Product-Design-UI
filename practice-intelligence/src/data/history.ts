import type { ActivityEvent, HintLevel, PersonaId } from '@/types';
import { daysBefore } from '@/utils/dates';
import { hintCost, paceScore, scoring } from '@/services/scoring';
import { findChallenge } from './challenges';
import { findLesson } from './paths';

interface SeedAttempt {
  day: number;
  challengeId: string;
  /** Omitted when the learner gave up. */
  score?: number;
  minutes: number;
  /** Highest hint level opened. */
  hint?: HintLevel;
}

interface Seed {
  lessons: [day: number, lessonId: string][];
  attempts: SeedAttempt[];
  labs: [day: number, minutes: number][];
}

/** Invented but consistent histories. `day` is days before the learner is first opened. */
const seeds: Record<PersonaId, Seed> = {
  beginner: {
    lessons: [
      [24, 'cluster-basics'],
      [22, 'first-pod'],
      [17, 'pod-status'],
      [9, 'deployments'],
      [4, 'rollouts'],
      [2, 'images'],
      [1, 'labels'],
    ],
    attempts: [
      { day: 26, challengeId: 'permission-denied', score: 64, minutes: 28, hint: 3 },
      { day: 20, challengeId: 'disk-full', score: 75, minutes: 24, hint: 2 },
      { day: 15, challengeId: 'first-pod-check', score: 84, minutes: 14, hint: 1 },
      { day: 11, challengeId: 'dns-lookup', minutes: 22, hint: 2 },
      { day: 8, challengeId: 'container-exits', score: 82, minutes: 12, hint: 1 },
      { day: 3, challengeId: 'container-exits', score: 93, minutes: 9 },
    ],
    labs: [
      [22, 15],
      [17, 18],
      [9, 20],
      [4, 22],
      [3, 16],
      [2, 24],
      [1, 18],
    ],
  },
  intermediate: {
    lessons: [
      [28, 'cluster-basics'],
      [28, 'first-pod'],
      [27, 'pod-status'],
      [21, 'deployments'],
      [20, 'rollouts'],
      [13, 'images'],
      [12, 'labels'],
      [6, 'services'],
      [5, 'cluster-dns'],
      [4, 'triage'],
    ],
    attempts: [
      { day: 27, challengeId: 'disk-full', score: 96, minutes: 21 },
      { day: 21, challengeId: 'scale-for-the-sale', score: 97, minutes: 13 },
      { day: 19, challengeId: 'crash-loop', score: 71, minutes: 17, hint: 3 },
      { day: 14, challengeId: 'slim-image', score: 88, minutes: 27, hint: 1 },
      { day: 7, challengeId: 'private-subnet', minutes: 31, hint: 1 },
      { day: 5, challengeId: 'missing-setting', score: 92, minutes: 21 },
      { day: 2, challengeId: 'private-subnet', score: 85, minutes: 24, hint: 2 },
      { day: 1, challengeId: 'stuck-pipeline', score: 95, minutes: 11 },
    ],
    labs: [
      [20, 35],
      [13, 30],
      [6, 25],
      [2, 20],
    ],
  },
};

export function seedEvents(id: PersonaId, now: Date): ActivityEvent[] {
  const { lessons, attempts, labs } = seeds[id];
  const events: ActivityEvent[] = [
    ...lessons.map(([day, lessonId], index): ActivityEvent => ({
      kind: 'lesson-completed',
      at: daysBefore(now, day, 19, index % 2 ? 40 : 10).toISOString(),
      lessonId,
      minutes: findLesson(lessonId)!.lesson.minutes,
    })),
    ...labs.map(([day, minutes]): ActivityEvent => ({
      kind: 'lab-used',
      at: daysBefore(now, day, 19, 50).toISOString(),
      labId: 'kubernetes-sandbox',
      minutes,
    })),
    ...attempts.map((seed): ActivityEvent => {
      const at = daysBefore(now, seed.day, 20, 15).toISOString();
      return { kind: 'challenge-finished', at, attempt: toAttempt(seed, at) };
    }),
  ];
  return events.sort((a, b) => a.at.localeCompare(b.at));
}

function toAttempt({ day, challengeId, score, minutes, hint = 0 as HintLevel }: SeedAttempt, finishedAt: string) {
  const completed = score !== undefined;
  const total = score ?? 0;
  // Split the way a real result is: everything follows the scoring rules, and diagnosis is what remains.
  const independence = completed ? scoring.independence - hintCost(hint) : 0;
  const pace = completed ? paceScore(minutes * 60, findChallenge(challengeId)!.targetMinutes) : 0;
  const diagnosis = completed ? total - scoring.correctness - independence - pace : 0;
  const levels = ([1, 2, 3] as const).filter((level) => level <= hint);
  return {
    id: `seed-${challengeId}-${day}`,
    challengeId,
    outcome: completed ? ('completed' as const) : ('abandoned' as const),
    finishedAt,
    elapsedSeconds: minutes * 60,
    commandsRun: minutes + 3,
    validationAttempts: completed ? (hint ? 2 : 1) : 0,
    errorsSeen: ['main-fault'],
    hintsUsed: levels.map((level) => ({ errorId: 'main-fault', level, atCommandCount: 2 + level * 2 })),
    completedTaskIds: [],
    score: { correctness: completed ? scoring.correctness : 0, independence, diagnosis, pace, total },
  };
}
