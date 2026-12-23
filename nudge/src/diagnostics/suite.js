/* tests/suite · runs in the browser against isolated in-memory stores */

import W from '../core/when.js';
import F from '../core/format.js';
import S from '../core/scoring.js';
import P from '../core/permissions.js';
import C from '../core/config.js';
import E from '../core/errors.js';
import Mem from '../data/memstore.js';
import Svc from '../core/services.js';
import Bot from '../core/bot.js';
import Sch from '../core/scheduler.js';
import Ops from '../core/operations.js';
import St from '../ui/state.js';
import Seed from '../seed/demo.js';
import Local from '../ui/adapters/local.js';
import Remote from '../ui/adapters/remote.js';

const T0 = new Date(2026, 11, 8, 9, 0).getTime();          // Tue 8 Dec 2026, 09:00 local
const { HOUR, MIN, DAY } = W;
const TEAM = [{ id: 'o', name: 'Olivia Owner', role: 'owner' }, { id: 'm', name: 'Max Member', role: 'member' }];
const fail = msg => { throw new Error(msg); };
const eq = (a, b, msg) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) fail(`${msg ? msg + ': ' : ''}expected ${y}, got ${x}`); };
const ok = (v, msg) => { if (!v) fail(msg || 'expected truthy'); };
const throwsCode = (fn, code) => { try { fn(); } catch (e) { if (e.code === code) return e; fail(`expected ${code}, got ${e.code || e.message}`); } fail(`expected ${code}, nothing thrown`); };
const d = t => { const x = new Date(t); return [x.getFullYear(), x.getMonth() + 1, x.getDate(), x.getHours(), x.getMinutes()]; };
function harness(overrides) {
  const store = Mem.createMemStore(), clock = Sch.createClock(T0);
  const configRef = { get: () => store.meta('config') };
  store.setMeta('config', C.validateConfig(overrides || {}).value);
  store.setMeta('team', TEAM);
  const perms = P.createPermissions(configRef.get);
  const svc = Svc.createServices({ store, clock, configRef, perms });
  const posts = [];
  const post = (t, m) => { posts.push({ t, m }); store.appendMessage(t, { id: svc.uid('m'), at: clock.now(), ...m }); };
  const sch = Sch.createScheduler({ store, clock, configRef, post, uid: svc.uid });
  const bot = Bot.createBot({ services: svc, clock, configRef });
  const add = (name, phone, extra) => svc.addLead('o', { name, phone, ...extra }).contact;
  return { store, clock, svc, sch, bot, posts, add, say: (a, t) => bot.handle(a, t) };
}
const tests = [];
const t = (group, name, fn) => tests.push({ group, name, fn });

/* when */
t('when', 'tomorrow 4pm + leftover text', () => { const r = W.parseWhen('tomorrow 4pm call back', T0); eq(d(r.at), [2026, 12, 9, 16, 0]); eq(r.rest, 'call back'); });
t('when', 'relative: in 2 hours, in 30m', () => { eq(W.parseWhen('in 2 hours', T0).at, T0 + 2 * HOUR); const r = W.parseWhen('in 30m ping', T0); eq(r.at, T0 + 30 * MIN); eq(r.rest, 'ping'); eq(W.parseWhen('in half an hour', T0).at, T0 + 30 * MIN); });
t('when', 'weekday rolls forward', () => { eq(d(W.parseWhen('fri', T0).at), [2026, 12, 11, 10, 0]); eq(d(W.parseWhen('tuesday 3pm', T0).at), [2026, 12, 15, 15, 0]); eq(d(W.parseWhen('next week', T0).at), [2026, 12, 15, 10, 0]); });
t('when', 'bare times pick today or tomorrow', () => { eq(d(W.parseWhen('5pm', T0).at), [2026, 12, 8, 17, 0]); eq(d(W.parseWhen('8am', T0).at), [2026, 12, 9, 8, 0]); eq(d(W.parseWhen('at 3', T0).at), [2026, 12, 8, 15, 0]); eq(d(W.parseWhen('17:30', T0).at), [2026, 12, 8, 17, 30]); });
t('when', 'calendar dates', () => { eq(d(W.parseWhen('25 dec', T0).at), [2026, 12, 25, 10, 0]); eq(d(W.parseWhen('dec 31 6pm', T0).at), [2026, 12, 31, 18, 0]); eq(d(W.parseWhen('12/1', T0).at), [2027, 1, 12, 10, 0]); });
t('when', 'day parts and tonight', () => { eq(d(W.parseWhen('tomorrow morning', T0).at), [2026, 12, 9, 9, 0]); eq(d(W.parseWhen('tonight', T0).at), [2026, 12, 8, 20, 0]); eq(d(W.parseWhen('fri evening', T0).at), [2026, 12, 11, 18, 0]); });
t('when', 'no date → null; casing kept', () => { eq(W.parseWhen('send samples', T0), null); eq(W.parseWhen('Tomorrow 11am send PDF to Kavya', T0).rest, 'send PDF to Kavya'); });
t('when', 'formatWhen labels', () => { eq(W.formatWhen(T0 + HOUR, T0), 'Today 10 am'); eq(W.formatWhen(T0 + DAY + 30 * MIN, T0), 'Tomorrow 9:30 am'); eq(W.relative(T0 - 3 * HOUR, T0), '3h ago'); });

