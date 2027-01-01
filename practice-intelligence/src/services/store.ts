import { startingState } from '@/data/personas';
import type { PersistedState, PersonaId, Preferences } from '@/types';

export type StoreAction =
  | { type: 'sign-in'; personaId: PersonaId }
  | { type: 'sign-out' }
  | { type: 'set-preferences'; changes: Partial<Preferences> };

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
    case 'set-preferences': {
      const id = state.signedInAs;
      const current = id && state.learners[id];
      if (!id || !current) return state;
      return {
        ...state,
        learners: { ...state.learners, [id]: { ...current, preferences: { ...current.preferences, ...action.changes } } },
      };
    }
  }
}
