// A small, predictable state container: one immutable state object, explicit updates, and subscriptions to *slices*.
// A view re-renders only when the slice it selects actually changes (shallow comparison), not on every update.
export const shallowEqual = (a, b) => {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => Object.is(a[k], b[k]));
};

export function createState(initial) {
  let state = initial;
  const subs = new Set();
  let batching = 0, dirty = false;

  const notify = () => { for (const s of [...subs]) s(state); };
  const get = () => state;

  /** set({ key: value }) or set((s) => ({ key: value })): shallow-merges at the top level. */
  function set(patch) {
    const next = typeof patch === 'function' ? patch(state) : patch;
    if (!next) return;
    state = { ...state, ...next };
    if (batching) dirty = true; else notify();
  }
  /** Merge into one nested object, e.g. patch('ui', { tab: 'board' }). */
  const patch = (key, value) => set({ [key]: { ...state[key], ...value } });

  /** Run several updates and notify once. */
  function batch(fn) {
    batching++;
    try { return fn(); } finally { if (--batching === 0 && dirty) { dirty = false; notify(); } }
  }

  /** Call fn(slice, state) now and whenever selector(state) changes. Returns an unsubscribe function. */
  function select(selector, fn, eq = shallowEqual) {
    let last = selector(state);
    const sub = (st) => { const v = selector(st); if (!eq(v, last)) { last = v; fn(v, st); } };
    subs.add(sub);
    fn(last, state);
    return () => subs.delete(sub);
  }

  return { get, set, patch, batch, select };
}