/* format */
t('format', 'normalises phone numbers', () => { eq(F.normPhone('98200 11223'), '+919820011223'); eq(F.normPhone('+91 98200-11223'), '+919820011223'); eq(F.normPhone('098200 11223'), '+919820011223'); eq(F.normPhone('12345'), null); eq(F.normPhone('+44 20 7946 0958'), '+442079460958'); });
t('format', 'formats phone numbers', () => { eq(F.fmtPhone('+919820011223'), '+91 98200 11223'); eq(F.fmtPhone('+442079460958'), '+44 20794 60958'); });
t('format', 'parses amounts', () => { eq(F.parseAmount('45k'), 45000); eq(F.parseAmount('1.5L'), 150000); eq(F.parseAmount('2 lakh'), 200000); eq(F.parseAmount('₹2,500'), 2500); eq(F.parseAmount('Rs 1,200'), 1200); eq(F.parseAmount('1.2cr'), 12000000); eq(F.parseAmount('abc'), null); });
t('format', 'currency follows locale', () => { const f = F.createFormat(() => C.DEFAULT_CONFIG); ok(f.money(120000).includes('1,20,000'), f.money(120000)); eq(f.moneyShort(150000), '₹1.5L'); eq(f.moneyShort(45000), '₹45k'); eq(f.pct(0.666), '67%'); });
t('format', 'CSV cells are escaped', () => { eq(F.csvCell('a,"b"'), '"a,""b"""'); ok(F.csvCell('=SUM(A1)').startsWith(`"'`), 'formula guarded'); eq(F.csvCell('plain'), 'plain'); });

/* scoring */
const lead = o => ({ stage: 'new', value: 0, createdAt: T0, lastTouchAt: T0, ...o });
t('scoring', 'hot late-stage beats quiet new lead', () => {
  const a = S.scoreLead(lead({ stage: 'negotiating', value: 90000 }), { now: T0, config: C.DEFAULT_CONFIG });
  const b = S.scoreLead(lead({ value: 2000, lastTouchAt: T0 - 12 * DAY }), { now: T0, config: C.DEFAULT_CONFIG });
  ok(a.score > b.score); eq(a.tier, 'hot'); eq(b.tier, 'cold'); ok(b.cold); ok(b.reasons.some(r => r.startsWith('Quiet')));
});
t('scoring', 'overdue follow-up raises priority', () => {
  const base = S.scoreLead(lead({}), { now: T0, config: C.DEFAULT_CONFIG });
  const late = S.scoreLead(lead({}), { now: T0, config: C.DEFAULT_CONFIG, openReminders: [{ at: T0 - HOUR }] });
  ok(late.score > base.score); ok(late.reasons.includes('Overdue follow-up'));
});
t('scoring', 'closed leads and custom weights', () => {
  eq(S.scoreLead(lead({ stage: 'won' }), { now: T0, config: C.DEFAULT_CONFIG }).tier, 'closed');
  const cfg = C.validateConfig({ scoring: { value: 100, recency: 0, stage: 0, urgency: 0, valueCap: 100000 } }).value;
  eq(S.scoreLead(lead({ value: 25000 }), { now: T0, config: cfg }).score, 25);
});

