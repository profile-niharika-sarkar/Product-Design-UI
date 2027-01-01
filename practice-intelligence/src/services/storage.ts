import { defaultPreferences, personaIds, personas } from '@/data/personas';
import type { LearnerState, PersistedState } from '@/types';

export const STORAGE_KEY = 'practice-intelligence';
const VERSION = 1;

export const emptyState = (): PersistedState => ({ version: VERSION, signedInAs: null, learners: {} });

export interface LoadResult {
  state: PersistedState;
  /** `unreadable`: data existed but couldn't be used. `unavailable`: the browser blocks storage. */
  problem?: 'unreadable' | 'unavailable';
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function load(storage: () => Storage = () => localStorage): LoadResult {
  let raw: string | null;
  try {
    raw = storage().getItem(STORAGE_KEY);
  } catch {
    return { state: emptyState(), problem: 'unavailable' };
  }
  if (raw === null) return { state: emptyState() };
  try {
    return { state: parse(JSON.parse(raw)) };
  } catch {
    return { state: emptyState(), problem: 'unreadable' };
  }
}

/** Returns false when the data could not be stored. */
export function save(state: PersistedState, storage: () => Storage = () => localStorage): boolean {
  try {
    storage().setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function parse(data: unknown): PersistedState {
  if (!isRecord(data) || data.version !== VERSION || !isRecord(data.learners)) throw new Error('Unexpected shape');
  const learners: PersistedState['learners'] = {};
  for (const id of personaIds) {
    const saved = data.learners[id];
    if (saved === undefined) continue;
    if (!isRecord(saved) || !Array.isArray(saved.events)) throw new Error('Unexpected learner');
    learners[id] = {
      ...(saved as unknown as LearnerState),
      // Persona details come from code. New preferences get their default.
      learner: personas[id].learner,
      baseline: personas[id].baseline,
      preferences: { ...defaultPreferences(id), ...(isRecord(saved.preferences) ? saved.preferences : {}) },
    };
  }
  const signedInAs = personaIds.find((id) => id === data.signedInAs && learners[id]) ?? null;
  return { version: VERSION, signedInAs, learners };
}
