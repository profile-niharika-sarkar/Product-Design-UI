import type { ActivityEvent, Attempt, ScoreBreakdown } from '@/types';
import { daysBefore, startOfDay } from '@/utils/dates';
import { activityByDay, attemptsIn, totalMinutes, type DayActivity } from './progress';
import { scoring } from './scoring';

export const periods = [7, 30, 90] as const;
export type Period = (typeof periods)[number];

export interface PeriodSummary {
  minutes: number;
  activeDays: number;
  attempts: number;
  solved: number;
  /** Solved without opening a hint. */
  unaided: number;
}

/** `days` calendar days ending `endingDaysAgo` days before today. */
function eventsIn(events: ActivityEvent[], now: Date, days: number, endingDaysAgo = 0) {
  const from = daysBefore(now, endingDaysAgo + days - 1);
  const until = daysBefore(now, endingDaysAgo - 1);
  return events.filter(({ at }) => new Date(at) >= from && new Date(at) < until);
}

const isSolved = (attempt: Attempt) => attempt.outcome === 'completed';

function summarise(events: ActivityEvent[], now: Date, days: number, endingDaysAgo = 0): PeriodSummary {
  const byDay = activityByDay(events, now, days, endingDaysAgo);
  const attempts = attemptsIn(eventsIn(events, now, days, endingDaysAgo));
  const solved = attempts.filter(isSolved);
  return {
    minutes: totalMinutes(byDay),
    activeDays: byDay.filter((day) => day.lessons + day.practice > 0).length,
    attempts: attempts.length,
    solved: solved.length,
    unaided: solved.filter((attempt) => attempt.hintsUsed.length === 0).length,
  };
}

/** One bar: a day, or a week when the period is too long for daily bars. */
export interface ActivityBucket {
  key: string;
  /** On the axis. */
  label: string;
  /** In the tooltip and the table. */
  title: string;
  lessons: number;
  practice: number;
}

const shortDate = (date: Date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const weekday = (date: Date, style: 'short' | 'long') => date.toLocaleDateString('en-GB', { weekday: style });

export function activityBuckets(days: DayActivity[]): ActivityBucket[] {
  if (days.length <= 30) {
    return days.map(({ key, date, lessons, practice }) => ({
      key,
      label: days.length <= 7 ? weekday(date, 'short') : shortDate(date),
      title: `${weekday(date, 'long')}, ${shortDate(date)}`,
      lessons,
      practice,
    }));
  }
  // Counted back from today, so that the newest week is always a full one.
  const weeks: DayActivity[][] = [];
  for (let end = days.length; end > 0; end -= 7) weeks.unshift(days.slice(Math.max(0, end - 7), end));
  return weeks.map((week) => {
    const [first, last] = [week[0]!, week.at(-1)!];
    return {
      key: first.key,
      label: shortDate(first.date),
      title: first === last ? shortDate(first.date) : `${shortDate(first.date)} to ${shortDate(last.date)}`,
      lessons: week.reduce((sum, day) => sum + day.lessons, 0),
      practice: week.reduce((sum, day) => sum + day.practice, 0),
    };
  });
}

/** Fewer solved challenges than this say nothing about a direction. */
export const trendNeeds = 4;

export interface Trend {
  before: number;
  lately: number;
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** The average of the older half against the newer half, or undefined when there is too little to compare. */
export function trend(values: number[]): Trend | undefined {
  if (values.length < trendNeeds) return undefined;
  const half = Math.floor(values.length / 2);
  return { before: mean(values.slice(0, half)), lately: mean(values.slice(half)) };
}

export type PartId = keyof Omit<ScoreBreakdown, 'total'>;

/** The average for each part of a score, most points lost first. */
export function averageParts(solved: Attempt[]): { id: PartId; average: number; of: number; lost: number }[] {
  if (solved.length === 0) return [];
  return (Object.keys(scoring) as PartId[])
    .map((id) => {
      const average = mean(solved.map((attempt) => attempt.score[id]));
      return { id, average, of: scoring[id], lost: scoring[id] - average };
    })
    .sort((a, b) => b.lost - a.lost);
}

/** Everything on the analytics page, from the event log alone. */
export function analyse(events: ActivityEvent[], now: Date, days: Period) {
  const attempts = attemptsIn(eventsIn(events, now, days));
  const solved = attempts.filter(isSolved);
  const start = daysBefore(now, days - 1);
  // Comparing with days before the learner had started would make any activity look like progress.
  const comparable = events.some(({ at }) => startOfDay(new Date(at)) <= daysBefore(now, 2 * days - 1));
  return {
    current: summarise(events, now, days),
    previous: comparable ? summarise(events, now, days, days) : undefined,
    hasOlder: events.some(({ at }) => new Date(at) < start),
    buckets: activityBuckets(activityByDay(events, now, days)),
    /** Newest first. */
    attempts: attempts.toReversed(),
    /** Oldest first, as a chart reads. */
    solved,
    hints: trend(solved.map((attempt) => attempt.hintsUsed.length)),
    scores: trend(solved.map((attempt) => attempt.score.total)),
    parts: averageParts(solved),
  };
}