/* config */
t('config', 'defaults validate', () => ok(C.validateConfig({}).ok));
t('config', 'rejects broken business rules', () => {
  ok(!C.validateConfig({ stages: [{ id: 'a', label: 'A', type: 'open' }, { id: 'b', label: 'B', type: 'open' }, { id: 'c', label: 'C', type: 'lost' }] }).ok, 'no won stage');
  ok(!C.validateConfig({ scoring: { value: -1 } }).ok, 'negative weight');
  ok(!C.validateConfig({ permissions: { owner: ['lead.create'] } }).ok, 'owner lock-out');
  ok(!C.validateConfig({ permissions: { member: ['fly.rocket'] } }).ok, 'unknown permission');
  ok(!C.validateConfig({ digestHour: 25 }).ok, 'hour out of range');
});
t('config', 'deep-merges partial overrides', () => { const v = C.validateConfig({ reminders: { snoozeMinutes: 30 } }).value; eq(v.reminders.defaultHour, 10); eq(v.reminders.snoozeMinutes, 30); ok(Object.isFrozen(v.stages)); });

/* permissions */
t('permissions', 'member cannot delete; store untouched', () => { const h = harness(), c = h.add('A', '9000000001'); const v = h.store.version; throwsCode(() => h.svc.deleteLead('m', { id: c.id }), 'FORBIDDEN'); ok(h.store.getContact(c.id)); eq(h.store.version, v); });
t('permissions', 'customers can only message', () => { const h = harness(); throwsCode(() => h.svc.addLead('cust:+919999999999', { name: 'X' }), 'FORBIDDEN'); ok(h.svc.inbound('cust:+919999999999', { text: 'hi' }).created); throwsCode(() => h.svc.addLead('nobody', { name: 'x' }), 'UNAUTHENTICATED'); });
t('permissions', 'resolved map drives the UI', () => { const h = harness(); eq(h.svc.permissions('m')['lead.delete'], false); eq(h.svc.permissions('m')['lead.create'], true); ok(Object.values(h.svc.permissions('o')).every(Boolean)); });
t('permissions', 'settings need config.update; grants apply live', () => {
  const h = harness();
  throwsCode(() => h.svc.updateConfig('m', { config: { coldDays: 3 } }), 'FORBIDDEN');
  h.svc.updateConfig('o', { config: { coldDays: 3, permissions: { member: [...C.DEFAULT_CONFIG.permissions.member, 'lead.delete'] } } });
  eq(h.svc.config().coldDays, 3);
  const c = h.add('B', '9000000002'); h.svc.deleteLead('m', { id: c.id }); eq(h.store.getContact(c.id), null);
});

