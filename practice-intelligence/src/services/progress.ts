import { findChallenge } from '@/data/challenges';
import { findLesson, findPath, lessonsIn, paths } from '@/data/paths';
import type { ActivityEvent, Attempt, ChallengeSummary, LearnerState, LearningPath, Lesson, Module } from '@/types';
import { dayKey, daysBefore, plural } from '@/utils/dates';

export type PathLesson = { module: Module; lesson: Lesson };

export const completedLessonIds = (events: ActivityEvent[]) =>
  new Set(events.flatMap((event) => (event.kind === 'lesson-completed' ? [event.lessonId] : [])));

export const attemptsIn = (events: ActivityEvent[]): Attempt[] =>
  events.flatMap((event) => (event.kind === 'challenge-finished' ? [event.attempt] : []));

export const completedChallengeIds = (events: ActivityEvent[]) =>
  new Set(attemptsIn(events).flatMap((attempt) => (attempt.outcome === 'completed' ? [attempt.challengeId] : [])));

export const usedSolution = (attempt: Attempt) => attempt.hintsUsed.some((hint) => hint.level === 3);

/** In words, and the same everywhere an attempt is listed. */
export const helpUsed = (attempt: Attempt) =>
  usedSolution(attempt) ? 'Used the solution' : attempt.hintsUsed.length === 0 ? 'No hints' : plural(attempt.hintsUsed.length, 'hint');

/** Progress on the learner's current path, or on any other. */
export function pathProgress(
  { learner, events }: Pick<LearnerState, 'learner' | 'events'>,
  path: LearningPath = findPath(learner.activePathId) ?? paths[0]!,
) {
  const done = completedLessonIds(events);
  const lessons = lessonsIn(path);
  return {
    path,
    done,
    completed: lessons.filter(({ lesson }) => done.has(lesson.id)).length,
    total: lessons.length,
    next: lessons.find(({ lesson }) => !done.has(lesson.id)),
  };
}

/** The unfinished lesson after this one, wrapping round so that skipped lessons are still offered. */
export function nextLessonAfter(lessonId: string, state: Pick<LearnerState, 'learner' | 'events'>): PathLesson | undefined {
  const { path, done } = pathProgress(state, findLesson(lessonId)?.path);
  const lessons = lessonsIn(path);
  const index = lessons.findIndex(({ lesson }) => lesson.id === lessonId);
  return [...lessons.slice(index + 1), ...lessons.slice(0, index)].find(({ lesson }) => !done.has(lesson.id));
}

/** Offered at the end of a completed lesson but not solved yet, most recent lesson first. */
export function pendingChallenges(events: ActivityEvent[]): { challenge: ChallengeSummary; lessonId: string }[] {
  const solved = completedChallengeIds(events);
  const offered = new Set<string>();
  return findCompletedLessons(events).flatMap((lesson) => {
    const challenge = findChallenge(lesson.practiceChallengeId);
    // Two lessons can lead to the same challenge.
    if (!challenge || solved.has(challenge.id) || offered.has(challenge.id)) return [];
    offered.add(challenge.id);
    return [{ challenge, lessonId: lesson.id }];
  });
}

/** Most recently completed first. */
export const findCompletedLessons = (events: ActivityEvent[]): Lesson[] =>
  events
    .filter((event) => event.kind === 'lesson-completed')
    .toReversed()
    .flatMap((event) => findLesson(event.lessonId)?.lesson ?? []);

export type NextAction =
  | { kind: 'resume'; challenge: ChallengeSummary }
  | { kind: 'lesson'; target: PathLesson }
  | { kind: 'challenge' };

/** The Overview's single main action, in the order set out in the discovery document. */
export function nextAction(state: LearnerState): NextAction {
  const active = findChallenge(state.activeSession?.challengeId);
  if (active) return { kind: 'resume', challenge: active };
  const { next } = pathProgress(state);
  return next ? { kind: 'lesson', target: next } : { kind: 'challenge' };
}

export interface DayActivity {
  key: string;
  date: Date;
  lessons: number;
  practice: number;
}

/** Minutes per day for `days` days ending `endingDaysAgo` days before today. */
export function activityByDay(events: ActivityEvent[], now: Date, days: number, endingDaysAgo = 0): DayActivity[] {
  const result = Array.from({ length: days }, (_, index): DayActivity => {
    const date = daysBefore(now, endingDaysAgo + days - 1 - index);
    return { key: dayKey(date), date, lessons: 0, practice: 0 };
  });
  const byKey = new Map(result.map((day) => [day.key, day]));
  for (const event of events) {
    const day = byKey.get(dayKey(new Date(event.at)));
    if (!day) continue;
    if (event.kind === 'lesson-completed') day.lessons += event.minutes;
    else day.practice += event.kind === 'lab-used' ? event.minutes : event.attempt.elapsedSeconds / 60;
  }
  return result;
}

export const totalMinutes = (days: DayActivity[]) => days.reduce((sum, day) => sum + day.lessons + day.practice, 0);

/** Days in a row with activity. Today doesn't break a streak until it is over. */
export function streak(events: ActivityEvent[], now: Date): { days: number; activeToday: boolean } {
  const active = new Set(events.map((event) => dayKey(new Date(event.at))));
  const activeToday = active.has(dayKey(now));
  let offset = activeToday ? 0 : 1;
  let days = 0;
  while (active.has(dayKey(daysBefore(now, offset)))) {
    days += 1;
    offset += 1;
  }
  return { days, activeToday };
}
