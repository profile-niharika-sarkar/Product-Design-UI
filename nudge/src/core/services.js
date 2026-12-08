// Domain service layer: every business operation lives here, once. The WhatsApp bot, the HTTP API and the in-browser
// demo all call these functions, so validation, permissions, audit events and undo behave the same everywhere.
//
// Undo is command-based: each mutation records a small list of inverse operations scoped to the records it touched
// (never a copy of the whole dataset), on a bounded per-user stack.
import { stageOf, stageLabel, isOpen, openStageIds, stageIds, mergeConfig, EDITABLE_KEYS } from './config.js';
import { invalid, notFound, conflict } from './errors.js';
import { assertCan, can } from './permissions.js';
import { PERMISSIONS } from './config.js';
import { formatWhen, localDayRange, atLocalHour } from './when.js';
import { money, normPhone } from './format.js';
import { scoreLead } from './scoring.js';

const DAY = 864e5;
const text = (v, max, what, required = true) => {
  const s = String(v ?? '').trim();
  if (required && !s) throw invalid(`${what} is required.`);
  if (s.length > max) throw invalid(`${what} must be at most ${max} characters.`);
  return s;
};
const ts = (v, what = 'Time') => {
  const n = typeof v === 'number' ? v : Date.parse(v);
  if (!Number.isFinite(n)) throw invalid(`${what} is not a valid date and time.`);
  return n;
};

