/* core/services · every CRM workflow, permission-checked */

import E from './errors.js';
import W from './when.js';
import F from './format.js';
import S from './scoring.js';
import C from './config.js';

let seq = 0;
const uid = p => `${p}_${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function createServices({ store, clock, configRef, perms }) {
  const cfg = () => configRef.get();
  const fmt = F.createFormat(cfg);
  // Undo history lives in the store: it commits and rolls back with the change it reverses, and survives between server requests.
  const undoStack = id => (store.meta('undo') || {})[id] || [];
  const setUndoStack = (id, entries) => store.setMeta('undo', { ...store.meta('undo'), [id]: entries });
  const clearUndo = () => { if (store.meta('undo')) store.setMeta('undo', {}); };
  const team = () => store.meta('team') || [];

  function actorOf(actorId) {
    if (actorId && typeof actorId === 'object') return actorId;
    if (typeof actorId === 'string' && actorId.startsWith('cust:')) return { id: actorId, role: 'customer', name: 'Customer', phone: actorId.slice(5) };
    const a = team().find(t => t.id === actorId);
    if (!a) throw E.unauthenticated();
    return a;
  }
  const stage = id => cfg().stages.find(s => s.id === id);
  const firstOpen = () => cfg().stages.find(s => s.type === 'open');
  function mustContact(id) { const c = store.getContact(id); if (!c) throw E.notFound('Lead'); return c; }
  function mustReminder(id) { const r = store.reminder(id); if (!r) throw E.notFound('Follow-up'); return r; }
  function event(actor, contact, type, text, data) {
    return store.addEvent({ id: uid('e'), at: clock.now(), contactId: contact ? contact.id : null, contactName: contact ? contact.name : null, actorId: actor.id, actorName: actor.name, type, text, data: data || null });
  }
  function pushUndo(actor, label, ops) {
    const entry = { id: uid('u'), label, ops, at: clock.now() };
    setUndoStack(actor.id, [...undoStack(actor.id), entry].slice(-cfg().undoDepth));
    return entry.id;
  }
  const cleanName = s => String(s || '').trim().replace(/\s+/g, ' ');
  function checkValue(v) {
    if (v == null || v === '') return null;
    const n = typeof v === 'number' ? v : F.parseAmount(v);
    if (n == null || !Number.isFinite(n) || n < 0 || n > 1e12) throw E.validation('Deal value must be a positive amount.', { field: 'value' });
    return Math.round(n);
  }

  /* — inverse operations: the only things an undo entry ever stores — */
  function applyInverse(op) {
    switch (op.type) {
      case 'deleteContact': {
        if (!store.getContact(op.id)) throw E.conflict('That lead was already removed.');
        store.remindersFor(op.id).forEach(r => store.deleteReminder(r.id));
        store.eventsFor(op.id).forEach(e => store.removeEvent(e.id));
        store.removeOutboxFor(op.id);
        store.deleteContact(op.id); break;
      }
      case 'restoreContact': {
        if (store.getContact(op.contact.id)) throw E.conflict('That lead already exists.');
        if (op.contact.phone && store.contactByPhone(op.contact.phone)) throw E.conflict('Another lead now uses that number.');
        store.putContact(op.contact); op.reminders.forEach(r => store.putReminder(r)); op.events.forEach(e => store.addEvent(e)); (op.outbox || []).forEach(o => store.addOutbox(o)); break;
      }
      case 'updateContact': { const c = mustContact(op.id); store.putContact({ ...c, ...op.patch }); break; }
      case 'setStage': {
        const c = mustContact(op.id); const { type, id, ...fields } = op;
        // The stage may have been removed in Settings since: fall back to the first open stage.
        if (fields.stage && !cfg().stages.some(s => s.id === fields.stage)) { const first = cfg().stages.find(s => s.type === 'open') || cfg().stages[0]; fields.stage = first.id; }
        store.putContact({ ...c, ...fields }); break;
      }
      case 'reopenReminders': op.ids.forEach(id => { const r = store.reminder(id); if (r) store.putReminder({ ...r, status: 'open', doneAt: null, closedBy: null }); }); break;
      case 'removeEvent': store.removeEvent(op.id); break;
      case 'deleteReminder': store.deleteReminder(op.id); break;
      case 'rescheduleReminder': { const r = mustReminder(op.id); store.putReminder({ ...r, at: op.at, notifiedAt: op.notifiedAt }); break; }
      default: throw new Error('Unknown inverse op ' + op.type);
    }
  }

  /* ── commands ── */
  function addLead(actorId, { name, phone, value, stage: stageId, note, source } = {}) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'lead.create');
    name = cleanName(name);
    if (!name) throw E.validation('Give the lead a name.', { field: 'name' });
    if (name.length > 80) throw E.validation('Names must be 80 characters or fewer.', { field: 'name' });
    const p = phone ? fmt.normPhone(phone) : null;
    if (phone && !p) throw E.validation(`"${phone}" doesn't look like a phone number.`, { field: 'phone' });
    const dup = p && store.contactByPhone(p);
    if (dup) throw E.conflict(`${dup.name} already uses ${F.fmtPhone(p)}.`, { id: dup.id, field: 'phone' });
    const st = stageId ? stage(stageId) : firstOpen();
    if (!st) throw E.validation('Unknown stage.', { field: 'stage' });
    const v = checkValue(value) || 0, now = clock.now();
    return store.transaction(() => {
      const c = store.putContact({ id: uid('c'), name, phone: p, value: v, stage: st.id, ownerId: actor.id, source: source || 'Manual', createdAt: now, updatedAt: now, lastTouchAt: now, stageAt: now, lostReason: null, wonAt: st.type === 'won' ? now : null, closedAt: st.type === 'open' ? null : now });
      event(actor, c, 'created', `Added ${name}`);
      if (note && String(note).trim()) event(actor, c, 'note', String(note).trim().slice(0, 1000));
      return { contact: c, undoId: pushUndo(actor, `add ${name}`, [{ type: 'deleteContact', id: c.id }]) };
    });
  }

  function inbound(actorId, { phone, name, text } = {}) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'message.inbound');
    const p = fmt.normPhone(phone || actor.phone);
    if (!p) throw E.validation('A valid WhatsApp number is required.', { field: 'phone' });
    text = String(text || '').trim();
    if (!text) throw E.validation('Message is empty.');
    const now = clock.now();
    return store.transaction(() => {
      let c = store.contactByPhone(p), created = false;
      const who = { ...actor, name: cleanName(name) || (c && c.name) || F.fmtPhone(p) };
      if (!c) {
        const owner = team().find(t => t.role === 'owner') || team()[0];
        c = store.putContact({ id: uid('c'), name: who.name, phone: p, value: 0, stage: firstOpen().id, ownerId: owner ? owner.id : null, source: 'WhatsApp', createdAt: now, updatedAt: now, lastTouchAt: now, lastInboundAt: now, stageAt: now, lostReason: null, wonAt: null, closedAt: null });
        created = true;
        event(who, c, 'created', 'New lead from WhatsApp');
      } else {
        c = store.putContact({ ...c, updatedAt: now, lastTouchAt: now, lastInboundAt: now });
      }
      event(who, c, 'inbound', text.slice(0, 1000));
      let autoReply = null;
      if (created && cfg().autoReply.trim()) {
        autoReply = cfg().autoReply.replace(/\{name\}/g, c.name.split(' ')[0]).replace(/\{workspace\}/g, cfg().workspaceName).replace(/([^.])\.\.(?!\.)/g, '$1.');
        store.addOutbox({ id: uid('o'), at: now, kind: 'auto-reply', to: F.fmtPhone(p), toName: c.name, contactId: c.id, text: autoReply });
      }
      return { contact: c, created, autoReply };
    });
  }

  /**
   * A lead from the public enquiry form. A known number adds to the existing lead instead of creating another,
   * and nothing the visitor typed overwrites what the team already has. No undo entry: nobody here typed it.
   */
  function enquiry({ reference, name, phone, source, summary, details } = {}) {
    const now = clock.now(), who = { id: 'cust:' + phone, role: 'customer', name: cleanName(name) };
    return store.transaction(() => {
      let c = store.contactByPhone(phone), created = false;
      if (!c) {
        const owner = team().find(t => t.role === 'owner') || team()[0];
        c = store.putContact({ id: uid('c'), name: who.name, phone, value: 0, stage: firstOpen().id, ownerId: owner ? owner.id : null, source, createdAt: now, updatedAt: now, lastTouchAt: now, stageAt: now, lastInboundAt: null, lostReason: null, wonAt: null, closedAt: null });
        created = true;
        event(who, c, 'created', `New ${source.toLowerCase()} enquiry ${reference}`);
      } else {
        c = store.putContact({ ...c, updatedAt: now, lastTouchAt: now });
      }
      event(who, c, 'note', summary.slice(0, 1000), details);
      return { contact: c, created };
    });
  }

  function updateLead(actorId, { id, name, phone, value, ownerId } = {}) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'lead.update');
    const c = mustContact(id), patch = {};
    if (name !== undefined) { patch.name = cleanName(name); if (!patch.name) throw E.validation('Name cannot be empty.', { field: 'name' }); }
    if (phone !== undefined) {
      patch.phone = phone ? fmt.normPhone(phone) : null;
      if (phone && !patch.phone) throw E.validation(`"${phone}" doesn't look like a phone number.`, { field: 'phone' });
      const dup = patch.phone && store.contactByPhone(patch.phone);
      if (dup && dup.id !== id) throw E.conflict(`${dup.name} already uses that number.`, { id: dup.id, field: 'phone' });
    }
    if (value !== undefined) patch.value = checkValue(value) || 0;
    if (ownerId !== undefined) { if (!team().some(t => t.id === ownerId)) throw E.validation('Unknown team member.', { field: 'ownerId' }); patch.ownerId = ownerId; }
    const changed = Object.keys(patch).filter(k => patch[k] !== c[k]);
    if (!changed.length) return { contact: c, undoId: null };
    const prev = Object.fromEntries([...changed, 'updatedAt'].map(k => [k, c[k] ?? null]));
    return store.transaction(() => {
      const next = store.putContact({ ...c, ...patch, updatedAt: clock.now() });
      const desc = changed.map(k => k === 'value' ? `value ${fmt.money(next.value)}` : k === 'ownerId' ? `owner ${(team().find(t => t.id === next.ownerId) || {}).name}` : `${k} updated`).join(', ');
      const e = event(actor, next, 'updated', desc[0].toUpperCase() + desc.slice(1));
      return { contact: next, undoId: pushUndo(actor, `edit ${c.name}`, [{ type: 'removeEvent', id: e.id }, { type: 'updateContact', id, patch: prev }]) };
    });
  }

  function moveStage(actorId, { id, stage: stageId, lostReason, value } = {}) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'lead.move');
    const c = mustContact(id), st = stage(stageId);
    if (!st) throw E.validation(`Unknown stage "${stageId}".`, { field: 'stage' });
    const v = checkValue(value);
    if (c.stage === st.id && v == null) throw E.validation(`${c.name} is already in ${st.label}.`);
    const reason = st.type === 'lost' ? (String(lostReason || '').trim() || 'Other') : null;
    const now = clock.now(), from = stage(c.stage) || { label: c.stage };
    const prev = { stage: c.stage, lostReason: c.lostReason ?? null, wonAt: c.wonAt ?? null, closedAt: c.closedAt ?? null, value: c.value, stageAt: c.stageAt ?? null, updatedAt: c.updatedAt, lastTouchAt: c.lastTouchAt };
    return store.transaction(() => {
      const next = store.putContact({ ...c, stage: st.id, stageAt: now, updatedAt: now, lastTouchAt: now, lostReason: reason, wonAt: st.type === 'won' ? now : null, closedAt: st.type === 'open' ? null : now, value: v != null ? v : c.value });
      const text = c.stage === st.id ? `Value set to ${fmt.money(next.value)}` : `${from.label} → ${st.label}${reason ? ` · ${reason}` : ''}${st.type === 'won' && next.value ? ` · ${fmt.money(next.value)}` : ''}`;
      const e = event(actor, next, st.type === 'open' ? 'stage' : st.type, text, { from: c.stage, to: st.id, reason });
      const closed = [];
      if (st.type !== 'open') store.remindersFor(id).filter(r => r.status === 'open').forEach(r => { store.putReminder({ ...r, status: 'done', doneAt: now, closedBy: 'stage' }); closed.push(r.id); });
      const ops = [{ type: 'removeEvent', id: e.id }, { type: 'setStage', id, ...prev }];
      if (closed.length) ops.push({ type: 'reopenReminders', ids: closed });
      return { contact: next, closedReminders: closed.length, undoId: pushUndo(actor, `move ${c.name} to ${st.label}`, ops) };
    });
  }

  function addNote(actorId, { id, text } = {}) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'note.create');
    const c = mustContact(id); text = String(text || '').trim();
    if (!text) throw E.validation('Write something for the note.', { field: 'text' });
    return store.transaction(() => {
      const now = clock.now();
      store.putContact({ ...c, lastTouchAt: now, updatedAt: now });
      const e = event(actor, c, 'note', text.slice(0, 1000));
      return { event: e, undoId: pushUndo(actor, `note on ${c.name}`, [{ type: 'removeEvent', id: e.id }, { type: 'updateContact', id, patch: { lastTouchAt: c.lastTouchAt, updatedAt: c.updatedAt } }]) };
    });
  }

  function scheduleReminder(actorId, { id, at, text } = {}) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'reminder.manage');
    const c = mustContact(id), now = clock.now();
    if (!Number.isFinite(at)) throw E.validation('Pick a time for the follow-up.', { field: 'at' });
    if (at < now - 5 * W.MIN) throw E.validation('That time has already passed.', { field: 'at' });
    const st = stage(c.stage);
    if (st && st.type !== 'open') throw E.validation(`${c.name} is ${st.label.toLowerCase()} — reopen the lead first.`);
    return store.transaction(() => {
      const r = store.putReminder({ id: uid('r'), contactId: id, at, text: String(text || '').trim().slice(0, 200) || `Follow up with ${c.name}`, status: 'open', ownerId: actor.id, createdAt: now, notifiedAt: null, doneAt: null, closedBy: null });
      const e = event(actor, c, 'reminder', `Follow-up ${W.formatWhen(at, now)}: ${r.text}`);
      return { reminder: r, contact: c, undoId: pushUndo(actor, `follow-up for ${c.name}`, [{ type: 'deleteReminder', id: r.id }, { type: 'removeEvent', id: e.id }]) };
    });
  }

  function moveReminder(actorId, rid, at, label) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'reminder.manage');
    const r = mustReminder(rid), now = clock.now();
    if (r.status !== 'open') throw E.validation('That follow-up is already done.');
    if (!Number.isFinite(at)) throw E.validation('Pick a new time.', { field: 'at' });
    if (at < now - 5 * W.MIN) throw E.validation('That time has already passed.', { field: 'at' });
    const c = mustContact(r.contactId);
    return store.transaction(() => {
      const next = store.putReminder({ ...r, at, notifiedAt: null });
      const e = event(actor, c, 'reminder.moved', `${label} to ${W.formatWhen(at, now)}: ${r.text}`);
      return { reminder: next, contact: c, undoId: pushUndo(actor, `${label.toLowerCase()} for ${c.name}`, [{ type: 'rescheduleReminder', id: rid, at: r.at, notifiedAt: r.notifiedAt }, { type: 'removeEvent', id: e.id }]) };
    });
  }
  const rescheduleReminder = (actorId, { rid, at } = {}) => moveReminder(actorId, rid, at, 'Rescheduled');
  function snoozeReminder(actorId, { rid, minutes } = {}) {
    const r = mustReminder(rid), m = minutes || cfg().reminders.snoozeMinutes;
    return moveReminder(actorId, rid, Math.max(clock.now(), r.at) + m * W.MIN, 'Snoozed');
  }
  function completeReminder(actorId, { rid } = {}) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'reminder.manage');
    const r = mustReminder(rid);
    if (r.status !== 'open') throw E.validation('That follow-up is already done.');
    const c = mustContact(r.contactId), now = clock.now();
    return store.transaction(() => {
      store.putReminder({ ...r, status: 'done', doneAt: now, closedBy: actor.id });
      store.putContact({ ...c, lastTouchAt: now, updatedAt: now });
      const e = event(actor, c, 'reminder.done', `Done: ${r.text}`);
      return { reminder: r, contact: c, undoId: pushUndo(actor, `done for ${c.name}`, [{ type: 'reopenReminders', ids: [rid] }, { type: 'removeEvent', id: e.id }, { type: 'updateContact', id: c.id, patch: { lastTouchAt: c.lastTouchAt, updatedAt: c.updatedAt } }]) };
    });
  }

  function deleteLead(actorId, { id } = {}) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'lead.delete');
    const c = mustContact(id), rems = store.remindersFor(id), evs = store.eventsFor(id), obs = store.outboxFor(id);
    return store.transaction(() => {
      rems.forEach(r => store.deleteReminder(r.id));
      evs.forEach(e => store.removeEvent(e.id));
      store.removeOutboxFor(id);   // its messages would otherwise link to a lead that no longer exists
      store.deleteContact(id);
      const e = store.addEvent({ id: uid('e'), at: clock.now(), contactId: null, contactName: c.name, actorId: actor.id, actorName: actor.name, type: 'deleted', text: `Deleted ${c.name}`, data: null });
      return { contact: c, undoId: pushUndo(actor, `delete ${c.name}`, [{ type: 'removeEvent', id: e.id }, { type: 'restoreContact', contact: c, reminders: rems, events: evs, outbox: obs }]) };
    });
  }

  function undo(actorId, { undoId } = {}) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'undo');
    const stack = undoStack(actor.id);
    const top = stack[stack.length - 1];
    if (!top) throw E.validation('Nothing to undo.');
    if (undoId && top.id !== undoId) throw E.conflict('Only your most recent action can be undone.');
    store.transaction(() => { top.ops.forEach(applyInverse); setUndoStack(actor.id, stack.slice(0, -1)); });   // all-or-nothing
    return { label: top.label, ops: top.ops.map(o => o.type) };
  }
  const undoPeek = actorId => { const s = undoStack(actorOf(actorId).id), t = s[s.length - 1]; return t ? { id: t.id, label: t.label } : null; };

  function updateConfig(actorId, { config } = {}) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'config.update');
    const res = C.validateConfig(config, cfg());
    if (!res.ok) throw E.validation(res.errors[0], { errors: res.errors, issues: res.issues });
    const ids = new Set(res.value.stages.map(s => s.id));
    const orphans = store.contacts().filter(c => !ids.has(c.stage));
    if (orphans.length) {
      const missing = [...new Set(orphans.map(c => (stage(c.stage) || { label: c.stage }).label))];
      throw E.validation(`Move ${orphans.length} lead${orphans.length > 1 ? 's' : ''} out of ${missing.join(', ')} before removing ${missing.length > 1 ? 'those stages' : 'that stage'}.`, { errors: ['Stage still in use.'] });
    }
    store.setMeta('config', res.value);
    return { config: res.value };
  }

  /* ── data ── */
  function exportCsv(actorId) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'data.export');
    const now = clock.now();
    const head = ['Name', 'Phone', 'Stage', 'Value', 'Owner', 'Source', 'Priority', 'Created', 'Last touch', 'Next follow-up', 'Lost reason'];
    const rows = store.contacts().map(c => enrich(c, now)).sort((a, b) => a.createdAt - b.createdAt).map(c => [
      c.name, F.fmtPhone(c.phone), c.stageLabel, c.value, c.ownerName, c.source, c.tier === 'closed' ? '' : c.score,
      new Date(c.createdAt).toISOString(), new Date(c.lastTouchAt).toISOString(), c.next ? new Date(c.next.at).toISOString() : '', c.lostReason || '']);
    return { filename: `nudge-leads-${W.dayKey(now)}.csv`, csv: [head, ...rows].map(r => r.map(F.csvCell).join(',')).join('\r\n') };
  }
  const withoutUndo = snap => { const { undo: _, ...meta } = snap.meta; return { ...snap, meta }; };
  function backup(actorId) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'data.export');
    return { filename: `nudge-backup-${W.dayKey(clock.now())}.json`, backup: { app: 'nudge', schema: 1, exportedAt: new Date(clock.now()).toISOString(), data: withoutUndo(store.snapshot()) } };
  }
  function restore(actorId, { backup: b } = {}) {
    const actor = actorOf(actorId); perms.assertCan(actor, 'data.restore');
    if (!b || b.app !== 'nudge' || b.schema !== 1 || !b.data || !Array.isArray(b.data.contacts)) throw E.validation('This file is not a Nudge backup.');
    const d = b.data;
    if (!Array.isArray(d.reminders) || !Array.isArray(d.events)) throw E.validation('Backup is missing reminders or events.');
    if (d.meta && d.meta.config) { const v = C.validateConfig(d.meta.config); if (!v.ok) throw E.validation('Backup settings are invalid: ' + v.errors[0]); d.meta.config = v.value; }
    if (!d.meta || !Array.isArray(d.meta.team) || !d.meta.team.some(t => t.role === 'owner')) throw E.validation('Backup has no team owner.');
    const ids = new Set();
    for (const c of d.contacts) { if (!c || !c.id || !c.name || ids.has(c.id)) throw E.validation('Backup has a broken lead record.'); ids.add(c.id); }
    store.load(d);
    clearUndo();
    return { contacts: d.contacts.length };
  }

  /* ── queries (cached by store version + minute) ── */
  const minute = () => Math.floor(clock.now() / W.MIN);
  function enrich(c, now) {
    const open = store.remindersFor(c.id).filter(r => r.status === 'open');
    const sc = S.scoreLead(c, { now, config: cfg(), openReminders: open });
    const st = stage(c.stage) || { label: c.stage, type: 'open' }, next = open[0] || null;
    const owner = team().find(t => t.id === c.ownerId);
    return { ...c, stageLabel: st.label, stageType: st.type, ownerName: owner ? owner.name : '—', next, openCount: open.length,
      overdue: !!next && next.at <= now, dueToday: !!next && next.at > now && W.daysBetween(now, next.at) === 0,
      score: sc.score, tier: sc.tier, cold: sc.cold, quietDays: sc.quietDays, reasons: sc.reasons };
  }
  const matchesQuery = (c, q) => {
    if (!q) return true;
    q = q.toLowerCase().trim();
    const digits = q.replace(/\D/g, '');
    return c.name.toLowerCase().includes(q) || (digits.length >= 3 && (c.phone || '').includes(digits)) || (c.source || '').toLowerCase() === q;
  };
  const SORTS = {
    priority: (a, b) => b.score - a.score || b.value - a.value,
    value: (a, b) => b.value - a.value,
    recent: (a, b) => b.updatedAt - a.updatedAt,
    next: (a, b) => (a.next ? a.next.at : Infinity) - (b.next ? b.next.at : Infinity) || b.score - a.score,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  function leads(actorId, { q = '', owner = 'all', tier = 'all' } = {}) {
    const actor = actorOf(actorId), now = clock.now();
    return store.memo(`leads:${actor.id}:${q}:${owner}:${tier}`, minute(), () => store.contacts().map(c => enrich(c, now)).filter(c =>
      matchesQuery(c, q) && (owner === 'all' || c.ownerId === (owner === 'me' ? actor.id : owner))
      && (tier === 'all' || (tier === 'overdue' ? c.overdue : tier === 'cold' ? (c.tier === 'cold' || c.cold) && c.stageType === 'open' : c.tier === tier))));
  }
  function board(actorId, { q = '', owner = 'all', tier = 'all', sort = 'priority', limits = {} } = {}) {
    const list = leads(actorId, { q, owner, tier });
    return store.memo(`board:${actorId}:${q}:${owner}:${tier}:${sort}:${JSON.stringify(limits)}`, minute(), () => {
      const cmp = SORTS[sort] || SORTS.priority;
      const columns = cfg().stages.map(st => {
        const all = list.filter(c => c.stage === st.id).sort(st.type === 'open' ? cmp : (a, b) => (b.closedAt || 0) - (a.closedAt || 0));
        const limit = limits[st.id] || cfg().boardPageSize;
        return { stage: st, total: all.length, sum: all.reduce((s, c) => s + (c.value || 0), 0), items: all.slice(0, limit), hasMore: all.length > limit, remaining: Math.max(0, all.length - limit) };
      });
      return { columns, total: list.length };
    });
  }
  function kpis(actorId) {
    actorOf(actorId);
    const now = clock.now();
    return store.memo('kpis', minute(), () => {
      const all = store.contacts().map(c => enrich(c, now));
      const open = all.filter(c => c.stageType === 'open');
      const since = now - 30 * W.DAY;
      const won = all.filter(c => c.stageType === 'won' && (c.wonAt || 0) >= since), lost = all.filter(c => c.stageType === 'lost' && (c.closedAt || 0) >= since);
      const openRems = store.reminders().filter(r => r.status === 'open');
      return {
        openValue: open.reduce((s, c) => s + c.value, 0), openCount: open.length,
        dueToday: openRems.filter(r => r.at > now && W.daysBetween(now, r.at) === 0).length,
        overdue: openRems.filter(r => r.at <= now).length,
        wonValue: won.reduce((s, c) => s + c.value, 0), wonCount: won.length,
        winRate: won.length + lost.length ? won.length / (won.length + lost.length) : null, closedCount: won.length + lost.length,
        cold: open.filter(c => c.cold && !c.openCount).length,
      };
    });
  }
  function followUps(actorId, { mine = false } = {}) {
    const actor = actorOf(actorId), now = clock.now();
    return store.memo(`fu:${actor.id}:${mine}`, minute(), () => {
      const rows = store.reminders().filter(r => r.status === 'open' && (!mine || r.ownerId === actor.id)).sort((a, b) => a.at - b.at).map(r => {
        const c = store.getContact(r.contactId); const owner = team().find(t => t.id === r.ownerId);
        return { ...r, contactName: c ? c.name : '—', contactPhone: c ? c.phone : null, ownerName: owner ? owner.name : '—', value: c ? c.value : 0 };
      });
      const weekEnd = W.addDays(W.startOfDay(now), 8);
      const cold = store.contacts().map(c => enrich(c, now)).filter(c => c.stageType === 'open' && c.cold && !c.openCount && (!mine || c.ownerId === actor.id)).sort((a, b) => b.quietDays - a.quietDays);
      return {
        overdue: rows.filter(r => r.at <= now),
        today: rows.filter(r => r.at > now && W.daysBetween(now, r.at) === 0),
        upcoming: rows.filter(r => r.at > now && W.daysBetween(now, r.at) > 0 && r.at < weekEnd),
        later: rows.filter(r => r.at >= weekEnd).length,
        cold,
      };
    });
  }
  function outboxQuery(actorId, { kind = 'all', limit = 20 } = {}) {
    actorOf(actorId);
    // Older saves may hold messages for leads deleted before cleanup existed: never link to those.
    const all = store.outbox().filter(o => kind === 'all' || o.kind === kind).map(o => o.contactId && !store.getContact(o.contactId) ? { ...o, contactId: null } : o).sort((a, b) => b.at - a.at);
    return { items: all.slice(0, limit), total: all.length, hasMore: all.length > limit };
  }
  function insights(actorId) {
    actorOf(actorId);
    const now = clock.now();
    return store.memo('insights', minute(), () => {
      const all = store.contacts().map(c => enrich(c, now)), since = now - 30 * W.DAY;
      const funnel = cfg().stages.map(st => { const xs = all.filter(c => c.stage === st.id); return { id: st.id, label: st.label, type: st.type, count: xs.length, value: xs.reduce((s, c) => s + c.value, 0) }; });
      const won = all.filter(c => c.stageType === 'won'), lost = all.filter(c => c.stageType === 'lost');
      const won30 = won.filter(c => (c.wonAt || 0) >= since), lost30 = lost.filter(c => (c.closedAt || 0) >= since);
      const days = won.map(c => ((c.wonAt || now) - c.createdAt) / W.DAY);
      const reasons = {}; lost.forEach(c => { const r = c.lostReason || 'Other'; reasons[r] = (reasons[r] || 0) + 1; });
      const sources = {}; all.forEach(c => { sources[c.source || 'Manual'] = (sources[c.source || 'Manual'] || 0) + 1; });
      const people = team().filter(t => t.role !== 'customer').map(t => {
        const mineAll = all.filter(c => c.ownerId === t.id), open = mineAll.filter(c => c.stageType === 'open');
        return { id: t.id, name: t.name, role: t.role, open: open.length, pipeline: open.reduce((s, c) => s + c.value, 0), won: mineAll.filter(c => c.stageType === 'won').reduce((s, c) => s + c.value, 0), overdue: open.filter(c => c.overdue).length };
      });
      // How far each lead ever got: its stage now, or any stage it was moved to before.
      const order = cfg().stages.filter(s => s.type !== 'lost').map(s => s.id), deepest = new Map();
      const reach = (id, stageId) => deepest.set(id, Math.max(deepest.get(id) || 0, order.indexOf(stageId)));
      all.forEach(c => reach(c.id, c.stage));
      store.events().forEach(e => { if (e.contactId && e.data && e.data.to) reach(e.contactId, e.data.to); });
      const conversion = cfg().stages.filter(s => s.type !== 'lost').slice(1).map(st => {
        const count = all.filter(c => (deepest.get(c.id) || 0) >= order.indexOf(st.id)).length;
        return { label: st.label, count, rate: all.length ? count / all.length : null };
      });
      const weekly = Array.from({ length: 8 }, (_, i) => { const to = now - (7 - i) * 7 * W.DAY, from = to - 7 * W.DAY; return { from: from + W.DAY, count: all.filter(c => c.createdAt > from && c.createdAt <= to).length }; });
      const monthKey = t => W.dayKey(t).slice(0, 7);
      const months = [monthKey(now)];
      while (months.length < 6) { const [y, m] = months[0].split('-').map(Number); months.unshift(m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`); }
      const revenue = months.map(month => ({ month, value: won.filter(c => c.wonAt && monthKey(c.wonAt) === month).reduce((s, c) => s + c.value, 0) }));
      return {
        conversion, weekly, revenue,
        funnel,
        won30: { count: won30.length, value: won30.reduce((s, c) => s + c.value, 0) },
        lost30: { count: lost30.length, value: lost30.reduce((s, c) => s + c.value, 0) },
        winRate: won30.length + lost30.length ? won30.length / (won30.length + lost30.length) : null,
        avgDeal: won.length ? won.reduce((s, c) => s + c.value, 0) / won.length : 0,
        avgDaysToWin: days.length ? days.reduce((a, b) => a + b, 0) / days.length : null,
        lostReasons: Object.entries(reasons).sort((a, b) => b[1] - a[1]).map(([reason, count]) => ({ reason, count })),
        sources: Object.entries(sources).sort((a, b) => b[1] - a[1]).map(([source, count]) => ({ source, count })),
        people, total: all.length,
      };
    });
  }
  function activity(actorId, { offset = 0, limit, type = 'all', contactId } = {}) {
    actorOf(actorId);
    const lim = limit || cfg().activityPageSize;
    const sorted = store.memo(`act:${type}:${contactId || ''}`, 0, () => (contactId ? store.eventsFor(contactId) : store.events()).filter(e => type === 'all' || (TYPE_GROUPS[type] || [type]).includes(e.type)).slice().sort((a, b) => b.at - a.at));
    return { items: sorted.slice(offset, offset + lim), total: sorted.length, hasMore: offset + lim < sorted.length };
  }
  const TYPE_GROUPS = { notes: ['note'], stages: ['stage', 'won', 'lost', 'created', 'deleted'], followups: ['reminder', 'reminder.done', 'reminder.moved'], whatsapp: ['inbound'] };
  function leadDetail(actorId, { id } = {}) {
    const actor = actorOf(actorId), c = mustContact(id), now = clock.now();
    const e = enrich(c, now);
    return { contact: e, reminders: store.remindersFor(id).slice().sort((a, b) => (a.status === b.status ? 0 : a.status === 'open' ? -1 : 1) || a.at - b.at), events: store.eventsFor(id).slice().reverse(), can: perms.resolve(actor) };
  }
  /** Lightweight list for the bot's fuzzy name matching. */
  const directory = () => store.memo('dir', 0, () => store.contacts().map(c => ({ id: c.id, name: c.name, phone: c.phone, stage: c.stage })));

  return {
    // commands
    addLead, inbound, enquiry, updateLead, moveStage, addNote, scheduleReminder, rescheduleReminder, snoozeReminder, completeReminder, deleteLead, undo, updateConfig,
    exportCsv, backup, restore, clearUndo,
    // queries
    board, leads, kpis, followUps, outbox: outboxQuery, insights, activity, leadDetail, directory, undoPeek, enrich,
    permissions: actorId => perms.resolve(actorOf(actorId)),
    actor: actorOf, config: cfg, team, uid,
  };
}
export default { createServices };
