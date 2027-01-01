import { describe, expect, it } from 'vitest';
import { challenges, findChallenge } from '@/data/challenges';
import { allLessons, paths } from '@/data/paths';
import { startingState } from '@/data/personas';
import { findConcept } from '@/data/skills';
import type { ActivityEvent, Attempt, LearnerState, PersistedState } from '@/types';
import { achievements } from './achievements';
import { activityByDay, nextAction, nextLessonAfter, pathProgress, pendingChallenges, streak, totalMinutes } from './progress';
import { recommend } from './recommendations';
import { daysBefore } from '@/utils/dates';
import { skillLevels, skillProgress } from './skills';
import { reduce } from './store';

const now = new Date(2027, 2, 29, 21, 0); // The day after clocks change in Europe.
const maya = startingState('beginner', now);
const daniel = startingState('intermediate', now);

const withEvents = (state: LearnerState, ...events: ActivityEvent[]): LearnerState => ({ ...state, events: [...state.events, ...events] });
const lesson = (lessonId: string): ActivityEvent => ({ kind: 'lesson-completed', at: now.toISOString(), lessonId, minutes: 10 });
const attempt = (challengeId: string, total: number, extra: Partial<Attempt> = {}): ActivityEvent => ({
  kind: 'challenge-finished',
  at: now.toISOString(),
  attempt: { ...sample, id: `t-${challengeId}`, challengeId, finishedAt: now.toISOString(), score: { ...sample.score, total }, ...extra },
});
const sample = maya.events.find((event) => event.kind === 'challenge-finished')!.attempt;

describe('content is consistent', () => {
  it('has unique ids and valid references', () => {
    const lessonIds = allLessons.map((item) => item.lesson.id);
    expect(new Set(lessonIds).size).toBe(lessonIds.length);
    expect(new Set(challenges.map((item) => item.id)).size).toBe(challenges.length);
    for (const { lesson } of allLessons) {
      lesson.conceptIds.forEach((id) => expect(findConcept(id), id).toBeDefined());
      if (lesson.practiceChallengeId) {
        const practice = findChallenge(lesson.practiceChallengeId)!;
        expect(practice.playable).toBe(true);
        // Finishing the lesson must be enough to be ready for what it offers.
        const index = lessonIds.indexOf(lesson.id);
        practice.prerequisiteLessonIds.forEach((id) => expect(lessonIds.slice(0, index + 1)).toContain(id));
      }
    }
    for (const challenge of challenges) {
      challenge.prerequisiteLessonIds.forEach((id) => expect(lessonIds).toContain(id));
      challenge.conceptIds.forEach((id) => expect(findConcept(id), id).toBeDefined());
    }
  });

  it('seeds score parts that add up', () => {
    for (const event of [...maya.events, ...daniel.events]) {
      if (event.kind !== 'challenge-finished') continue;
      const { correctness, independence, diagnosis, pace, total } = event.attempt.score;
      expect(correctness + independence + diagnosis + pace, event.attempt.id).toBe(total);
      expect(pace).toBeLessThanOrEqual(10);
    }
  });
});

describe('skill level', () => {
  it('starts each persona where the plan says', () => {
    expect(Math.round(skillLevels(maya.baseline, maya.events).kubernetes)).toBe(42);
    expect(Math.round(skillLevels(daniel.baseline, daniel.events).kubernetes)).toBe(68);
  });

  it('matches the worked example: 42, intermediate, score 90, becomes 51', () => {
    const after = skillLevels({ ...maya.baseline, kubernetes: 42 }, [attempt('release-never-live', 90)]);
    expect(after.kubernetes).toBeCloseTo(51);
    expect(after.networking).toBeCloseTo(31 + 0.15 * (72 - 31));
  });

  it('never falls, and ignores abandoned attempts', () => {
    expect(skillLevels(daniel.baseline, [attempt('scale-for-the-sale', 40)])).toEqual(daniel.baseline);
    expect(skillLevels(maya.baseline, [attempt('release-never-live', 0, { outcome: 'abandoned' })])).toEqual(maya.baseline);
  });
});

describe('path and next action', () => {
  it('points Maya at Services, with two challenges pending', () => {
    expect(pathProgress(maya)).toMatchObject({ completed: 7, total: 12 });
    expect(nextAction(maya)).toMatchObject({ kind: 'lesson', target: { lesson: { id: 'services' } } });
    expect(pendingChallenges(maya.events).map((item) => item.challenge.id)).toEqual(['scale-for-the-sale', 'crash-loop']);
  });

  it('prefers an open session over a lesson, and a challenge once the path is finished', () => {
    const session = { challengeId: 'crash-loop' } as LearnerState['activeSession'];
    expect(nextAction({ ...maya, activeSession: session })).toMatchObject({ kind: 'resume', challenge: { id: 'crash-loop' } });
    expect(nextAction(withEvents(maya, ...allLessons.map((item) => lesson(item.lesson.id)))).kind).toBe('challenge');
  });

  it('offers skipped lessons after the last one', () => {
    expect(nextLessonAfter('probes', maya)?.lesson.id).toBe('services');
  });
});

