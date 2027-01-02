import { describe, expect, it } from 'vitest';
import { allLessons } from '@/data/paths';
import { startingState } from '@/data/personas';
import { skills } from '@/data/skills';
import { competency, currentLoop } from './loop';
import { createSession } from './sessions';

const now = new Date(2027, 2, 29, 21, 0);
const maya = startingState('beginner', now);

describe('the practice loop', () => {
  it('leads from the next lesson to its own challenge and what that would prove', () => {
    const loop = currentLoop(maya);
    expect(loop).toMatchObject({ stage: 'learn', resuming: false, to: '/learning/connecting-applications/services' });
    expect(loop.challenge?.id).toBe(loop.lesson?.lesson.practiceChallengeId);
    expect(loop.unproven).toContain('Services and endpoints');
  });

  it('moves to practice while a challenge is open', () => {
    const loop = currentLoop({ ...maya, activeSession: createSession('crash-loop', now.toISOString()) });
    expect(loop).toMatchObject({ stage: 'practise', resuming: true, to: '/challenges/crash-loop/play', lesson: { done: true } });
  });

  it('offers the recommendation once every lesson is read', () => {
    const read = allLessons.map(({ lesson }) => ({ kind: 'lesson-completed' as const, at: now.toISOString(), lessonId: lesson.id, minutes: 5 }));
    const state = { ...maya, events: [...maya.events, ...read] };
    expect(currentLoop(state, { challengeId: 'crash-loop', score: 1, factors: [], reasons: [] })).toMatchObject({
      stage: 'practise',
      resuming: false,
      to: '/challenges/crash-loop',
    });
    expect(currentLoop(state).to).toBe('/challenges');
  });
});

it('counts every concept exactly once', () => {
  const { proven, gap, untouched } = competency(maya.events);
  expect(proven + gap + untouched).toBe(skills.flatMap(({ concepts }) => concepts).length);
  expect(competency([])).toMatchObject({ proven: 0, gap: 0 });
});
