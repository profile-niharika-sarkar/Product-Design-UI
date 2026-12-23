/* ui/adapters/remote · same interface as the local adapter, over the Nudge API */

import Ops from '../../core/operations.js';
import E from '../../core/errors.js';

/**
 * The session token lives in an HttpOnly cookie, so page scripts can never read it. Writes carry an
 * X-Requested-With header the server checks as a CSRF guard. `actorId` from the UI is dropped: the server
 * decides who the caller is.
 *
 * Reads asked for in the same moment travel as one /api/batch request. Every response names the workspace
 * version; when it moves (someone else's change, or a WhatsApp message), listeners repaint.
 */
function createRemoteAdapter({ baseUrl = '', fetchImpl = (...a) => fetch(...a), pulseMs = 15000, onSignedOut = () => {} } = {}) {
  const listeners = new Set();
  let skew = 0, version = 0, pending = null;
  const see = v => { if (v > version) { version = v; listeners.forEach(fn => fn(version)); } };

  async function request(method, url, body) {
    let res;
    const sentAt = Date.now();
    try {
      res = await fetchImpl(baseUrl + url, {
        method, credentials: 'include',
        headers: { Accept: 'application/json', 'X-Requested-With': 'nudge', ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch { throw new E.NudgeError('NETWORK', 'Network error — check your connection.'); }
    const header = k => res.headers && res.headers.get && res.headers.get(k);
    if (header('Date')) { const s = new Date(header('Date')).getTime() - (sentAt + Date.now()) / 2; skew = Math.abs(s) < 5000 ? 0 : s; }   // Date has one-second precision: ignore small gaps
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const err = E.fromJSON(json, res.status);
      if (err.code === 'UNAUTHENTICATED') onSignedOut();
      throw err;
    }
    see(Number(header('X-Nudge-Version')) || 0);
    return json;
  }
  async function flush() {
    const jobs = pending; pending = null;
    if (jobs.length === 1) { const r = Ops.buildRequest(jobs[0].op, jobs[0].args); return request(r.method, r.url).then(jobs[0].resolve, jobs[0].reject); }
    try {
      const { results } = await request('POST', '/api/batch', { ops: jobs.map(({ op, args }) => ({ op, args })) });
      jobs.forEach((j, i) => results[i] && 'data' in results[i] ? j.resolve(results[i].data) : j.reject(E.fromJSON(results[i], 500)));
    } catch (e) { jobs.forEach(j => j.reject(e)); }
  }
  function call(op, { actorId: _, ...args } = {}) {
    if (Ops.READS.has(op) && op !== 'backup') return new Promise((resolve, reject) => {
      if (!pending) { pending = []; setTimeout(flush, 0); }
      pending.push({ op, args, resolve, reject });
    });
    const r = Ops.buildRequest(op, args);
    return request(r.method, r.url, r.method === 'GET' ? null : r.body || {});
  }
  const session = () => request('GET', '/api/session');
  async function init() {
    const s = await session();
    if (pulseMs) {
      const pulse = () => { if (!document.hidden) request('GET', '/api/pulse').catch(() => {}); };
      setInterval(pulse, pulseMs);
      document.addEventListener('visibilitychange', pulse);
    }
    return { ...s, kind: 'remote' };
  }
  return { kind: 'remote', init, session, request, call, onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }, now: () => Date.now() + skew, clockOffset: () => 0, version: () => version };
}

export default { createRemoteAdapter };
