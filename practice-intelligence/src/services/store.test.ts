import { describe, expect, it } from 'vitest';
import { isWorkspace } from '@/data/navigation';
import { startingState } from '@/data/personas';
import type { LearnerState, PersistedState } from '@/types';
import { createSession, startSession } from './sessions';
import { reduce } from './store';

const now = new Date(2027, 2, 10, 12);
const at = now.toISOString();
const maya = startingState('beginner', now);
const stateWith = (learner: LearnerState): PersistedState => ({ version: 2, signedInAs: 'beginner', learners: { beginner: learner } });
const learnerIn = (state: PersistedState) => state.learners.beginner!;

describe('update-session', () => {
  it('saves progress in the open session', () => {
    const open = startSession(maya, 'crash-loop', at);
    const session = { ...open.activeSession!, elapsedSeconds: 42 };
    expect(learnerIn(reduce(stateWith(open), { type: 'update-session', session })).activeSession?.elapsedSeconds).toBe(42);
  });

  it('ignores a late update to a session that has ended or been replaced', () => {
    const late = createSession('crash-loop', at);
    const ended = { ...maya, activeSession: null };
    expect(learnerIn(reduce(stateWith(ended), { type: 'update-session', session: late })).activeSession).toBeNull();
    const replaced = startSession(ended, 'scale-for-the-sale', new Date(2027, 2, 10, 13).toISOString());
    expect(learnerIn(reduce(stateWith(replaced), { type: 'update-session', session: late })).activeSession?.challengeId).toBe('scale-for-the-sale');
  });
});

it('records one lab visit however often its minutes are updated', () => {
  const log = (state: PersistedState, minutes: number) => reduce(state, { type: 'log-lab', labId: 'kubernetes-sandbox', at, minutes });
  const { events } = learnerIn(log(log(stateWith(maya), 1), 4));
  expect(events).toHaveLength(maya.events.length + 1);
  expect(events.at(-1)).toMatchObject({ kind: 'lab-used', minutes: 4 });
});

it('treats only the playground and labs as workspaces', () => {
  expect(['/challenges/crash-loop/play', '/labs/kubernetes-sandbox'].every(isWorkspace)).toBe(true);
  expect(['/challenges', '/challenges/crash-loop', '/labs', '/'].some(isWorkspace)).toBe(false);
});
