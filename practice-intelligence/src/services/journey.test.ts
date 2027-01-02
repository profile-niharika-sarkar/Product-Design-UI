import { expect, it } from 'vitest';
import { startingState } from '@/data/personas';
import { journey } from './journey';
import { currentLoop } from './loop';
import { createSession } from './sessions';

const now = new Date(2027, 2, 29, 21, 0);

it.each(['beginner', 'intermediate'] as const)('puts the %s in one place on a route that ends at their goal', (id) => {
  const state = startingState(id, now);
  const loop = currentLoop(state);
  const stops = journey(state, loop);
  const here = stops.filter((stop) => stop.state === 'current');
  expect(here).toHaveLength(1);
  expect(here[0]!.to).toBe(loop.to);
  expect(stops.at(-1)).toMatchObject({ kind: 'goal', title: state.learner.goal });
  expect(new Set(stops.map((stop) => stop.id)).size).toBe(stops.length);
});

it('follows the learner into an open challenge, and keeps one from another path on the route', () => {
  const maya = startingState('beginner', now);
  const state = { ...maya, activeSession: createSession('dns-lookup', now.toISOString()) };
  expect(journey(state, currentLoop(state)).find((stop) => stop.state === 'current')).toMatchObject({ kind: 'challenge', to: '/challenges/dns-lookup/play' });
});
