/* ui/state · tiny predictable store with slice subscriptions */

function shallowEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && Object.is(a[k], b[k]));
}
function setPath(obj, path, value) {
  const [k, ...rest] = Array.isArray(path) ? path : String(path).split('.');
  const cur = obj ? obj[k] : undefined;
  const next = rest.length ? setPath(cur || {}, rest, value) : (typeof value === 'function' ? value(cur) : value);
  if (Object.is(cur, next)) return obj;
  return Array.isArray(obj) ? Object.assign([...obj], { [k]: next }) : { ...obj, [k]: next };
}
function createState(initial) {
  let state = Object.freeze({ ...initial });
  const subs = new Set();
  let depth = 0, dirty = false;
  const flush = () => { for (const s of [...subs]) if (subs.has(s)) s(); };
  const notify = () => { if (depth) dirty = true; else flush(); };
  const commit = next => { if (next === state) return; state = Object.freeze(next); notify(); };
  return {
    get: () => state,
    /** set({a:1}) shallow-merges; set(s => next) replaces. Both are immutable. */
    set: patch => commit(typeof patch === 'function' ? patch(state) : (Object.keys(patch).every(k => Object.is(state[k], patch[k])) ? state : { ...state, ...patch })),
    /** setIn('filters.q', 'kav') updates a nested key without mutating. */
    setIn: (path, value) => commit(setPath(state, path, value)),
    batch(fn) { depth++; try { fn(); } finally { if (--depth === 0 && dirty) { dirty = false; flush(); } } },
    /** Calls render(slice, prev) now and again only when the slice changes. */
    select(selector, render, eq = shallowEqual) {
      let prev = selector(state);
      const sub = () => { const next = selector(state); if (!eq(prev, next)) { const old = prev; prev = next; render(next, old); } };
      subs.add(sub);
      render(prev, undefined);
      return () => subs.delete(sub);
    },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  };
}
export default { createState, shallowEqual, setPath };
