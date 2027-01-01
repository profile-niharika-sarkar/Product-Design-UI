import { describe, expect, it } from 'vitest';
import { clear, emptyState, load, save, STORAGE_KEY } from './storage';
import { reduce } from './store';

const memory = (initial?: string) => {
  const data = new Map(initial === undefined ? [] : [[STORAGE_KEY, initial]]);
  return () =>
    ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) }) as unknown as Storage;
};
const blocked = () => {
  throw new DOMException('denied', 'SecurityError');
};

describe('saved state', () => {
  it('starts empty without reporting a problem', () => {
    expect(load(memory())).toEqual({ state: emptyState() });
  });

  it('restores the learner and their preferences', () => {
    const storage = memory();
    let state = reduce(emptyState(), { type: 'sign-in', personaId: 'beginner' });
    state = reduce(state, { type: 'set-preferences', changes: { terminalFontSize: 'large' } });
    expect(save(state, storage)).toBe(true);
    expect(load(storage)).toEqual({ state });
  });

  it('can be forgotten, and blocked storage is no obstacle', () => {
    const storage = memory('{broken');
    clear(storage);
    expect(load(storage)).toEqual({ state: emptyState() });
    expect(() => clear(blocked)).not.toThrow();
  });

  it('remembers the chosen path, unless it no longer exists', () => {
    const storage = memory();
    const state = reduce(reduce(emptyState(), { type: 'sign-in', personaId: 'beginner' }), { type: 'set-path', pathId: 'containers' });
    save(state, storage);
    expect(load(storage)).toEqual({ state });
    storage().setItem(STORAGE_KEY, JSON.stringify(state).replace('"containers"', '"gone"'));
    expect(load(storage).state.learners.beginner!.learner.activePathId).toBe('kubernetes');
  });

  it.each(['not json', 'null', '[]', '{"version":99,"learners":{}}', '{"version":1,"learners":{"beginner":{}}}'])(
    'falls back safely on %s',
    (raw) => {
      expect(load(memory(raw))).toEqual({ state: emptyState(), problem: 'unreadable' });
    },
  );

  it('fills in preferences that did not exist when the data was saved', () => {
    const raw = JSON.stringify({ version: 2, signedInAs: 'beginner', learners: { beginner: { events: [], preferences: { reduceMotion: true } } } });
    const { preferences } = load(memory(raw)).state.learners.beginner!;
    expect(preferences).toMatchObject({ reduceMotion: true, terminalFontSize: 'medium' });
  });

  it('keeps version 1 preferences and adds the history it lacked', () => {
    const raw = JSON.stringify({ version: 1, signedInAs: 'beginner', learners: { beginner: { events: [], preferences: { reduceMotion: true } } } });
    const { state, problem } = load(memory(raw));
    expect(problem).toBeUndefined();
    expect(state.signedInAs).toBe('beginner');
    expect(state.learners.beginner!.preferences.reduceMotion).toBe(true);
    expect(state.learners.beginner!.events.length).toBeGreaterThan(0);
  });

  it('keeps working when storage is blocked', () => {
    expect(load(blocked).problem).toBe('unavailable');
    expect(save(emptyState(), blocked)).toBe(false);
  });
});

describe('store', () => {
  it('keeps each learner separate across switching', () => {
    let state = reduce(emptyState(), { type: 'sign-in', personaId: 'beginner' });
    state = reduce(state, { type: 'set-preferences', changes: { reduceMotion: true } });
    state = reduce(reduce(state, { type: 'sign-out' }), { type: 'sign-in', personaId: 'intermediate' });
    expect(state.learners.intermediate!.preferences.reduceMotion).toBe(false);
    expect(state.learners.beginner!.preferences.reduceMotion).toBe(true);
  });
});
