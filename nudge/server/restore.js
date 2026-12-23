/** Makes an uploaded backup safe to store: real people as owners, only known fields and types, nothing dangling. */
import E from '../src/core/errors.js';

const txt = (v, max) => v == null ? null : String(v).slice(0, max);
const time = v => Number.isFinite(v) && v > 0 && v < 4102444800000 ? v : null;

export function normaliseBackup(backup, team, actorId) {
  const d = backup && backup.data, list = k => Array.isArray(d[k]) ? d[k].filter(x => x && typeof x === 'object' && x.id) : [];
  if (!d || typeof d !== 'object' || !Array.isArray(d.contacts)) return backup;   // the engine explains what is wrong
  const oldTeam = ((d.meta || {}).team || []), people = new Set(team.map(t => t.id)), now = Date.now();
  const person = id => people.has(id) ? id : (team.find(t => t.name === (oldTeam.find(o => o && o.id === id) || {}).name) || { id: actorId }).id;
  const contacts = d.contacts.filter(c => c && typeof c === 'object').map(c => ({
    id: txt(c.id, 80), name: txt(c.name, 80), phone: /^\+\d{11,15}$/.test(c.phone || '') ? c.phone : null, value: Number.isFinite(c.value) && c.value >= 0 && c.value <= 1e12 ? c.value : 0,
    stage: txt(c.stage, 24), ownerId: person(c.ownerId), source: txt(c.source, 40), lostReason: txt(c.lostReason, 100),
    createdAt: time(c.createdAt) || now, updatedAt: time(c.updatedAt) || now, lastTouchAt: time(c.lastTouchAt) || now, lastInboundAt: time(c.lastInboundAt), stageAt: time(c.stageAt), wonAt: time(c.wonAt), closedAt: time(c.closedAt),
  }));
  const phones = contacts.map(c => c.phone).filter(Boolean);
  if (new Set(phones).size !== phones.length) throw E.validation('Backup has two leads with the same number.');
  const stages = (((d.meta || {}).config || {}).stages || []).map(s => s && s.id);
  if (contacts.some(c => !stages.includes(c.stage))) throw E.validation('Backup has leads in a stage that its settings don’t include.');
  const ids = new Set(contacts.map(c => c.id)), known = id => id == null || ids.has(id);
  const unique = xs => [...new Map(xs.map(x => [x.id, x])).values()];
  const reminders = unique(list('reminders').filter(r => ids.has(r.contactId) && time(r.at)).map(r => ({
    id: txt(r.id, 80), contactId: r.contactId, at: r.at, text: txt(r.text, 200) || 'Follow up', status: r.status === 'open' ? 'open' : 'done', ownerId: person(r.ownerId),
    createdAt: time(r.createdAt) || now, notifiedAt: time(r.notifiedAt), doneAt: time(r.doneAt), closedBy: txt(r.closedBy, 80) })));
  const events = unique(list('events').filter(e => known(e.contactId) && time(e.at)).map(e => ({
    id: txt(e.id, 80), at: e.at, contactId: e.contactId ?? null, contactName: txt(e.contactName, 80), actorId: txt(e.actorId, 80), actorName: txt(e.actorName, 80), type: txt(e.type, 40) || 'note', text: txt(e.text, 1000) || '', data: null })));
  const outbox = unique(list('outbox').filter(o => known(o.contactId) && time(o.at) && ['auto-reply', 'reminder', 'digest'].includes(o.kind)).map(o => ({
    id: txt(o.id, 80), at: o.at, kind: o.kind, to: txt(o.to, 80), toName: txt(o.toName, 80), contactId: o.contactId ?? null, text: txt(o.text, 4000) || '', status: txt(o.status, 20) || 'simulated' })));
  const threads = {}, seen = new Set();
  for (const [k, msgs] of Object.entries(d.threads || {})) {
    const id = k.startsWith('actor:') ? 'actor:' + person(k.slice(6)) : /^cust:\+\d{11,15}$/.test(k) ? k : null;
    if (!id || !Array.isArray(msgs)) continue;
    const ok = msgs.filter(m => m && m.id && time(m.at) && !seen.has(m.id) && seen.add(m.id)).map(m => ({ id: txt(m.id, 80), at: m.at, from: m.from === 'me' ? 'me' : 'nudge', text: txt(m.text, 4000) || '', ...(m.card && Array.isArray(m.card.rows) && { card: { title: txt(m.card.title, 80), tone: txt(m.card.tone, 10), rows: m.card.rows.slice(0, 10).filter(Array.isArray).map(r => [txt(r[0], 40), txt(r[1], 1000)]) } }) }));
    threads[id] = [...(threads[id] || []), ...ok].sort((a, b) => a.at - b.at);
  }
  return { ...backup, data: { contacts, reminders, events, outbox, threads, meta: { config: (d.meta || {}).config, lastDigest: txt((d.meta || {}).lastDigest, 10), team } } };
}