/* services */
t('services', 'addLead validates input', () => { const h = harness(); throwsCode(() => h.svc.addLead('o', { name: ' ' }), 'VALIDATION'); throwsCode(() => h.svc.addLead('o', { name: 'X', phone: 'abc12' }), 'VALIDATION'); h.add('A', '9000000001'); throwsCode(() => h.add('B', '+91 90000 00001'), 'CONFLICT'); });
t('services', 'inbound creates once, then matches by phone', () => {
  const h = harness(), a = h.svc.inbound('cust:+919811100000', { name: 'Zoya Ali', text: 'hi' }), b = h.svc.inbound('cust:+919811100000', { text: 'price?' });
  ok(a.created); ok(a.autoReply.includes('Zoya')); ok(!b.created); eq(b.contact.id, a.contact.id); eq(h.store.outbox().length, 1); eq(h.store.eventsFor(a.contact.id).filter(e => e.type === 'inbound').length, 2);
});
t('services', 'won closes open follow-ups', () => { const h = harness(), c = h.add('A'); const r = h.svc.scheduleReminder('o', { id: c.id, at: T0 + HOUR }).reminder; const res = h.svc.moveStage('o', { id: c.id, stage: 'won', value: 5000 }); eq(res.closedReminders, 1); eq(h.store.reminder(r.id).status, 'done'); eq(h.store.getContact(c.id).value, 5000); ok(h.store.getContact(c.id).wonAt); });
t('services', 'lost keeps a reason', () => { const h = harness(), c = h.add('A'); h.svc.moveStage('o', { id: c.id, stage: 'lost' }); eq(h.store.getContact(c.id).lostReason, 'Other'); throwsCode(() => h.svc.moveStage('o', { id: c.id, stage: 'nope' }), 'VALIDATION'); });
t('services', 'snooze, reschedule, complete', () => {
  const h = harness(), c = h.add('A'), r = h.svc.scheduleReminder('o', { id: c.id, at: T0 + HOUR }).reminder;
  eq(h.svc.snoozeReminder('o', { rid: r.id }).reminder.at, T0 + HOUR + 120 * MIN);
  eq(h.svc.rescheduleReminder('o', { rid: r.id, at: T0 + DAY }).reminder.at, T0 + DAY);
  h.svc.completeReminder('o', { rid: r.id }); eq(h.store.reminder(r.id).status, 'done');
  throwsCode(() => h.svc.completeReminder('o', { rid: r.id }), 'VALIDATION');
  throwsCode(() => h.svc.scheduleReminder('o', { id: c.id, at: T0 - DAY }), 'VALIDATION');
});
t('services', 'board paginates and caches by version', () => {
  const h = harness(); for (let i = 0; i < 7; i++) h.add('Lead ' + i);
  const b1 = h.svc.board('o', {}), col = b1.columns[0];
  eq([col.items.length, col.total, col.hasMore, col.remaining], [5, 7, true, 2]);
  ok(h.svc.board('o', {}) === b1, 'cache hit'); eq(h.svc.board('o', { limits: { new: 10 } }).columns[0].items.length, 7);
  h.add('Lead 8'); ok(h.svc.board('o', {}) !== b1, 'invalidated');
});
t('services', 'stage removal blocked while in use', () => { const h = harness(); h.add('A'); const stages = C.DEFAULT_CONFIG.stages.filter(s => s.id !== 'new'); throwsCode(() => h.svc.updateConfig('o', { config: { stages } }), 'VALIDATION'); });
t('services', 'backup → restore round trip, CSV export', () => {
  const h = harness(); h.add('A', '9000000001', { value: 1000 }); h.add('B');
  const { backup } = h.svc.backup('o'); throwsCode(() => h.svc.restore('o', { backup: {} }), 'VALIDATION'); throwsCode(() => h.svc.restore('m', { backup }), 'FORBIDDEN');
  const h2 = harness(); h2.svc.restore('o', { backup: JSON.parse(JSON.stringify(backup)) }); eq(h2.store.contacts().length, 2); ok(h2.store.contactByPhone('+919000000001'));
  const csv = h.svc.exportCsv('o').csv.split('\r\n'); eq(csv.length, 3); ok(csv[0].startsWith('Name,Phone,Stage'));
});

/* undo */
const ALLOWED = ['deleteContact', 'restoreContact', 'updateContact', 'setStage', 'reopenReminders', 'removeEvent', 'deleteReminder', 'rescheduleReminder'];
t('undo', 'add → undo removes lead, events and index', () => { const h = harness(), c = h.add('A', '9000000001'); const r = h.svc.undo('o'); eq(h.store.getContact(c.id), null); eq(h.store.contactByPhone('+919000000001'), null); eq(h.store.events().length, 0); ok(r.ops.every(o => ALLOWED.includes(o))); });
t('undo', 'move → undo restores stage and reopens follow-ups', () => {
  const h = harness(), c = h.add('A'), r = h.svc.scheduleReminder('o', { id: c.id, at: T0 + HOUR }).reminder;
  h.svc.moveStage('o', { id: c.id, stage: 'won' }); const u = h.svc.undo('o');
  eq(h.store.getContact(c.id).stage, 'new'); eq(h.store.getContact(c.id).wonAt, null); eq(h.store.reminder(r.id).status, 'open'); eq(u.ops, ['removeEvent', 'setStage', 'reopenReminders']);
});
t('undo', 'delete → undo restores everything', () => {
  const h = harness(), c = h.add('A', '9000000001'); h.svc.addNote('o', { id: c.id, text: 'n' }); h.svc.scheduleReminder('o', { id: c.id, at: T0 + HOUR });
  const before = h.store.eventsFor(c.id).length; h.svc.deleteLead('o', { id: c.id }); eq(h.store.remindersFor(c.id).length, 0);
  h.svc.undo('o'); ok(h.store.getContact(c.id)); eq(h.store.remindersFor(c.id).length, 1); eq(h.store.eventsFor(c.id).length, before); eq(h.store.contactByPhone('+919000000001').id, c.id); ok(!h.store.events().some(e => e.type === 'deleted'));
});
t('undo', 'per-person, bounded stacks', () => {
  const h = harness({ undoDepth: 3 }), c = h.add('A'); for (let i = 0; i < 5; i++) h.svc.addNote('o', { id: c.id, text: 'n' + i });
  throwsCode(() => h.svc.undo('m'), 'VALIDATION'); h.svc.undo('o'); h.svc.undo('o'); h.svc.undo('o'); throwsCode(() => h.svc.undo('o'), 'VALIDATION'); eq(h.store.eventsFor(c.id).filter(e => e.type === 'note').length, 2);
});
t('undo', 'stale undo id is refused', () => { const h = harness(), a = h.svc.addLead('o', { name: 'A' }); h.add('B'); throwsCode(() => h.svc.undo('o', { undoId: a.undoId }), 'CONFLICT'); });
t('undo', 'failed undo rolls back atomically', () => {
  const h = harness(), c = h.add('A'); h.svc.moveStage('o', { id: c.id, stage: 'quoted' });
  const evs = h.store.events().length; h.store.deleteContact(c.id);   // someone removed it underneath us
  throwsCode(() => h.svc.undo('o'), 'NOT_FOUND'); eq(h.store.events().length, evs, 'removeEvent rolled back');
});

