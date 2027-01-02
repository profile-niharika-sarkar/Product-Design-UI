import { findLesson, findPath } from '@/data/paths';
import { startingState } from '@/data/personas';
import { abandonSession, completeSession, startSession } from './sessions';
import type { AssistantMessage, Attempt, ChallengeSession, LearnerState, PersistedState, PersonaId, Preferences } from '@/types';

/** Older messages are dropped, so saved progress stays small. */
const keptMessages = 60;

export type StoreAction =
  | { type: 'sign-in'; personaId: PersonaId }
  | { type: 'sign-out' }
  | { type: 'set-preferences'; changes: Partial<Preferences> }
  | { type: 'set-path'; pathId: string }
  | { type: 'complete-lesson'; lessonId: string; at: string }
  | { type: 'undo-lesson'; lessonId: string }
  | { type: 'start-challenge'; challengeId: string; at: string }
  | { type: 'update-session'; session: ChallengeSession }
  | { type: 'abandon-challenge'; at: string }
  | { type: 'complete-challenge'; attempt: Attempt }
  /** Repeated during a lab session. `at` is when it began, and identifies it. */
  | { type: 'log-lab'; labId: string; at: string; minutes: number }
  | { type: 'add-message'; message: AssistantMessage }
  | { type: 'clear-conversation' }
  | { type: 'reset-progress' };

export function reduce(state: PersistedState, action: StoreAction): PersistedState {
  switch (action.type) {
    case 'sign-in':
      return {
        ...state,
        signedInAs: action.personaId,
        learners: { ...state.learners, [action.personaId]: state.learners[action.personaId] ?? startingState(action.personaId) },
      };
    case 'sign-out':
      return { ...state, signedInAs: null };
    default: {
      const id = state.signedInAs;
      const current = id && state.learners[id];
      if (!id || !current) return state;
      return { ...state, learners: { ...state.learners, [id]: reduceLearner(current, action) } };
    }
  }
}

function reduceLearner(
  learner: LearnerState,
  action: Exclude<StoreAction, { type: 'sign-in' | 'sign-out' }>,
): LearnerState {
  switch (action.type) {
    case 'set-preferences':
      return { ...learner, preferences: { ...learner.preferences, ...action.changes } };
    case 'set-path':
      return findPath(action.pathId) ? { ...learner, learner: { ...learner.learner, activePathId: action.pathId } } : learner;
    case 'complete-lesson': {
      const found = findLesson(action.lessonId);
      const already = learner.events.some((event) => event.kind === 'lesson-completed' && event.lessonId === action.lessonId);
      if (!found || already) return learner;
      const { id: lessonId, minutes } = found.lesson;
      return { ...learner, events: [...learner.events, { kind: 'lesson-completed', at: action.at, lessonId, minutes }] };
    }
    case 'undo-lesson':
      return {
        ...learner,
        events: learner.events.filter((event) => event.kind !== 'lesson-completed' || event.lessonId !== action.lessonId),
      };
    case 'start-challenge':
      return startSession(learner, action.challengeId, action.at);
    case 'update-session':
      // A late update must not bring back a session that has ended.
      return learner.activeSession?.startedAt === action.session.startedAt ? { ...learner, activeSession: action.session } : learner;
    case 'log-lab': {
      const { labId, at, minutes } = action;
      const others = learner.events.filter((event) => event.kind !== 'lab-used' || event.at !== at);
      return { ...learner, events: [...others, { kind: 'lab-used', at, labId, minutes }] };
    }
    case 'complete-challenge':
      return completeSession(learner, action.attempt);
    case 'abandon-challenge':
      return abandonSession(learner, action.at);
    case 'add-message': {
      // A reply belongs to the question before it. If that is gone, the reply is too late.
      if (action.message.role === 'assistant' && learner.conversation.at(-1)?.role !== 'learner') return learner;
      return { ...learner, conversation: [...learner.conversation, action.message].slice(-keptMessages) };
    }
    case 'clear-conversation':
      return { ...learner, conversation: [] };
    case 'reset-progress':
      return { ...startingState(learner.learner.personaId), preferences: learner.preferences };
  }
}
