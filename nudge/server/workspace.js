/**
 * Runs the CRM engine against a workspace stored in Supabase.
 *
 * transact(): load the workspace (or reuse the cached copy if its version is unchanged), run `fn` on an
 * in-memory engine, then commit only what changed. The commit names the version it was based on; if someone
 * else saved first, everything is reloaded and `fn` runs again, so no change is ever lost or half-applied.
 */
import Mem from '../src/data/memstore.js';
import Eng from '../src/core/engine.js';
import C from '../src/core/config.js';
import W from '../src/core/when.js';
import E from '../src/core/errors.js';
import { toSnapshot, diff } from './rows.js';

const MAX_TRIES = 6, MAX_CACHED = 100;

/** Postgres text and jsonb reject NUL and half an emoji; user input can contain both. */
const clean = v => JSON.parse(JSON.stringify(v), (_, x) => typeof x === 'string' ? x.replace(/\0/g, '').toWellFormed() : x);

export function createWorkspaces({ db, whatsapp }) {
  const cache = new Map();    // workspace id → { version, snapshot }
  const homes = new Map();    // user id → workspace id

  async function rpc(name, args) {
    const { data, error } = await db().rpc(name, args);
    if (!error) return data;
    if (error.code === '23505' && /members_pkey/.test(error.message)) throw E.conflict('You already belong to a workspace.');
    if (error.code === '23505') throw E.conflict('That number is already used in this workspace.', { field: 'phone' });
    throw Object.assign(new Error(`${name}: ${error.message}`), { pg: error.code });
  }
  function remember(id, version, snapshot) {
    cache.delete(id); cache.set(id, { version, snapshot });
    if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value);
    if (homes.size > 5000) homes.clear();
  }
  async function load({ userId, workspaceId, full }) {
    const knownId = workspaceId || homes.get(userId), known = full ? undefined : cache.get(knownId);
    const d = userId
      ? await rpc('load_for_user', { p_user: userId, p_known_id: knownId || null, p_known: known ? known.version : null, p_full: !!full })
      : await rpc('load_workspace', { p_workspace: workspaceId, p_known: known ? known.version : null, p_full: !!full });
    if (!d) { homes.delete(userId); return null; }
    if (userId) homes.set(userId, d.id);
    if (!d.config) return { id: d.id, version: d.version, snapshot: known.snapshot };
    const snapshot = toSnapshot(d);
    if (!full) remember(d.id, d.version, snapshot);
    return { id: d.id, version: d.version, snapshot };
  }

  /** @returns {{ result, version, id }}; or null when the user has no workspace, or `inboundId` was handled before. */
  async function transact({ userId, workspaceId, inboundId = null, full = false }, fn) {
    for (let i = 0; i < MAX_TRIES; i++) {
      const w = await load({ userId, workspaceId, full });
      if (!w) return null;
      const live = whatsapp.isLive(w.id), store = Mem.createMemStore(), posts = [];
      const engine = Eng.createEngine({ store, onPost: (threadId, m) => posts.push({ threadId, m }) });
      store.load(w.snapshot);
      const before = store.snapshot(), team = store.meta('team');
      // `send` decides what leaves the building: 'all', 'alerts' (not the replies to something typed in the web app) or 'none'.
      const run = { engine, store, live, actorId: userId, workspaceId: w.id, send: 'alerts', replace: false };
      const tz = store.meta('config').timezone || 'UTC';
      const result = W.withZone(tz, () => {
        const r = fn(run);
        if (r && typeof r.then === 'function') throw new Error('transact() callbacks must be synchronous');
        return r;
      });
      const phoneOf = id => (team.find(t => t.id === id) || {}).phone;
      const queue = [], old = new Set(before.outbox.map(o => o.id));
      const addToQueue = (phone, body, outboxId = null) => queue.push({ to_phone: phone, body: body.slice(0, 4000), outbox_id: outboxId });
      for (const o of store.outbox().filter(x => !x.status && (run.replace || !old.has(x.id)))) {
        const phone = o.kind === 'auto-reply' ? (store.getContact(o.contactId) || {}).phone : phoneOf(o.actorId);
        const status = run.send === 'none' ? 'simulated' : !live ? 'not_connected' : !phone ? 'no_phone' : 'queued';
        store.setOutbox({ ...o, status });
        if (status === 'queued') addToQueue(phone, o.text, o.id);
      }
      if (live && run.send !== 'none') for (const { threadId, m } of posts) {
        if (m.from !== 'nudge' || !threadId.startsWith('actor:')) continue;       // customers' messages go out through the outbox
        const kind = m.actions && m.actions.some(a => a.op === 'completeReminder') || m.card && m.card.title === 'Morning digest' ? 'outbox' : m.actions ? 'alert' : 'reply';
        const phone = phoneOf(threadId.slice(6));
        if (phone && (kind === 'alert' || (kind === 'reply' && run.send === 'all'))) addToQueue(phone, Eng.messageText(m));
      }
      const after = store.snapshot(), changes = diff(before, after, { replace: run.replace });
      if (!changes && !inboundId) return { result, version: w.version, id: w.id };
      if (queue.length) changes.queue = queue;
      const c = await rpc('commit_workspace', { p_workspace: w.id, p_expected: w.version, p_changes: clean(changes || {}), p_inbound_id: inboundId });
      if (c.ok) {
        if (run.replace || full) cache.delete(w.id); else remember(w.id, c.version, after);
        if (queue.length) await flush(w.id);
        return { result, version: c.version, id: w.id };
      }
      if (c.reason === 'duplicate') return null;
      cache.delete(w.id);
      await new Promise(r => setTimeout(r, 20 + Math.random() * 60 * (i + 1)));
    }
    throw E.conflict('Several people are saving at once. Please try again.');
  }

  /** Sends whatever is queued for a workspace. Failures stay queued; the scheduled job retries them with a growing delay. */
  async function flush(id) {
    if (!whatsapp.isLive(id)) return 0;
    let sent = 0;
    try {
      const jobs = await rpc('claim_deliveries', { p_workspace: id });
      await Promise.all(jobs.map(async j => {
        const r = await whatsapp.send(j.to_phone, j.body);
        if (r.ok) sent++;
        await rpc('finish_delivery', { p_id: j.id, p_status: r.ok ? 'sent' : (r.permanent || j.attempts >= 5) ? 'failed' : 'queued', p_error: r.ok ? null : r.error, p_wa_message_id: r.id || null });
      }));
    } catch (e) { console.error('delivery', e.message); }   // the change itself is saved; never fail the request over a send
    return sent;
  }

  async function create({ userId, business, name, phone, currency, timezone, countryCode }) {
    const v = C.validateConfig({ workspaceName: business, currency, timezone, countryCode, locale: currency === 'INR' ? 'en-IN' : 'en' });
    if (!v.ok) throw E.validation(v.errors[0]);
    return rpc('create_workspace', { p_user: userId, p_name: name, p_phone: phone, p_config: clean(v.value) });
  }
  return { transact, load, flush, rpc, create, forget: userId => homes.delete(userId) };
}