/* store */
t('store', 'indexes follow phone changes', () => { const s = Mem.createMemStore(); s.putContact({ id: 'a', name: 'A', phone: '+911' }); s.putContact({ id: 'a', name: 'A', phone: '+912' }); eq(s.contactByPhone('+911'), null); eq(s.contactByPhone('+912').id, 'a'); s.putReminder({ id: 'r2', contactId: 'a', at: 2 }); s.putReminder({ id: 'r1', contactId: 'a', at: 1 }); eq(s.remindersFor('a').map(r => r.id), ['r1', 'r2']); });
t('store', 'transactions roll back on error', () => { const s = Mem.createMemStore(); try { s.transaction(() => { s.putContact({ id: 'a', name: 'A', phone: '+911' }); s.addEvent({ id: 'e', contactId: 'a', at: 1 }); throw new Error('boom'); }); } catch { /* expected */ } eq(s.contacts().length, 0); eq(s.contactByPhone('+911'), null); eq(s.eventsFor('a').length, 0); eq(s.version, 0); });
t('store', 'memo invalidates on version and time bucket', () => { const s = Mem.createMemStore(); let n = 0; const q = b => s.memo('k', b, () => ++n); q(1); q(1); eq(n, 1); q(2); eq(n, 2); s.setMeta('x', 1); q(2); eq(n, 3); });

/* bot */
t('bot', 'add with phone, value and note', () => { const h = harness(), r = h.say('o', 'add Priya Nair 99000 12345 12k diwali hampers'); eq(r[0].card.title, 'Lead added'); const c = h.store.contactByPhone('+919900012345'); eq([c.name, c.value], ['Priya Nair', 12000]); ok(h.store.eventsFor(c.id).some(e => e.type === 'note' && e.text === 'diwali hampers')); });
t('bot', 'add understands lakh and no phone', () => { const h = harness(); h.say('o', 'add Ravi Shah 9876543210 2 lakh'); eq(h.store.contactByPhone('+919876543210').value, 200000); h.say('o', 'add Neha 5k'); eq(h.store.contacts().find(c => c.name === 'Neha').value, 5000); });
t('bot', 'remind parses when + what, or uses defaults', () => {
  const h = harness(); h.add('Priya Nair'); h.say('o', 'remind Priya tomorrow 4pm call back'); h.say('o', 'remind priya check in');
  const rs = h.store.reminders().sort((a, b) => a.at - b.at); eq(d(rs[0].at), [2026, 12, 9, 10, 0]); eq(rs[0].text, 'check in'); eq(d(rs[1].at), [2026, 12, 9, 16, 0]); eq(rs[1].text, 'call back');
});
t('bot', 'move, won, lost', () => {
  const h = harness(), p = h.add('Priya Nair'), r = h.add('Ravi Shah');
  h.say('o', 'move Priya quoted'); eq(h.store.getContact(p.id).stage, 'quoted');
  h.say('o', 'won Priya 15k'); eq([h.store.getContact(p.id).stage, h.store.getContact(p.id).value], ['won', 15000]);
  h.say('o', 'lost Ravi price'); eq(h.store.getContact(r.id).lostReason, 'Price');
});
t('bot', 'done completes the next follow-up', () => { const h = harness(), p = h.add('Priya'); h.svc.scheduleReminder('o', { id: p.id, at: T0 + HOUR }); const r = h.say('o', 'done priya'); eq(r[0].card.title, 'Marked done'); eq(h.store.reminders()[0].status, 'done'); });
t('bot', 'today, list, find and help reply', () => {
  const h = harness(), p = h.add('Priya Nair', null, { value: 3000 }); h.svc.scheduleReminder('o', { id: p.id, at: T0 + HOUR, text: 'ring' });
  ok(h.say('o', 'today')[0].text.includes('Priya Nair')); ok(h.say('o', 'list')[0].text.includes('New: 1')); ok(h.say('o', 'list new')[0].text.includes('Priya'));
  ok(h.say('o', 'find pri')[0].text.includes('Priya Nair')); ok(h.say('o', 'help')[0].text.includes('remind'));
});
t('bot', 'typos and ambiguity get helpful replies', () => {
  const h = harness(); const r = h.say('o', 'remnd x tomorrow'); ok(r[0].error); ok(r[0].text.includes('remind'));
  h.add('Amit Shah'); h.add('Amit Rao'); ok(h.say('o', 'note Amit hello')[0].text.includes('Which one')); ok(h.say('o', 'note Zed hi')[0].error);
});
t('bot', 'undo via chat; errors never throw', () => { const h = harness(); h.say('o', 'add Kiran 9000000009'); h.say('o', 'undo'); eq(h.store.contacts().length, 0); ok(h.say('m', 'undo')[0].error); });