describe('choosing a path', () => {
  const state: PersistedState = { version: 2, signedInAs: 'beginner', learners: { beginner: maya } };

  it('changes what comes next and keeps lessons already finished', () => {
    const switched = reduce(state, { type: 'set-path', pathId: 'containers' }).learners.beginner!;
    expect(pathProgress(switched)).toMatchObject({ completed: 0, total: 4, next: { lesson: { id: 'images-and-containers' } } });
    expect(pathProgress(switched, paths[0]).completed).toBe(7);
    expect(reduce(state, { type: 'set-path', pathId: 'nope' })).toEqual(state);
  });

  it('stays within a lesson’s own path, whichever one is current', () => {
    expect(nextLessonAfter('exit-codes', maya)?.lesson.id).toBe('pending-pods');
    expect(pathProgress(daniel)).toMatchObject({ completed: 1, total: 6, next: { lesson: { id: 'exit-codes' } } });
  });

  it('lists a challenge once when two lessons lead to it', () => {
    const ids = pendingChallenges(withEvents(maya, lesson('exit-codes')).events).map((item) => item.challenge.id);
    expect(ids).toEqual(['crash-loop', 'scale-for-the-sale']);
  });
});

describe('skill cards', () => {
  const since = daysBefore(now, 30);
  it('show levels, gains and solved challenges that agree with the history', () => {
    const rows = skillProgress(maya.baseline, maya.events, since);
    expect(rows[0]).toMatchObject({ id: 'networking', level: 31, gained: 0, solved: 0 });
    expect(rows.find((row) => row.id === 'kubernetes')).toMatchObject({ level: 42, gained: 4, solved: 1 });
    // The same challenge solved twice is one challenge.
    expect(rows.find((row) => row.id === 'docker')!.solved).toBe(1);
  });

  it('count only recent gains', () => {
    expect(skillProgress(maya.baseline, maya.events, now).every((row) => row.gained === 0)).toBe(true);
  });
});

describe('activity', () => {
  it('counts a streak that is still alive before today’s session', () => {
    expect(streak(maya.events, now)).toEqual({ days: 4, activeToday: false });
    expect(streak(withEvents(maya, lesson('services')).events, now)).toEqual({ days: 5, activeToday: true });
    expect(streak([], now)).toEqual({ days: 0, activeToday: false });
  });

  it('groups minutes by local day, including across a clock change', () => {
    const week = activityByDay(maya.events, now, 7);
    expect(week).toHaveLength(7);
    expect(new Set(week.map((day) => day.key)).size).toBe(7);
    // Lessons 10 + 9 + 8, a 9 minute challenge, and labs of 22 + 16 + 24 + 18.
    expect(totalMinutes(week)).toBe(116);
  });

  it('dates achievements to the event that earned them', () => {
    const earned = achievements(maya.events);
    expect(earned.map((item) => item.id)).toContain('on-your-own');
    expect(earned.find((item) => item.id === 'first-fix')!.earnedAt).toBe(maya.events[0]!.at);
    expect(achievements([])).toEqual([]);
  });
});

describe('recommendations', () => {
  it('holds back the flagship until its lessons are done, then puts it first', () => {
    expect(recommend(maya, now).map((item) => item.challengeId)).toEqual(['scale-for-the-sale', 'crash-loop']);
    const [top] = recommend(withEvents(maya, lesson('services')), now);
    expect(top!.challengeId).toBe('release-never-live');
    expect(top!.reasons.map((reason) => reason.text)).toEqual([
      'Networking is your lowest skill, at 31',
      'Follows your “Services” lesson',
      'A step above your current level',
    ]);
  });

  it('suggests retrying a challenge solved with the full solution', () => {
    const item = recommend(daniel, now).find((entry) => entry.challengeId === 'crash-loop')!;
    expect(item.reasons[0]!.factor).toBe('retry');
  });

  it('always has something to offer', () => {
    const all = withEvents(daniel, ...['release-never-live', 'crash-loop'].map((id) => attempt(id, 95, { hintsUsed: [] })));
    expect(recommend(all, now).length).toBeGreaterThan(0);
  });
});

describe('completing lessons', () => {
  const state: PersistedState = { version: 2, signedInAs: 'beginner', learners: { beginner: maya } };
  const complete = { type: 'complete-lesson', lessonId: 'services', at: now.toISOString() } as const;

  it('counts once, can be undone, and is cleared by a reset', () => {
    const once = reduce(state, complete);
    expect(once.learners.beginner!.events).toHaveLength(maya.events.length + 1);
    expect(reduce(once, complete)).toEqual(once);
    expect(reduce(once, { type: 'undo-lesson', lessonId: 'services' })).toEqual(state);
    expect(reduce(once, { type: 'reset-progress' }).learners.beginner!.events).toHaveLength(maya.events.length);
  });
});
