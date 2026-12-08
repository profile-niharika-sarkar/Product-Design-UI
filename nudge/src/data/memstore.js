// In-memory store with the same interface as sqlite.js. Used by the browser demo and by tests.
// Keeps index maps (by id, by phone, reminders/events by lead) so lookups do not scan every record.
// State is plain JSON: openMemStore(store.toJSON()) restores it.

export function openMemStore(saved) {
  const d = saved?.format === 'nudge-mem' ? structuredClone(saved) : {
    format: 'nudge-mem', v: 2, seq: { contacts: 0, events: 0, reminders: 0, outbox: 0 },
    team: [], contacts: [], events: [], reminders: [], outbox: [], meta: {},
  };
  let version = 0;
  const bump = () => { version++; };
  let byId, byPhone, remBy, evBy, remById, evById;
  function reindex() {
    byId = new Map(d.contacts.map((c) => [c.id, c]));
    byPhone = new Map(d.contacts.filter((c) => c.phone).map((c) => [c.phone, c]));
    remById = new Map(d.reminders.map((r) => [r.id, r]));
    evById = new Map(d.events.map((e) => [e.id, e]));
    remBy = new Map(); evBy = new Map();
    for (const r of d.reminders) (remBy.get(r.contact_id) || remBy.set(r.contact_id, []).get(r.contact_id)).push(r);
    for (const e of d.events) (evBy.get(e.contact_id) || evBy.set(e.contact_id, []).get(e.contact_id)).push(e);
  }
  reindex();

  const next = (t) => ++d.seq[t];
  const copy = (o) => (o ? { ...o } : undefined);
  const byDue = (a, b) => a.due - b.due || a.id - b.id;
  const open = (cid) => (remBy.get(cid) || []).filter((r) => !r.done);
  const nextRem = (cid) => open(cid).sort(byDue)[0];
  const withContact = (r) => { const c = byId.get(r.contact_id); return { ...r, cname: c?.name, cphone: c?.phone ?? null }; };
  const openRems = () => d.reminders.filter((r) => !r.done);
  const ownerOk = (owner) => (r) => !owner || r.owner === owner;

  const s = {
    toJSON: () => d,
    version: () => version,
    transaction: (fn) => fn(),

    // ---------- team ----------
    addTeam(phone, name, now, role = 'member') {
      const t = d.team.find((x) => x.phone === phone);
      if (t) { t.name = name; if (role) t.role = role; } else d.team.push({ phone, name, role, created: now, pass_hash: null });
      bump();
    },
    team: () => [...d.team].sort((a, b) => a.created - b.created).map(({ pass_hash, ...t }) => t),
    teamMember: (phone) => { const t = d.team.find((x) => x.phone === phone); if (!t) return undefined; const { pass_hash, ...rest } = t; return rest; },
    setRole(phone, role) { const t = d.team.find((x) => x.phone === phone); if (t) { t.role = role; bump(); } },
    setPassword(phone, hash) { const t = d.team.find((x) => x.phone === phone); if (t) t.pass_hash = hash; },
    passwordHash: (phone) => d.team.find((x) => x.phone === phone)?.pass_hash || null,
    removeTeam(phone) { d.team = d.team.filter((t) => t.phone !== phone); bump(); },

    // ---------- contacts ----------
    contactById: (id) => copy(byId.get(id)),
    contactByPhone: (p) => copy(byPhone.get(p)),
    allContacts: () => [...d.contacts].sort((a, b) => b.last_touch - a.last_touch || a.id - b.id).map(copy),
    addContact({ name, phone = null, owner = null, stage = 'new', source = 'team' }, now) {
      if (phone && byPhone.has(phone)) throw new Error('UNIQUE constraint failed: contacts.phone');
      const c = { id: next('contacts'), name, phone, stage, value: 0, owner, source, lost_reason: null, created: now, updated: now, last_touch: now };
      d.contacts.push(c); byId.set(c.id, c); if (phone) byPhone.set(phone, c);
      bump();
      return copy(c);
    },
    updateContact(id, patch) {
      const c = byId.get(id); if (!c) return;
      if ('phone' in patch && patch.phone !== c.phone) {
        if (patch.phone && byPhone.has(patch.phone)) throw new Error('UNIQUE constraint failed: contacts.phone');
        if (c.phone) byPhone.delete(c.phone);
        if (patch.phone) byPhone.set(patch.phone, c);
      }
      for (const k of ['name', 'phone', 'owner']) if (k in patch) c[k] = patch[k];
      bump();
    },
    touch(id, now) { const c = byId.get(id); if (c) { c.updated = now; c.last_touch = now; bump(); } },
    setStage(id, stage, now, value, lostReason) {
      const c = byId.get(id); if (!c) return;
      c.stage = stage; c.updated = now;
      if (value != null) c.value = value;
      c.lost_reason = stage === 'lost' ? lostReason ?? null : null;
      bump();
    },
    deleteContact(id) {
      const c = byId.get(id); if (!c) return;
      d.contacts = d.contacts.filter((x) => x.id !== id);
      d.events = d.events.filter((e) => e.contact_id !== id);
      d.reminders = d.reminders.filter((r) => r.contact_id !== id);
      reindex(); bump();
    },
    exportContact: (id) => ({ contact: copy(byId.get(id)), events: (evBy.get(id) || []).map(copy), reminders: (remBy.get(id) || []).map(copy) }),
    restoreContact({ contact, events, reminders }) {
      d.contacts.push({ ...contact }); d.events.push(...events.map(copy)); d.reminders.push(...reminders.map(copy));
      reindex(); bump();
    },
    searchContacts({ id, q, owner, overdueBefore, staleBefore, coldStages = [] } = {}) {
      const qs = (q || '').toLowerCase(), qd = qs.replace(/\D/g, '');
      const rows = [];
      for (const c of id != null ? [byId.get(id)].filter(Boolean) : d.contacts) {
        if (qs && !(c.name.toLowerCase().includes(qs) || (qd.length >= 3 && (c.phone || '').includes(qd)))) continue;
        if (owner && owner !== 'all' && (owner === 'none' ? c.owner : c.owner !== owner)) continue;
        const r = nextRem(c.id);
        if (overdueBefore != null && !(r && r.due < overdueBefore)) continue;
        if (staleBefore != null && !(coldStages.includes(c.stage) && c.last_touch < staleBefore && !r)) continue;
        rows.push({ ...c, next_id: r?.id ?? null, next_due: r?.due ?? null, next_text: r?.text ?? null, next_owner: r?.owner ?? null, next_notified: r?.notified ?? null });
      }
      return rows.sort((a, b) => b.last_touch - a.last_touch || a.id - b.id);
    },
    staleLeads: (before, stages = ['talking', 'quoted'], limit = 10) => d.contacts
      .filter((c) => stages.includes(c.stage) && c.last_touch < before && !open(c.id).length)
      .sort((a, b) => a.last_touch - b.last_touch).slice(0, limit).map(copy),
    coldCount: (before, stages) => d.contacts.filter((c) => stages.includes(c.stage) && c.last_touch < before && !open(c.id).length).length,

    // ---------- events ----------
    addEvent(contact_id, kind, text, by, ts) {
      const e = { id: next('events'), contact_id, kind, text, by: by ?? null, ts };
      d.events.push(e); evById.set(e.id, e);
      (evBy.get(contact_id) || evBy.set(contact_id, []).get(contact_id)).push(e);
      bump();
      return e.id;
    },
    events: (cid, limit = 30) => [...(evBy.get(cid) || [])].sort((a, b) => b.ts - a.ts || b.id - a.id).slice(0, limit).map(copy),
    removeEvent(id) {
      const e = evById.get(id); if (!e) return;
      d.events = d.events.filter((x) => x.id !== id); evById.delete(id);
      evBy.set(e.contact_id, (evBy.get(e.contact_id) || []).filter((x) => x.id !== id));
      bump();
    },
    activity({ by, before, limit = 50 } = {}) {
      return d.events
        .filter((e) => (!by || (by === 'system' ? !e.by : e.by === by)) && (before == null || e.ts < before))
        .sort((a, b) => b.ts - a.ts || b.id - a.id).slice(0, limit)
        .map((e) => ({ ...e, cname: byId.get(e.contact_id)?.name }));
    },

    // ---------- reminders ----------
    addReminder(contact_id, owner, due, text) {
      const r = { id: next('reminders'), contact_id, owner, due, text: text || '', done: 0, notified: 0, done_at: null };
      d.reminders.push(r); remById.set(r.id, r);
      (remBy.get(contact_id) || remBy.set(contact_id, []).get(contact_id)).push(r);
      bump();
      return r.id;
    },
    reminderById: (id) => { const r = remById.get(id); return r ? withContact(r) : undefined; },
    openReminders: (cid) => open(cid).sort(byDue).map(copy),
    doneReminders(cid, now) {
      const ids = open(cid).map((r) => { r.done = 1; r.done_at = now; return r.id; });
      if (ids.length) bump();
      return ids;
    },
    reopenReminders(ids) { for (const id of ids) { const r = remById.get(id); if (r) { r.done = 0; r.done_at = null; } } bump(); },
    completeReminder(id, now) { const r = remById.get(id); if (r) { r.done = 1; r.done_at = now; bump(); } },
    rescheduleReminder(id, due, text, owner, notified = 0) {
      const r = remById.get(id); if (!r) return;
      r.due = due; r.notified = notified; r.done = 0; r.done_at = null;
      if (text != null) r.text = text;
      if (owner != null) r.owner = owner;
      bump();
    },
    deleteReminder(id) {
      const r = remById.get(id); if (!r) return;
      d.reminders = d.reminders.filter((x) => x.id !== id); remById.delete(id);
      remBy.set(r.contact_id, (remBy.get(r.contact_id) || []).filter((x) => x.id !== id));
      bump();
    },
    dueReminders: (now) => openRems().filter((r) => !r.notified && r.due <= now).sort(byDue).map(withContact),
    markNotified(id) { const r = remById.get(id); if (r) { r.notified = 1; bump(); } },
    remindersBetween: (from, to, owner) => openRems().filter((r) => r.due < to && r.due >= from).filter(ownerOk(owner)).sort(byDue).map(withContact),
    overdue: (before, owner) => openRems().filter((r) => r.due < before).filter(ownerOk(owner)).sort(byDue).map(withContact),
    allOpenReminders: () => openRems().sort(byDue).map(withContact),
    completedReminders: (limit = 20) => d.reminders.filter((r) => r.done).sort((a, b) => (b.done_at ?? 0) - (a.done_at ?? 0) || b.id - a.id).slice(0, limit).map(withContact),
    reminderList({ group = 'all', owner, now, dayEnd, limit = 100 }) {
      if (group === 'done') return d.reminders.filter((r) => r.done).filter(ownerOk(owner)).sort((a, b) => (b.done_at ?? 0) - (a.done_at ?? 0) || b.id - a.id).slice(0, limit).map(withContact);
      const f = { overdue: (r) => r.due < now, today: (r) => r.due >= now && r.due < dayEnd, upcoming: (r) => r.due >= dayEnd, all: () => true }[group] || (() => true);
      return openRems().filter(ownerOk(owner)).filter(f).sort(byDue).slice(0, limit).map(withContact);
    },
    reminderCounts({ now, dayEnd, owner }) {
      const out = { overdue: 0, today: 0, upcoming: 0, done: 0 };
      for (const r of d.reminders) {
        if (owner && r.owner !== owner) continue;
        if (r.done) out.done++;
        else if (r.due < now) out.overdue++;
        else if (r.due < dayEnd) out.today++;
        else out.upcoming++;
      }
      return out;
    },

    // ---------- analytics (one pass) ----------
    stats({ openStages = [] } = {}) {
      const st = {}, src = {}, own = {}, lost = {};
      for (const c of d.contacts) {
        (st[c.stage] ||= { stage: c.stage, n: 0, value: 0 }).n++;
        if (c.stage === 'won') st.won.value += c.value;
        const so = (src[c.source] ||= { source: c.source, n: 0, won: 0, value: 0 }); so.n++;
        if (c.stage === 'won') { so.won++; so.value += c.value; }
        if (c.owner) {
          const o = (own[c.owner] ||= { owner: c.owner, open: 0, won: 0, value: 0 });
          if (openStages.includes(c.stage)) o.open++;
          if (c.stage === 'won') { o.won++; o.value += c.value; }
        }
        if (c.stage === 'lost') { const k = c.lost_reason || 'No reason given'; lost[k] = (lost[k] || 0) + 1; }
      }
      return {
        byStage: Object.values(st), bySource: Object.values(src), byOwner: Object.values(own),
        lostReasons: Object.entries(lost).map(([reason, n]) => ({ reason, n })).sort((a, b) => b.n - a.n),
      };
    },

    // ---------- outbox ----------
    logOut(to, text, now, status, kind = 'reply') { d.outbox.push({ id: next('outbox'), to_phone: to, text, ts: now, status, kind }); bump(); },
    outbox: ({ kind, limit = 50 } = {}) => {
      const out = [];
      for (let i = d.outbox.length - 1; i >= 0 && out.length < limit; i--) if (!kind || d.outbox[i].kind === kind) out.push(copy(d.outbox[i]));
      return out;
    },
    outboxCounts: () => d.outbox.reduce((a, o) => ((a[o.kind] = (a[o.kind] || 0) + 1), a), {}),

    // ---------- meta & bulk ----------
    getMeta: (k) => d.meta[k],
    setMeta(k, v) { d.meta[k] = String(v); },
    exportAll: () => structuredClone({ team: s.team(), contacts: d.contacts, events: d.events, reminders: d.reminders, outbox: d.outbox }),
    importAll(data) {
      d.contacts = structuredClone(data.contacts || []); d.events = structuredClone(data.events || []);
      d.reminders = structuredClone(data.reminders || []); d.outbox = structuredClone(data.outbox || []);
      for (const t of ['contacts', 'events', 'reminders', 'outbox']) d.seq[t] = Math.max(0, ...d[t].map((x) => x.id));
      reindex(); bump();
    },
  };
  return s;
}