/* scheduler */
t('scheduler', 'due follow-ups notify once', () => {
  const h = harness({ digestHour: 23 }), c = h.add('A'); h.svc.scheduleReminder('o', { id: c.id, at: T0 + HOUR });
  eq(h.sch.tick().sent, 0); h.clock.advance(2 * HOUR); eq(h.sch.tick().sent, 1); eq(h.sch.tick().sent, 0);
  ok(h.posts.some(p => p.t === 'actor:o' && p.m.actions.some(a => a.op === 'completeReminder'))); eq(h.store.outbox().filter(o => o.kind === 'reminder').length, 1);
});
t('scheduler', 'morning digest once per day', () => {
  const h = harness({ digestHour: 9 }), c = h.add('A'); h.svc.scheduleReminder('o', { id: c.id, at: T0 + 2 * HOUR });
  h.sch.tick(); eq(h.posts.filter(p => p.m.card && p.m.card.title === 'Morning digest').length, 1); h.sch.tick(); eq(h.posts.filter(p => p.m.card && p.m.card.title === 'Morning digest').length, 1);
  h.clock.advance(DAY); h.sch.tick(); eq(h.posts.filter(p => p.m.card && p.m.card.title === 'Morning digest').length, 2);
});
t('scheduler', 'next reminder lookup', () => { const h = harness(), c = h.add('A'); h.svc.scheduleReminder('o', { id: c.id, at: T0 + 3 * HOUR }); h.svc.scheduleReminder('o', { id: c.id, at: T0 + HOUR }); eq(h.sch.nextReminderAt(), T0 + HOUR); });

