/** Translates between the engine's objects (camelCase, times in ms) and database rows (snake_case, timestamptz). */

const col = k => k.replace(/[A-Z]/g, c => '_' + c.toLowerCase());
const TABLES = {
  leads: { fields: ['id', 'name', 'phone', 'value', 'stage', 'ownerId', 'source', 'lostReason'], times: ['createdAt', 'updatedAt', 'lastTouchAt', 'lastInboundAt', 'stageAt', 'wonAt', 'closedAt'] },
  reminders: { fields: ['id', 'contactId', 'ownerId', 'text', 'status', 'closedBy'], times: ['at', 'createdAt', 'notifiedAt', 'doneAt'] },
  events: { fields: ['id', 'contactId', 'contactName', 'actorId', 'actorName', 'type', 'text', 'data'], times: ['at'] },
  outbox: { fields: ['id', 'kind', 'toName', 'contactId', 'text', 'status', 'error'], times: ['at'], rename: { to: 'recipient' } },
};

function toRow(table, o) {
  const t = TABLES[table], r = {};
  for (const k of t.fields) r[col(k)] = o[k] ?? null;
  for (const k of t.times) r[col(k)] = o[k] == null ? null : new Date(o[k]).toISOString();
  for (const [k, c] of Object.entries(t.rename || {})) r[c] = o[k] ?? null;
  return r;
}
function fromRow(table, r) {
  const t = TABLES[table], o = {};
  for (const k of t.fields) o[k] = r[col(k)] ?? null;
  for (const k of t.times) o[k] = r[col(k)] == null ? null : Date.parse(r[col(k)]);
  for (const [k, c] of Object.entries(t.rename || {})) o[k] = r[c] ?? null;
  return o;
}
const messageRow = (threadId, { id, at, from, ...body }) => ({ id, thread_id: threadId, at: new Date(at).toISOString(), sender: from, body });

/** load_workspace() JSON → the snapshot memstore.load() takes. */
export function toSnapshot(d) {
  const threads = {};
  for (const m of d.messages) (threads[m.thread_id] ||= []).push({ ...m.body, id: m.id, at: Date.parse(m.at), from: m.sender });
  return {
    contacts: d.leads.map(r => ({ ...fromRow('leads', r), value: Number(r.value) })),
    reminders: d.reminders.map(r => fromRow('reminders', r)),
    events: d.events.map(r => fromRow('events', r)),
    outbox: d.outbox.map(r => fromRow('outbox', r)),
    threads,
    meta: {
      config: d.config, lastDigest: d.last_digest, undo: d.undo,
      team: d.members.map(m => ({ id: m.user_id, name: m.name, role: m.role, phone: m.phone })),
    },
  };
}

/** What changed between two snapshots. Records are immutable, so identity tells changed from unchanged. */
export function diff(before, after, { replace = false } = {}) {
  const changes = {};
  const table = (name, a, b, row) => {
    const old = new Map(replace ? [] : a.map(x => [x.id, x])), put = [];
    for (const x of b) { if (old.get(x.id) !== x) put.push(row(x)); old.delete(x.id); }
    const del = [...old.keys()];
    if (put.length || del.length) changes[name] = { ...(put.length && { put }), ...(del.length && { del }) };
  };
  table('leads', before.contacts, after.contacts, x => toRow('leads', x));
  for (const t of ['reminders', 'events', 'outbox']) table(t, before[t], after[t], x => toRow(t, x));
  const old = new Set(replace ? [] : Object.values(before.threads).flat());
  const put = Object.entries(after.threads).flatMap(([threadId, list]) => list.filter(m => !old.has(m)).map(m => messageRow(threadId, m)));
  if (put.length) changes.messages = { put };
  if (before.meta.config !== after.meta.config) changes.config = after.meta.config;
  if (before.meta.lastDigest !== after.meta.lastDigest) changes.last_digest = after.meta.lastDigest ?? null;
  const was = (!replace && before.meta.undo) || {}, undo = Object.fromEntries(Object.entries(after.meta.undo || {}).filter(([k, v]) => was[k] !== v));
  if (Object.keys(undo).length) changes.undo = undo;
  if (replace) changes.replace = true;
  return Object.keys(changes).length ? changes : null;
}
