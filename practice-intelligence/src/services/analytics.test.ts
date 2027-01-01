import { describe, expect, it } from 'vitest';
import { challenges } from '@/data/challenges';
import { startingState } from '@/data/personas';
import type { ActivityEvent, Attempt } from '@/types';
import { daysBefore } from '@/utils/dates';
import { activityBuckets, analyse, averageParts, periods, trend } from './analytics';
import { activityByDay, attemptsIn, totalMinutes } from './progress';
import { recommend, upcoming, weights } from './recommendations';

const now = new Date(2027, 2, 29, 21, 0); // The day after clocks change in Europe.
const maya = startingState('beginner', now);
const daniel = startingState('intermediate', now);
const lab = (day: number, hour = 12): ActivityEvent => ({ kind: 'lab-used', at: daysBefore(now, day, hour).toISOString(), labId: 'kubernetes-sandbox', minutes: 10 });
const finished = (attempt: Partial<Attempt> & { challengeId: string }, at = now): ActivityEvent => {
  const sample = attemptsIn(maya.events)[0]!;
  return { kind: 'challenge-finished', at: at.toISOString(), attempt: { ...sample, hintsUsed: [], id: `t-${attempt.challengeId}`, finishedAt: at.toISOString(), ...attempt } };
};

describe('periods', () => {
  it('include today and exactly the days before it', () => {
    for (const days of periods) {
      expect(analyse([lab(days - 1, 0)], now, days).current.activeDays).toBe(1);
      expect(analyse([lab(days, 23)], now, days).current.activeDays).toBe(0);
    }
  });

  it('agree with the minutes on the Overview', () => {
    expect(analyse(maya.events, now, 7).current.minutes).toBe(totalMinutes(activityByDay(maya.events, now, 7)));
  });

  it('compare only when the whole earlier period is covered', () => {
    expect(analyse(maya.events, now, 7).previous).toBeDefined();
    expect(analyse(maya.events, now, 30).previous).toBeUndefined();
    expect(analyse([lab(13), lab(0)], now, 7).previous).toMatchObject({ activeDays: 1 });
    expect(analyse([lab(12), lab(0)], now, 7).previous).toBeUndefined();
  });

  it('count attempts, solved and unaided', () => {
    expect(analyse(maya.events, now, 30).current).toMatchObject({ attempts: 6, solved: 5, unaided: 1 });
  });

  it('say so when they are empty but older history exists', () => {
    expect(analyse([lab(40)], now, 7)).toMatchObject({ hasOlder: true, attempts: [], current: { activeDays: 0, minutes: 0 } });
    expect(analyse([], now, 7).hasOlder).toBe(false);
  });
});

describe('activity bars', () => {
  it('are daily up to 30 days and weekly for 90, without losing a minute', () => {
    for (const [days, bars] of [[7, 7], [30, 30], [90, 13]] as const) {
      const { buckets, current } = analyse(daniel.events, now, days);
      expect(buckets).toHaveLength(bars);
      expect(new Set(buckets.map((bucket) => bucket.key)).size).toBe(bars);
      expect(buckets.reduce((sum, bucket) => sum + bucket.lessons + bucket.practice, 0)).toBeCloseTo(current.minutes);
    }
  });

  it('end with a full week', () => {
    expect(activityBuckets(activityByDay([], now, 90)).at(-1)!.title).toBe('23 Mar to 29 Mar');
  });
});

describe('trends', () => {
  it('need four values, then compare the older half with the newer', () => {
    expect(trend([3, 2, 1])).toBeUndefined();
    expect(trend([4, 2, 1, 1])).toEqual({ before: 3, lately: 1 });
    expect(trend([3, 2, 1, 1, 0])).toEqual({ before: 2.5, lately: 2 / 3 });
  });

  it('leave out unfinished attempts', () => {
    const { solved, attempts } = analyse(maya.events, now, 30);
    expect(solved.every((attempt) => attempt.outcome === 'completed')).toBe(true);
    expect(attempts).toHaveLength(6);
    expect(attempts[0]!.finishedAt > attempts.at(-1)!.finishedAt).toBe(true);
  });
});

describe('where points go', () => {
  it('averages add up to the average score, biggest loss first', () => {
    const solved = attemptsIn(maya.events).filter((attempt) => attempt.outcome === 'completed');
    const parts = averageParts(solved);
    expect(parts.reduce((sum, part) => sum + part.average, 0)).toBeCloseTo(solved.reduce((sum, attempt) => sum + attempt.score.total, 0) / solved.length);
    parts.slice(1).forEach((part, index) => expect(part.lost).toBeLessThanOrEqual(parts[index]!.lost));
    expect(averageParts([])).toEqual([]);
  });
});

describe('recommendations', () => {
  it('show the points that produced the order', () => {
    expect(Object.values(weights).reduce((sum, points) => sum + points, 0)).toBe(100);
    for (const state of [maya, daniel]) {
      const ranked = recommend(state, now);
      ranked.slice(1).forEach((item, index) => expect(item.score).toBeLessThanOrEqual(ranked[index]!.score));
      for (const { score, factors, reasons } of ranked) {
        expect(factors.reduce((sum, item) => sum + item.points, 0)).toBe(score);
        expect(factors.every(({ points, of }) => points >= 0 && points <= of)).toBe(true);
        expect(reasons.length).toBeGreaterThan(0);
        const points = reasons.map(({ factor }) => factors.find((item) => item.factor === factor)!.points);
        expect(points).toEqual(points.toSorted((a, b) => b - a));
        expect(Math.min(...points)).toBeGreaterThan(0);
      }
    }
  });

  it('offer the one that took most help once everything is solved', () => {
    const ready = challenges.filter((challenge) => challenge.playable).map((challenge) => challenge.id);
    const score = { correctness: 50, diagnosis: 15, pace: 10 };
    const events = [
      ...daniel.events,
      ...ready.map((challengeId) =>
        finished(
          challengeId === 'crash-loop'
            ? { challengeId, score: { ...score, independence: 20, total: 95 }, hintsUsed: [{ errorId: 'missing-setting', level: 1, atCommandCount: 1 }, { errorId: 'missing-setting', level: 2, atCommandCount: 2 }] }
            : { challengeId, score: { ...score, diagnosis: 0, independence: 25, total: 85 } },
        ),
      ),
    ];
    const [top] = recommend({ ...daniel, events }, now);
    expect(top).toMatchObject({ challengeId: 'crash-loop', factors: [], reasons: [{ text: 'You opened 2 hints last time. Try it unaided' }] });
  });

  it('say which lessons open the rest, and never both recommend and hold back', () => {
    expect(upcoming(maya).map(({ challenge, missing }) => [challenge.id, missing.map(({ lesson }) => lesson.id)])).toEqual([['release-never-live', ['services']]]);
    expect(upcoming(daniel)).toEqual([]);
    const held = upcoming({ events: [] });
    expect(held).toHaveLength(3);
    expect(recommend({ ...maya, events: [] }, now)).toEqual([]);
  });
});