/* operations + adapters */
t('operations', 'builds REST requests', () => {
  eq(Ops.buildRequest('moveStage', { id: 'c1', stage: 'won' }), { method: 'POST', url: '/api/leads/c1/stage', body: { stage: 'won' } });
  const g = Ops.buildRequest('board', { q: 'kav', limits: { new: 10 } }); eq(g.method, 'GET'); ok(g.url.startsWith('/api/board?q=kav&limits=')); eq(g.body, null);
  eq(Ops.buildRequest('deleteLead', { id: 'c 2' }).url, '/api/leads/c%202');
});
t('operations', 'routes match back to ops', () => { eq(Ops.matchRoute('PATCH', '/api/reminders/r9'), { op: 'rescheduleReminder', params: { rid: 'r9' } }); eq(Ops.matchRoute('GET', '/api/leads/abc?x=1').op, 'leadDetail'); eq(Ops.matchRoute('GET', '/nope'), null); });
t('when', 'decimal amounts are not times; dotted times still are', () => {
  eq(W.parseWhen('tomorrow 12.50k', T0).rest, '12.50k'); eq(d(W.parseWhen('tomorrow 12.50k', T0).at), [2026, 12, 9, 10, 0]);
  eq(W.parseWhen('send ₹12.50 quote', T0), null); eq(W.parseWhen('2.50 lakh deal', T0), null);
  eq(d(W.parseWhen('tomorrow at 4.30pm', T0).at), [2026, 12, 9, 16, 30]); eq(d(W.parseWhen('tomorrow 4.30', T0).at), [2026, 12, 9, 4, 30]);
});
t('services', 'deleting a lead removes its outbox messages; undo brings them back', () => {
  const h = harness(), r = h.svc.inbound('cust:+919811100001', { name: 'Ira', text: 'hi' });
  eq(h.store.outbox().length, 1); h.svc.deleteLead('o', { id: r.contact.id }); eq(h.store.outbox().length, 0);
  h.svc.undo('o'); eq(h.store.outbox().length, 1); eq(h.store.outbox()[0].contactId, r.contact.id);
});
t('undo', 'stage removed in Settings → undo falls back to a valid stage', () => {
  const h = harness(), c = h.add('A', null, { stage: 'quoted' });
  h.svc.moveStage('o', { id: c.id, stage: 'won', value: 1000 });
  h.svc.updateConfig('o', { config: { stages: C.DEFAULT_CONFIG.stages.filter(s => s.id !== 'quoted') } });
  const stack = h.svc.undoPeek('o');
  ok(stack, 'move is still undoable'); h.svc.undo('o', { undoId: stack.id });
  eq(h.store.getContact(c.id).stage, 'new');
});
t('adapters', 'remote: cookie session, no token, typed errors', async () => {
  const calls = [];
  const fake = async (url, opts) => { calls.push({ url, opts }); return url.includes('/leads/x') ? { ok: false, status: 403, headers: new Map(), json: async () => ({ error: { code: 'FORBIDDEN', message: 'nope' } }) } : { ok: true, status: 200, headers: new Map(), json: async () => ({ fine: true }) }; };
  const api = Remote.createRemoteAdapter({ baseUrl: 'https://api.example', fetchImpl: fake, pulseMs: 0 });
  eq(await api.call('kpis', { actorId: 'ignored' }), { fine: true });
  eq(calls[0].opts.credentials, 'include'); ok(!('Authorization' in calls[0].opts.headers)); ok(!calls[0].url.includes('ignored'));
  let err = null; try { await api.call('deleteLead', { id: 'x' }); } catch (e) { err = e; } eq(err && err.code, 'FORBIDDEN');
});
t('adapters', 'local: demo seed replays through the real bot', async () => {
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const api = Local.createLocalAdapter({ storage, key: 't' });
  await api.init();
  const { report } = await api.call('reset', { actorId: 'u_owner', demo: true });
  eq(report.failures, [], 'every scripted message succeeded'); ok(report.steps >= 25);
  const st = await api.call('stats', {}); ok(st.contacts >= 10, 'contacts seeded');
  await Promise.resolve(); await Promise.resolve();
  ok(mem.has('t'), 'persisted after microtask');
  let err = null; try { await api.call('reset', { actorId: 'u_rahul' }); } catch (e) { err = e; } eq(err && err.code, 'FORBIDDEN');
});

/* ui/state */
t('state', 'select re-renders only for its slice', () => { const s = St.createState({ a: 1, b: { c: 1 } }); let n = 0; s.select(x => x.a, () => n++); s.set({ b: { c: 2 } }); eq(n, 1); s.set({ a: 2 }); eq(n, 2); s.set({ a: 2 }); eq(n, 2); });
t('state', 'batch coalesces; setIn is immutable', () => {
  const s = St.createState({ f: { q: '', sort: 'p' }, x: 0 }); let n = 0; s.subscribe(() => n++);
  const before = s.get().f; s.batch(() => { s.setIn('f.q', 'k'); s.set({ x: 1 }); }); eq(n, 1); eq(before.q, ''); eq(s.get().f, { q: 'k', sort: 'p' }); ok(Object.isFrozen(s.get()));
});

async function run() {
  const out = [], zone = W.getZone();
  W.setZone(null);   // the fixtures are written in device time
  for (const x of tests) {
    try { await x.fn(); out.push({ group: x.group, name: x.name, ok: true }); }
    catch (e) { out.push({ group: x.group, name: x.name, ok: false, error: (e && e.message) || String(e) }); }
  }
  W.setZone(zone);
  return out;
}
export default { run, tests };
