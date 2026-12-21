import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

/** Loads a GET endpoint. Pass null to skip. */
export function useApi(path) {
  const [state, setState] = useState({ path: null, data: null, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return undefined;
    let live = true;
    api.get(path).then(
      (data) => live && setState({ path, data, error: null }),
      (error) => live && setState((s) => ({ path, data: s.path === path ? s.data : null, error })),
    );
    return () => { live = false; };
  }, [path, tick]);
  const current = state.path === path ? state : { data: null, error: null };
  const setData = useCallback((fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })), []);
  return { data: current.data, error: current.error, loading: Boolean(path) && !current.data && !current.error, reload: useCallback(() => setTick((t) => t + 1), []), setData };
}

/** Wraps an async action with a busy flag. Errors go to onError. */
export function useAction(fn, onError) {
  const [busy, setBusy] = useState(false);
  const run = async (...args) => {
    if (busy) return undefined;
    setBusy(true);
    try { return await fn(...args); } catch (e) { onError(e); return undefined; } finally { setBusy(false); }
  };
  return [run, busy];
}

export function useTitle(title) {
  useEffect(() => { document.title = title ? `${title} · ResumeIQ` : 'ResumeIQ'; }, [title]);
}

/**
 * Debounced autosave for one resume. Saves run one at a time and carry the
 * revision, so edits are never sent out of order and never overwrite another tab.
 */
export function useAutosave(id, revision, onSaved) {
  const [status, setStatus] = useState({ state: 'saved' });
  const s = useRef({ revision, pending: null, running: null, timer: null });
  const saved = useRef(onSaved);
  saved.current = onSaved;

  const flush = useCallback(() => {
    const q = s.current;
    clearTimeout(q.timer);
    if (q.running) return q.running;
    if (!q.pending) return Promise.resolve(true);
    q.running = (async () => {
      try {
        while (q.pending) {
          const patch = q.pending;
          q.pending = null;
          setStatus({ state: 'saving' });
          try {
            const r = await api.put(`/resume/${id}`, { revision: q.revision, ...patch });
            q.revision = r.revision;
            saved.current(r);
          } catch (error) {
            q.pending = { ...patch, ...q.pending };
            setStatus({ state: error.code === 'stale_revision' ? 'conflict' : 'error', error });
            if (error.code === 'network') q.timer = setTimeout(flush, 8000);
            return false;
          }
        }
        setStatus({ state: 'saved' });
        return true;
      } finally { q.running = null; }
    })();
    return q.running;
  }, [id]);

  const queue = useCallback((patch) => {
    const q = s.current;
    q.pending = { ...q.pending, ...patch };
    setStatus((x) => (x.state === 'conflict' ? x : { state: 'dirty' }));
    clearTimeout(q.timer);
    q.timer = setTimeout(flush, 1200);
  }, [flush]);

  /** Adopts server state after a restore. */
  const reset = useCallback((rev) => { Object.assign(s.current, { revision: rev, pending: null }); setStatus({ state: 'saved' }); }, []);

  useEffect(() => {
    const q = s.current;
    const warn = (e) => { if (q.pending || q.running) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => { window.removeEventListener('beforeunload', warn); clearTimeout(q.timer); if (q.pending) flush(); };
  }, [flush]);

  return { status, queue, flush, reset, revision: () => s.current.revision };
}
