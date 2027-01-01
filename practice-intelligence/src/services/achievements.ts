import { findChallenge } from '@/data/challenges';
import type { ActivityEvent } from '@/types';
import { dayKey, daysBefore } from '@/utils/dates';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  earnedAt: string;
}

const definitions: { id: string; title: string; description: string; reached: (events: ActivityEvent[]) => boolean }[] = [
  {
    id: 'first-fix',
    title: 'First fix',
    description: 'Completed a challenge',
    reached: (events) => completed(events).length >= 1,
  },
  {
    id: 'on-your-own',
    title: 'On your own',
    description: 'Solved a challenge without opening a hint',
    reached: (events) => completed(events).some((attempt) => attempt.hintsUsed.length === 0),
  },
  {
    id: 'came-back',
    title: 'Came back stronger',
    description: 'Beat your earlier score on the same challenge, or finished one you had left',
    reached: (events) => {
      const best = new Map<string, number>();
      return attempts(events).some((attempt) => {
        const before = best.get(attempt.challengeId);
        best.set(attempt.challengeId, Math.max(before ?? 0, attempt.score.total));
        return before !== undefined && attempt.score.total > before;
      });
    },
  },
  {
    id: 'three-skills',
    title: 'Three skills',
    description: 'Completed challenges in three different skills',
    reached: (events) => new Set(completed(events).map((attempt) => findChallenge(attempt.challengeId)?.primarySkill)).size >= 3,
  },
  {
    id: 'four-day-streak',
    title: 'Four in a row',
    description: 'Learned on four consecutive days',
    reached: (events) => {
      const days = new Set(events.map((event) => dayKey(new Date(event.at))));
      const last = events.at(-1);
      return last !== undefined && [0, 1, 2, 3].every((back) => days.has(dayKey(daysBefore(new Date(last.at), back))));
    },
  },
  {
    id: 'five-lessons',
    title: 'Five lessons',
    description: 'Completed five lessons',
    reached: (events) => new Set(events.flatMap((event) => (event.kind === 'lesson-completed' ? [event.lessonId] : []))).size >= 5,
  },
];

const attempts = (events: ActivityEvent[]) =>
  events.flatMap((event) => (event.kind === 'challenge-finished' ? [event.attempt] : []));
const completed = (events: ActivityEvent[]) => attempts(events).filter((attempt) => attempt.outcome === 'completed');

/** Newest first. Each is dated to the event that first satisfied it. */
export function achievements(events: ActivityEvent[]): Achievement[] {
  return definitions
    .flatMap(({ reached, ...definition }) => {
      const index = events.findIndex((_, position) => reached(events.slice(0, position + 1)));
      return index < 0 ? [] : [{ ...definition, earnedAt: events[index]!.at }];
    })
    .sort((a, b) => b.earnedAt.localeCompare(a.earnedAt));
}
