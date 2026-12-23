/** Turns untrusted request arguments into the types each operation expects. Unlisted arguments are dropped. */
import E from '../src/core/errors.js';

const bad = (field, msg) => E.validation(msg, { field });
const str = max => (v, k) => { if (typeof v !== 'string' && typeof v !== 'number') throw bad(k, `${k} must be text.`); return String(v).slice(0, max); };
const orNull = f => Object.assign((v, k) => v === '' ? null : f(v, k), { nullable: true });
const int = (lo, hi) => (v, k) => { const n = Number(v); if (!Number.isInteger(n) || n < lo || n > hi) throw bad(k, `${k} must be a whole number from ${lo} to ${hi}.`); return n; };
const amount = (v, k) => { if (typeof v === 'number' || typeof v === 'string') return v; throw bad(k, 'Deal value must be an amount.'); };
const bool = v => v === true || v === 'true' || v === '1';
const when = v => { const n = Number(v), now = Date.now(); if (!Number.isFinite(n) || n > now + 5 * 366 * 864e5) throw bad('at', 'Pick a time within the next five years.'); return n; };
const object = (v, k) => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw bad(k, `${k} must be an object.`); return v; };
const limits = v => {
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch { v = null; } }
  return Object.fromEntries(Object.entries(object(v || {}, 'limits')).slice(0, 10).map(([k, n]) => [k, int(1, 5000)(n, 'limits')]));
};
const id = str(80), text = str(4000);

export const ARGS = {
  board: { q: str(100), owner: id, tier: id, sort: id, limits }, followUps: { mine: bool }, outbox: { kind: id, limit: int(1, 1000) },
  activity: { type: id, contactId: id, limit: int(1, 5000), offset: int(0, 5000) }, leadDetail: { id }, thread: { threadId: id },
  addLead: { name: str(200), phone: orNull(str(40)), value: orNull(amount), stage: orNull(id), note: str(1000), source: str(40) },
  updateLead: { id, name: str(80), phone: orNull(str(40)), value: orNull(amount), ownerId: id }, deleteLead: { id },
  moveStage: { id, stage: id, lostReason: orNull(str(100)), value: orNull(amount) }, addNote: { id, text },
  scheduleReminder: { id, at: when, text }, rescheduleReminder: { rid: id, at: when }, snoozeReminder: { rid: id, minutes: int(1, 43200) }, completeReminder: { rid: id },
  undo: { undoId: orNull(id) }, updateConfig: { config: object }, restore: { backup: object }, reset: { demo: bool },
  bot: { text }, inbound: { phone: str(40), name: str(80), text },
};
export function readArgs(op, raw = {}) {
  const out = {};
  for (const [k, f] of Object.entries(ARGS[op] || {})) {
    if (raw[k] === undefined || (raw[k] === null && !f.nullable)) continue;
    out[k] = raw[k] === null ? null : f(raw[k], k);
  }
  return out;
}