export function createServices({ store, config, now = () => Date.now(), historyLimit = 25 }) {
  let cfg = config;
  const history = new Map(); // actor phone → [{ label, inverse, at }]
  const cache = new Map();

  // Results that depend on data and the clock are cached until either changes (per minute).
  const cached = (key, fn) => {
    const stamp = `${store.version()}:${Math.floor(now() / 6e4)}`;
    const hit = cache.get(key);
    if (hit && hit.stamp === stamp) return hit.value;
    const value = fn();
    cache.set(key, { stamp, value });
    if (cache.size > 200) cache.delete(cache.keys().next().value);
    return value;
  };

  const off = () => cfg.business.tzOffsetMin;
  const fmt = (t) => formatWhen(t, now(), off());
  const lead = (id) => {
    const c = store.contactById(Number(id));
    if (!c) throw notFound('That lead no longer exists.');
    return c;
  };
  const member = (phone, what = 'Owner') => {
    if (phone == null || phone === '') return null;
    if (!store.teamMember(String(phone))) throw invalid(`${what} must be someone on the team.`);
    return String(phone);
  };
  const event = (cid, kind, body, by) => store.addEvent(cid, kind, body, by ?? null, now());
  const remember = (actor, label, inverse) => {
    const st = history.get(actor.phone) || [];
    st.push({ label, inverse, at: now() });
    if (st.length > historyLimit) st.shift();
    history.set(actor.phone, st);
  };
  const done = (label, effects, extra = {}) => ({ label, effects, ...extra });

  // ---------- mutations ----------
  function addLead(actor, { name, phone, owner, note, source = 'team', via = 'web' } = {}) {
    assertCan(cfg, actor, 'lead.create');
    name = text(name, 80, 'Name').replace(/\s+/g, ' ');
    const p = phone ? normPhone(cfg, phone) : null;
    if (phone && String(phone).replace(/\D/g, '') && !p) throw invalid('That phone number does not look right.');
    const existing = p && store.contactByPhone(p);
    if (existing) throw conflict(`${existing.name} already has this number.`, { contact: existing });
    const o = owner === undefined ? (store.teamMember(actor.phone) ? actor.phone : null) : member(owner);
    if (o !== actor.phone && o != null) assertCan(cfg, actor, 'lead.assign');
    const n = note ? text(note, 2000, 'Note', false) : '';
    const firstStage = cfg.stages.find((s) => s.open).id;
    const c = store.addContact({ name, phone: p, owner: o, stage: firstStage, source }, now());
    event(c.id, 'created', `Added by ${actor.name}${via === 'web' ? ' on the web board' : ''}`, actor.phone);
    if (n) event(c.id, 'note', n, actor.phone);
    remember(actor, `Added ${name}`, [{ op: 'deleteContact', id: c.id }]);
    return done(`Added ${name}`, [{ type: 'leadCreated', contact: store.contactById(c.id), note: n }], { contact: store.contactById(c.id) });
  }

  // A stranger messaged the business number: capture them as a lead. System action, not undoable.
  function inbound(from, body, profileName) {
    let c = store.contactByPhone(from);
    const fresh = !c;
    if (!c) {
      const name = String(profileName || '').trim().slice(0, 80) || '+' + from;
      c = store.addContact({ name, phone: from, owner: null, stage: cfg.stages.find((s) => s.open).id, source: 'whatsapp' }, now());
      event(c.id, 'created', 'Messaged your WhatsApp number', null);
    }
    event(c.id, 'inbound', String(body).slice(0, 4000), null);
    store.touch(c.id, now());
    return { contact: store.contactById(c.id), fresh };
  }

  function updateLead(actor, id, patch = {}) {
    const c = lead(id);
    const next = {}, changes = [];
    if (patch.name !== undefined || patch.phone !== undefined) assertCan(cfg, actor, 'lead.update');
    if (patch.name !== undefined) {
      const n = text(patch.name, 80, 'Name').replace(/\s+/g, ' ');
      if (n !== c.name) { next.name = n; changes.push(`name to ${n}`); }
    }
    if (patch.phone !== undefined) {
      const p = patch.phone ? normPhone(cfg, patch.phone) : null;
      if (patch.phone && !p) throw invalid('That phone number does not look right.');
      const other = p && store.contactByPhone(p);
      if (other && other.id !== c.id) throw conflict(`${other.name} already has this number.`, { contact: other });
      if (p !== c.phone) { next.phone = p; changes.push(`number to ${p ? '+' + p : 'none'}`); }
    }
    if (patch.owner !== undefined) {
      assertCan(cfg, actor, 'lead.assign');
      const o = member(patch.owner);
      if (o !== c.owner) { next.owner = o; changes.push(`owner to ${o ? store.teamMember(o).name : 'unassigned'}`); }
    }
    if (!changes.length) return done('No changes', []);
    store.updateContact(c.id, next);
    event(c.id, 'note', `Changed ${changes.join(', ')}`, actor.phone);
    store.touch(c.id, now());
    const old = Object.fromEntries(Object.keys(next).map((k) => [k, c[k]]));
    const label = next.owner !== undefined && changes.length === 1 ? `Assigned ${c.name} to ${next.owner ? store.teamMember(next.owner).name : 'nobody'}` : `Updated ${next.name || c.name}`;
    remember(actor, label, [{ op: 'updateContact', id: c.id, patch: old }]);
    return done(label, [{ type: 'leadUpdated', contact: store.contactById(c.id), changes }]);
  }

  function moveStage(actor, id, { stage, value, reason } = {}) {
    assertCan(cfg, actor, 'lead.move');
    const c = lead(id);
    if (!stageOf(cfg, stage)) throw invalid(`Unknown stage. Use one of: ${stageIds(cfg).join(', ')}.`);
    let v = null;
    if (value != null && value !== '') {
      v = Number(value);
      if (!Number.isFinite(v) || v < 0 || v > 1e12) throw invalid('Deal value must be a positive number.');
    }
    const r = stage === 'lost' && reason ? text(reason, 200, 'Reason', false) : null;
    const closed = isOpen(cfg, stage) ? [] : store.doneReminders(c.id, now());
    store.setStage(c.id, stage, now(), v, r);
    event(c.id, 'stage', `Moved to ${stageLabel(cfg, stage)}${v ? ' · ' + money(cfg, v) : ''}${r ? ' — ' + r : ''}`, actor.phone);
    store.touch(c.id, now());
    const label = stage === 'won' ? `${c.name} marked won${v ? ' · ' + money(cfg, v) : ''}` : stage === 'lost' ? `${c.name} marked lost` : `Moved ${c.name} to ${stageLabel(cfg, stage)}`;
    remember(actor, label, [
      { op: 'setStage', id: c.id, stage: c.stage, value: c.value, lost_reason: c.lost_reason },
      { op: 'reopenReminders', ids: closed },
    ]);
    return done(label, [{ type: 'stageChanged', contact: store.contactById(c.id), from: c.stage, to: stage, value: v, reason: r, closed: closed.length }]);
  }

  function addNote(actor, id, body) {
    assertCan(cfg, actor, 'lead.note');
    const c = lead(id);
    const t = text(body, 2000, 'Note');
    const eid = event(c.id, 'note', t, actor.phone);
    store.touch(c.id, now());
    remember(actor, `Note on ${c.name}`, [{ op: 'removeEvent', id: eid }]);
    return done(`Note saved on ${c.name}`, [{ type: 'noteAdded', contact: c, text: t }]);
  }

  function scheduleReminder(actor, id, { due, text: what, owner } = {}) {
    assertCan(cfg, actor, 'reminder.manage');
    const c = lead(id);
    const d = ts(due, 'Reminder time');
    const t = text(what, 300, 'Task', false);
    const o = member(owner ?? actor.phone, 'Reminder recipient') || actor.phone;
    const rid = store.addReminder(c.id, o, d, t);
    event(c.id, 'reminder', `Follow-up set for ${fmt(d)}${t ? ': ' + t : ''}`, actor.phone);
    store.touch(c.id, now());
    remember(actor, `Reminder for ${c.name}`, [{ op: 'deleteReminder', id: rid }]);
    return done(`Reminder set for ${c.name}, ${fmt(d)}`, [{ type: 'reminderScheduled', contact: c, reminder: store.reminderById(rid) }]);
  }

  function rescheduleReminder(actor, rid, { due, text: what, owner } = {}) {
    assertCan(cfg, actor, 'reminder.manage');
    const r = store.reminderById(Number(rid));
    if (!r || r.done) throw notFound('That follow-up is no longer open.');
    const d = ts(due, 'Reminder time');
    const t = what === undefined ? null : text(what, 300, 'Task', false);
    const o = owner === undefined ? null : member(owner, 'Reminder recipient');
    store.rescheduleReminder(r.id, d, t, o, 0);
    event(r.contact_id, 'reminder', `Follow-up moved to ${fmt(d)}${t ? ': ' + t : ''}`, actor.phone);
    remember(actor, `Rescheduled ${r.cname}`, [{ op: 'rescheduleReminder', id: r.id, due: r.due, text: r.text, owner: r.owner, notified: r.notified }]);
    return done(`Moved ${r.cname}’s follow-up to ${fmt(d)}`, [{ type: 'reminderMoved', reminder: store.reminderById(r.id) }]);
  }

  function snoozeReminder(actor, rid, by = 'snooze') {
    const r = store.reminderById(Number(rid));
    if (!r || r.done) throw notFound('That follow-up is no longer open.');
    const due = by === 'tomorrow'
      ? atLocalHour(now(), off(), 1, cfg.reminders.tomorrowHour)
      : Math.max(now(), r.due) + cfg.reminders.snoozeMinutes * 6e4;
    return rescheduleReminder(actor, rid, { due });
  }

  function completeReminder(actor, rid) {
    assertCan(cfg, actor, 'reminder.manage');
    const r = store.reminderById(Number(rid));
    if (!r || r.done) throw notFound('That follow-up is no longer open.');
    store.completeReminder(r.id, now());
    const eid = event(r.contact_id, 'reminder', `Follow-up done${r.text ? ': ' + r.text : ''}`, actor.phone);
    store.touch(r.contact_id, now());
    remember(actor, `Completed follow-up for ${r.cname}`, [{ op: 'reopenReminders', ids: [r.id] }, { op: 'removeEvent', id: eid }]);
    return done(`Completed follow-up for ${r.cname}`, [{ type: 'remindersClosed', contact: lead(r.contact_id), n: 1 }]);
  }

  // Bot "done Priya [note]": close all her open follow-ups.
  function closeFollowUps(actor, id, note) {
    assertCan(cfg, actor, 'reminder.manage');
    const c = lead(id);
    const ids = store.doneReminders(c.id, now());
    const eid = event(c.id, 'note', text(note, 2000, 'Note', false) || 'Follow-up done', actor.phone);
    store.touch(c.id, now());
    remember(actor, `Closed follow-ups for ${c.name}`, [{ op: 'reopenReminders', ids }, { op: 'removeEvent', id: eid }]);
    return done(`Closed ${ids.length} follow-up(s) for ${c.name}`, ids.length ? [{ type: 'remindersClosed', contact: c, n: ids.length }] : [], { closed: ids.length });
  }

  function deleteLead(actor, id) {
    assertCan(cfg, actor, 'lead.delete');
    const c = lead(id);
    const data = store.exportContact(c.id);
    store.deleteContact(c.id);
    remember(actor, `Deleted ${c.name}`, [{ op: 'restoreContact', data }]);
    return done(`Deleted ${c.name}`, [{ type: 'leadDeleted', contact: c }]);
  }

  const INVERSE = {
    deleteContact: (o) => store.contactById(o.id) && store.deleteContact(o.id),
    restoreContact: (o) => !store.contactById(o.data.contact.id) && store.restoreContact(o.data),
    updateContact: (o) => store.contactById(o.id) && store.updateContact(o.id, o.patch),
    setStage: (o) => store.contactById(o.id) && store.setStage(o.id, o.stage, now(), o.value, o.lost_reason),
    reopenReminders: (o) => o.ids.length && store.reopenReminders(o.ids),
    removeEvent: (o) => store.removeEvent(o.id),
    deleteReminder: (o) => store.deleteReminder(o.id),
    rescheduleReminder: (o) => store.reminderById(o.id) && store.rescheduleReminder(o.id, o.due, o.text, o.owner, o.notified),
  };

  function undo(actor) {
    assertCan(cfg, actor, 'undo');
    const st = history.get(actor.phone) || [];
    const h = st.pop();
    if (!h) throw notFound('Nothing to undo.');
    store.transaction(() => { for (const op of h.inverse) INVERSE[op.op](op); });
    const cid = h.inverse.find((o) => o.id && o.op !== 'removeEvent' && o.op !== 'deleteReminder' && o.op !== 'rescheduleReminder')?.id ?? h.inverse.find((o) => o.data)?.data.contact.id;
    if (cid && store.contactById(cid)) event(cid, 'note', `Undone: ${h.label}`, actor.phone);
    return done(`Undone: ${h.label}`, [{ type: 'undone', label: h.label }]);
  }
  const undoLabel = (actor) => (history.get(actor?.phone) || []).at(-1)?.label || null;

  // ---------- queries ----------
  function dayEnd() { return localDayRange(now(), off())[1]; }
  function enrich(row) {
    const cold = cfg.digest.coldStages.includes(row.stage) && row.next_id == null && row.last_touch < now() - cfg.digest.staleDays * DAY;
    return { ...row, cold, score: scoreLead(cfg, row, now()) };
  }

  // Board: filtered by indexed store queries; priority (time-dependent) is computed on the matching rows only.
  function board(actor, { q = '', owner = 'all', filter = 'all', sort = 'priority', limit = 30 } = {}) {
    assertCan(cfg, actor, 'read');
    return cached(`board:${JSON.stringify([q, owner, filter, sort, limit])}`, () => {
      let rows = store.searchContacts({
        q: String(q).trim().slice(0, 80), owner,
        overdueBefore: filter === 'overdue' ? now() : null,
        staleBefore: filter === 'cold' ? now() - cfg.digest.staleDays * DAY : null,
        coldStages: cfg.digest.coldStages,
      }).map(enrich);
      if (filter === 'hot') rows = rows.filter((r) => r.score?.label === 'Hot');
      const sorts = {
        priority: (a, b) => (b.score?.n ?? -1) - (a.score?.n ?? -1) || b.last_touch - a.last_touch,
        due: (a, b) => (a.next_due ?? 9e15) - (b.next_due ?? 9e15),
        recent: (a, b) => b.last_touch - a.last_touch,
        value: (a, b) => b.value - a.value,
        name: (a, b) => a.name.localeCompare(b.name),
      };
      rows.sort(sorts[sort] || sorts.priority);
      const columns = cfg.stages.map((s) => {
        const all = rows.filter((r) => r.stage === s.id);
        return { stage: s.id, label: s.label, total: all.length, leads: all.slice(0, limit) };
      });
      return { columns, filtered: !!(q || owner !== 'all' || filter !== 'all') };
    });
  }

  function leadDetail(actor, id) {
    assertCan(cfg, actor, 'read');
    const c = lead(id);
    const [row] = store.searchContacts({ id: c.id, coldStages: cfg.digest.coldStages });
    return { ...enrich(row), events: store.events(c.id, 100), reminders: store.openReminders(c.id) };
  }

  function kpis(actor) {
    assertCan(cfg, actor, 'read');
    return cached('kpis', () => {
      const rc = store.reminderCounts({ now: now(), dayEnd: dayEnd() });
      const st = store.stats({ openStages: openStageIds(cfg) });
      const won = st.byStage.find((s) => s.stage === 'won') || { n: 0, value: 0 };
      return {
        openLeads: st.byStage.filter((s) => isOpen(cfg, s.stage)).reduce((a, s) => a + s.n, 0),
        overdue: rc.overdue, dueToday: rc.today, upcoming: rc.upcoming, openFollowUps: rc.overdue + rc.today + rc.upcoming,
        won: won.n, wonValue: won.value,
        cold: store.coldCount(now() - cfg.digest.staleDays * DAY, cfg.digest.coldStages),
        sent: Object.values(store.outboxCounts()).reduce((a, n) => a + n, 0),
      };
    });
  }

  function followUps(actor, { group = 'overdue', owner = 'all', limit = 100 } = {}) {
    assertCan(cfg, actor, 'read');
    const o = owner === 'all' ? null : owner;
    return {
      items: store.reminderList({ group, owner: o, now: now(), dayEnd: dayEnd(), limit }),
      counts: store.reminderCounts({ now: now(), dayEnd: dayEnd(), owner: o }),
    };
  }

  function outbox(actor, { kind = 'all', limit = 80 } = {}) {
    assertCan(cfg, actor, 'read');
    return { items: store.outbox({ kind: kind === 'all' ? null : kind, limit }), counts: store.outboxCounts() };
  }

  function insights(actor) {
    assertCan(cfg, actor, 'read');
    return cached('insights', () => {
      const st = store.stats({ openStages: openStageIds(cfg) });
      const get = (id) => st.byStage.find((s) => s.stage === id) || { n: 0, value: 0 };
      const won = get('won'), lost = get('lost'), closed = won.n + lost.n;
      const rc = (o) => store.reminderCounts({ now: now(), dayEnd: dayEnd(), owner: o });
      return {
        winRate: closed ? Math.round((won.n / closed) * 100) : null, won: won.n, lost: lost.n, wonValue: won.value,
        avgWon: won.n ? Math.round(won.value / won.n) : 0,
        byStage: cfg.stages.map((s) => ({ stage: s.id, label: s.label, n: get(s.id).n })),
        bySource: st.bySource,
        lostReasons: st.lostReasons,
        team: store.team().map((t) => {
          const o = st.byOwner.find((x) => x.owner === t.phone) || { open: 0, won: 0, value: 0 };
          const r = rc(t.phone);
          return { phone: t.phone, name: t.name, role: t.role, open: o.open, won: o.won, value: o.value, followUps: r.overdue + r.today + r.upcoming, overdue: r.overdue };
        }),
      };
    });
  }

  function activity(actor, { by = 'all', before = null, limit = 50 } = {}) {
    assertCan(cfg, actor, 'read');
    const items = store.activity({ by: by === 'all' ? null : by, before, limit: limit + 1 });
    return { items: items.slice(0, limit), more: items.length > limit };
  }

  // ---------- data & settings ----------
  function exportCsv(actor) {
    assertCan(cfg, actor, 'data.export');
    const head = ['Name', 'Phone', 'Stage', 'Deal value', 'Owner', 'Source', 'Priority', 'Next follow-up', 'Last activity', 'Created', 'Lost reason'];
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const iso = (t) => (t ? new Date(t).toISOString() : '');
    const rows = store.searchContacts({ coldStages: cfg.digest.coldStages }).map(enrich).map((c) => [
      c.name, c.phone ? '+' + c.phone : '', stageLabel(cfg, c.stage), c.value || '', store.teamMember(c.owner)?.name || '',
      c.source, c.score?.n ?? '', iso(c.next_due), iso(c.last_touch), iso(c.created), c.lost_reason || '']);
    return [head, ...rows].map((r) => r.map(q).join(',')).join('\n');
  }

  function backup(actor) {
    assertCan(cfg, actor, 'data.backup');
    return { format: 'nudge-backup', version: 2, exportedAt: new Date(now()).toISOString(), config: cfg, data: store.exportAll() };
  }

  function restore(actor, b) {
    assertCan(cfg, actor, 'data.restore');
    if (b?.format !== 'nudge-backup' || !b.data?.contacts) throw invalid('That file is not a Nudge backup.');
    store.importAll(b.data);
    history.clear();
    return done(`Restored ${b.data.contacts.length} leads`, []);
  }

  function updateConfig(actor, patch) {
    assertCan(cfg, actor, 'config.update');
    const allowed = {};
    for (const k of EDITABLE_KEYS) {
      const [a, b] = k.split('.');
      if (b ? patch?.[a]?.[b] !== undefined : patch?.[a] !== undefined) {
        if (b) (allowed[a] ||= {})[b] = patch[a][b]; else allowed[a] = patch[a];
      }
    }
    const next = mergeConfig(cfg, allowed);
    // Stages that still have leads cannot disappear.
    const counts = store.stats({ openStages: [] }).byStage;
    for (const s of counts) if (s.n && !next.stages.some((x) => x.id === s.stage)) throw invalid(`Stage "${stageLabel(cfg, s.stage)}" still has ${s.n} lead(s). Move them first.`);
    cfg = next;
    store.setMeta('config', JSON.stringify(allowedOverrides(next)));
    cache.clear();
    return done('Settings saved', []);
  }
  // What the UI needs to render: the config, the team and what *this* person may do (used only to hide controls —
  // every operation is still checked server-side).
  function settings(actor) {
    assertCan(cfg, actor, 'read');
    return {
      config: cfg, team: store.team(), me: actor, undoLabel: undoLabel(actor),
      permissions: PERMISSIONS.filter((p) => can(cfg, actor, p)),
    };
  }
  // Persist only the owner-editable parts; deployment settings (time zone, roles) stay with env/config files.
  const allowedOverrides = (c) => ({ business: { name: c.business.name }, stages: c.stages, lostReasons: c.lostReasons, reminders: c.reminders, digest: c.digest, scoring: c.scoring, autoReply: c.autoReply });

  return {
    config: () => cfg, now,
    actor: (phone) => { const t = store.teamMember(phone); return t ? { phone: t.phone, name: t.name, role: t.role } : null; },
    addLead, inbound, updateLead, moveStage, addNote, scheduleReminder, rescheduleReminder, snoozeReminder, completeReminder, closeFollowUps, deleteLead,
    undo, undoLabel,
    board, leadDetail, kpis, followUps, outbox, insights, activity,
    exportCsv, backup, restore, updateConfig, settings,
  };
}
