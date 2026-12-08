// In-memory store with the same interface as db.js (openStore). Used by the browser demo, where there is no
// SQLite. State is plain JSON so it can be saved to localStorage and loaded back with openMemStore(saved).

const STAGES = ['new', 'talking', 'quoted', 'won', 'lost'];

function openMemStore(saved) {
  const d = saved && saved.contacts ? JSON.parse(JSON.stringify(saved)) : {
    seq: { contacts: 0, events: 0, reminders: 0, outbox: 0 },
    team: [], contacts: [], events: [], reminders: [], outbox: [], meta: {},
  };
  const next = (t) => ++d.seq[t];
  const copy = (o) => (o ? { ...o } : undefined);
  const byId = (arr, id) => arr.find((x) => x.id === id);
  const contact = (id) => byId(d.contacts, id);
  const withContact = (r) => {
    const c = contact(r.contact_id);
    return { ...r, cname: c.name, cphone: c.phone };
  };
  const ownerOk = (owner) => (r) => !owner || r.owner === owner;
  const byDue = (a, b) => a.due - b.due || a.id - b.id;

  const s = {
    STAGES,
    toJSON: () => d,

    addTeam(phone, name, now) {
      const t = d.team.find((x) => x.phone === phone);
      if (t) { t.name = name; t.created = now; } else d.team.push({ phone, name, created: now });
    },
    team: () => [...d.team].sort((a, b) => a.created - b.created).map(copy),
    teamMember: (phone) => copy(d.team.find((t) => t.phone === phone)),

    contactById: (id) => copy(contact(id)),
    contactByPhone: (p) => copy(d.contacts.find((c) => c.phone === p)),
    allContacts: () => [...d.contacts].sort((a, b) => b.last_touch - a.last_touch || a.id - b.id).map(copy),
    addContact({ name, phone = null, owner = null, stage = 'new' }, now) {
      if (phone && d.contacts.some((c) => c.phone === phone)) throw new Error('UNIQUE constraint failed: contacts.phone');
      const c = { id: next('contacts'), name, phone, stage, value: 0, owner, created: now, updated: now, last_touch: now };
      d.contacts.push(c);
      return copy(c);
    },
    touch(id, now) { const c = contact(id); if (c) { c.updated = now; c.last_touch = now; } },
    setStage(id, stage, now, value) {
      const c = contact(id); if (!c) return;
      c.stage = stage; c.updated = now;
      if (value != null) c.value = value;
    },
    setName(id, name) { const c = contact(id); if (c) c.name = name; },
    setPhone(id, phone) { const c = contact(id); if (c) c.phone = phone; },
    setOwner(id, owner) { const c = contact(id); if (c) c.owner = owner; },
    deleteContact(id) {
      d.contacts = d.contacts.filter((c) => c.id !== id);
      d.events = d.events.filter((e) => e.contact_id !== id);
      d.reminders = d.reminders.filter((r) => r.contact_id !== id);
    },

    addEvent(contact_id, kind, text, by, now) {
      d.events.push({ id: next('events'), contact_id, kind, text, by: by ?? null, ts: now });
    },
    events: (contact_id, limit = 30) => d.events
      .filter((e) => e.contact_id === contact_id)
      .sort((a, b) => b.ts - a.ts || b.id - a.id)
      .slice(0, limit).map(copy),

    addReminder(contact_id, owner, due, text) {
      const id = next('reminders');
      d.reminders.push({ id, contact_id, owner, due, text: text || '', done: 0, notified: 0 });
      return id;
    },
    openReminders: (contact_id) => d.reminders.filter((r) => r.contact_id === contact_id && !r.done).sort(byDue).map(copy),
    doneReminders(contact_id) {
      let n = 0;
      d.reminders.forEach((r) => { if (r.contact_id === contact_id && !r.done) { r.done = 1; n++; } });
      return n;
    },
    completeReminder(id) { const r = byId(d.reminders, id); if (r) r.done = 1; },
    rescheduleReminder(id, due, text, owner) {
      const r = byId(d.reminders, id); if (!r) return;
      r.due = due; r.notified = 0; r.done = 0;
      if (text != null) r.text = text;
      if (owner != null) r.owner = owner;
    },
    completedReminders: (limit = 20) => d.reminders.filter((r) => r.done)
      .sort((a, b) => b.due - a.due || b.id - a.id).slice(0, limit).map(withContact),
    dueReminders: (now) => d.reminders.filter((r) => !r.done && !r.notified && r.due <= now).sort(byDue).map(withContact),
    markNotified(id) { const r = byId(d.reminders, id); if (r) r.notified = 1; },
    remindersBetween: (from, to, owner) => d.reminders
      .filter((r) => !r.done && r.due < to && r.due >= from).filter(ownerOk(owner)).sort(byDue).map(withContact),
    overdue: (before, owner) => d.reminders.filter((r) => !r.done && r.due < before).filter(ownerOk(owner)).sort(byDue).map(withContact),
    allOpenReminders: () => d.reminders.filter((r) => !r.done).sort(byDue).map(withContact),
    staleLeads(before) {
      const busy = new Set(d.reminders.filter((r) => !r.done).map((r) => r.contact_id));
      return d.contacts
        .filter((c) => (c.stage === 'talking' || c.stage === 'quoted') && c.last_touch < before && !busy.has(c.id))
        .sort((a, b) => a.last_touch - b.last_touch).slice(0, 10).map(copy);
    },

    logOut(to, text, now, status) { d.outbox.push({ id: next('outbox'), to_phone: to, text, ts: now, status }); },
    outbox: (limit = 50) => [...d.outbox].reverse().slice(0, limit).map(copy),

    getMeta: (k) => d.meta[k],
    setMeta(k, v) { d.meta[k] = String(v); },
  };
  return s;
}

module.exports = { openMemStore, STAGES };
