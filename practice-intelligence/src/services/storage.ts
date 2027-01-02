import { findPath } from '@/data/paths';
import { defaultPreferences, personaIds, personas, startingState } from '@/data/personas';
import type { AssistantMessage, LearnerState, PersistedState } from '@/types';

export const STORAGE_KEY = 'practice-intelligence';
const VERSION = 2;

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

/** Forgets everything. Reload afterwards, or the state in memory would be saved again. */
export function clear(storage: () => Storage = () => localStorage) {
  try {
    storage().removeItem(STORAGE_KEY);
  } catch {
    // Blocked storage has nothing to forget.
  }
}

/** Undefined if the path no longer exists. */
const savedPath = ({ learner }: Record<string, unknown>) =>
  isRecord(learner) && typeof learner.activePathId === 'string' ? findPath(learner.activePathId)?.id : undefined;

function parse(data: unknown): PersistedState {
  if (!isRecord(data) || (data.version !== VERSION && data.version !== 1) || !isRecord(data.learners)) throw new Error('Unexpected shape');
  const learners: PersistedState['learners'] = {};
  for (const id of personaIds) {
    const saved = data.learners[id];
    if (saved === undefined) continue;
    if (!isRecord(saved) || !Array.isArray(saved.events)) throw new Error('Unexpected learner');
    learners[id] = {
      // Version 1 was saved before learners had any history.
      ...(data.version === 1 ? startingState(id) : (saved as unknown as LearnerState)),
      // Persona details come from code, except the path the learner chose. New preferences get their default.
      learner: { ...personas[id].learner, activePathId: savedPath(saved) ?? personas[id].learner.activePathId },
      baseline: personas[id].baseline,
      // Added after the first saves, so older ones don't have it.
      conversation: Array.isArray(saved.conversation) ? (saved.conversation as AssistantMessage[]) : [],
      preferences: { ...defaultPreferences(id), ...(isRecord(saved.preferences) ? saved.preferences : {}) },
    };
  }
  const signedInAs = personaIds.find((id) => id === data.signedInAs && learners[id]) ?? null;
  return { version: VERSION, signedInAs, learners };
}
