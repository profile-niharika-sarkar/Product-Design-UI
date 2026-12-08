// Remote backend: the same interface as the local adapter, backed by the server's REST API. The browser holds no
// authority: the session is an HttpOnly cookie and every request is authorised by the server.
import { buildRequest } from '../../../src/core/operations.js';

export class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

export async function createRemoteBackend({ base = '', fetchImpl = globalThis.fetch.bind(globalThis) } = {}) {
  let info = null;
  const listeners = { deliver: new Set(), message: new Set(), unauthenticated: new Set() };

  async function request(method, url, body) {
    const res = await fetchImpl(base + url, {
      method, credentials: 'same-origin',
      headers: { 'X-Nudge': '1', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const type = res.headers.get('content-type') || '';
    const data = type.includes('json') ? await res.json().catch(() => ({})) : await res.text();
    if (!res.ok) {
      if (res.status === 401 && url !== '/api/login') listeners.unauthenticated.forEach((fn) => fn());
      throw new ApiError(res.status, data?.error, data?.message || `Request failed (${res.status}).`);
    }
    return data;
  }

  const session = async () => (info = await request('GET', '/api/session'));
  await session();

  return {
    kind: 'remote',
    now: () => Date.now(),
    on: (type, fn) => { listeners[type].add(fn); return () => listeners[type].delete(fn); },
    // In the hosted app you are always yourself; the simulator can also play a customer.
    personas: () => (info?.actor ? [
      { phone: info.actor.phone, label: info.actor.name, sub: info.actor.role === 'owner' ? 'Owner · you' : 'You', staff: true },
      ...(info.simulate ? [{ phone: '919812300456', label: 'Test customer', sub: 'Simulated', staff: false }] : []),
    ] : []),
    customerName: () => 'Test customer',
    session,
    login: async (phone, password) => { const r = await request('POST', '/api/login', { phone, password }); await session(); return r.actor; },
    logout: async () => { await request('POST', '/api/logout').catch(() => {}); await session(); },
    call: (op, args) => { const r = buildRequest(op, args); return request(r.method, r.url, r.body); },
    simulate: (from, text) => request('POST', '/api/simulate', { from, text }),
    tick: async () => 0, // the server's scheduler runs on its own
    clock: null,
    reset: null,
  };
}
