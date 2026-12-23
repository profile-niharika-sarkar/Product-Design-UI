/* data/memstore · indexed in-memory store with transactions */

function createMemStore() {
  let contacts = new Map(), reminders = new Map(), events = [], threads = new Map(), outbox = [], meta = new Map();
  // Secondary indexes: O(1) lookups instead of scans.
  const byPhone = new Map(), remindersByContact = new Map(), eventsByContact = new Map(), eventById = new Map();
  let version = 0, journal = null;
  const listeners = new Set();
  const cache = new Map(); let cacheVersion = -1, cacheHits = 0, cacheMisses = 0;
  const setAdd = (m, k, v) => { let s = m.get(k); if (!s) m.set(k, s = new Set()); s.add(v); };
  const setDel = (m, k, v) => { const s = m.get(k); if (s) { s.delete(v); if (!s.size) m.delete(k); } };
  const freeze = o => Object.freeze({ ...o });

  const raw = {
    setContact(c) { const prev = contacts.get(c.id); if (prev && prev.phone && byPhone.get(prev.phone) === c.id) byPhone.delete(prev.phone); contacts.set(c.id, c); if (c.phone) byPhone.set(c.phone, c.id); return prev; },
    delContact(id) { const prev = contacts.get(id); if (!prev) return null; contacts.delete(id); if (prev.phone && byPhone.get(prev.phone) === id) byPhone.delete(prev.phone); return prev; },
    setReminder(r) { const prev = reminders.get(r.id); if (prev && prev.contactId !== r.contactId) setDel(remindersByContact, prev.contactId, r.id); reminders.set(r.id, r); setAdd(remindersByContact, r.contactId, r.id); return prev; },
    delReminder(id) { const prev = reminders.get(id); if (!prev) return null; reminders.delete(id); setDel(remindersByContact, prev.contactId, id); return prev; },
    addEvent(e) { events.push(e); eventById.set(e.id, e); if (e.contactId) setAdd(eventsByContact, e.contactId, e.id); },
    delEvent(id) { const e = eventById.get(id); if (!e) return null; eventById.delete(id); const i = events.lastIndexOf(e); if (i >= 0) events.splice(i, 1); if (e.contactId) setDel(eventsByContact, e.contactId, id); return e; },
  };
  const emit = () => listeners.forEach(fn => fn(version));
  const log = undoFn => { journal.push(undoFn); };
  function transaction(fn) {
    if (journal) return fn();                     // nested: join the outer transaction
    journal = [];
    try {
      const result = fn();
      const changed = journal.length > 0;
      journal = null;
      if (changed) { version++; emit(); }
      return result;
    } catch (err) {
      const j = journal; journal = null;
      for (let i = j.length - 1; i >= 0; i--) j[i]();   // roll back in reverse
      throw err;
    }
  }
  const write = fn => transaction(fn);

  const api = {
    get version() { return version; },
    transaction,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    // contacts
    getContact: id => contacts.get(id) || null,
    contactByPhone: phone => (phone && byPhone.has(phone)) ? contacts.get(byPhone.get(phone)) : null,
    contacts: () => [...contacts.values()],
    putContact: c => write(() => { const v = freeze(c); const prev = raw.setContact(v); log(() => { raw.delContact(v.id); if (prev) raw.setContact(prev); }); return v; }),
    deleteContact: id => write(() => { const prev = raw.delContact(id); if (prev) log(() => raw.setContact(prev)); return prev; }),
    // reminders
    reminder: id => reminders.get(id) || null,
    reminders: () => [...reminders.values()],
    remindersFor: cid => [...(remindersByContact.get(cid) || [])].map(id => reminders.get(id)).sort((a, b) => a.at - b.at),
    putReminder: r => write(() => { const v = freeze(r); const prev = raw.setReminder(v); log(() => { raw.delReminder(v.id); if (prev) raw.setReminder(prev); }); return v; }),
    deleteReminder: id => write(() => { const prev = raw.delReminder(id); if (prev) log(() => raw.setReminder(prev)); return prev; }),
    // events (activity log)
    events: () => events,
    eventsFor: cid => [...(eventsByContact.get(cid) || [])].map(id => eventById.get(id)).sort((a, b) => a.at - b.at),
    addEvent: e => write(() => { const v = freeze(e); raw.addEvent(v); log(() => raw.delEvent(v.id)); return v; }),
    removeEvent: id => write(() => { const prev = raw.delEvent(id); if (prev) log(() => raw.addEvent(prev)); return prev; }),
    // chat threads and outbound messages
    thread: id => threads.get(id) || [],
    appendMessage: (threadId, msg) => write(() => {
      const list = threads.get(threadId) || []; const v = freeze(msg);
      threads.set(threadId, [...list, v]); log(() => threads.set(threadId, list)); return v;
    }),
    outbox: () => outbox,
    addOutbox: item => write(() => { const v = freeze(item); outbox = [...outbox, v]; log(() => { outbox = outbox.filter(o => o !== v); }); return v; }),
    setOutbox: item => write(() => { const v = freeze(item), prev = outbox; outbox = prev.map(o => o.id === v.id ? v : o); log(() => { outbox = prev; }); return v; }),
    outboxFor: cid => outbox.filter(o => o.contactId === cid),
    removeOutboxFor: cid => write(() => { const prev = outbox, gone = prev.filter(o => o.contactId === cid); if (gone.length) { outbox = prev.filter(o => o.contactId !== cid); log(() => { outbox = prev; }); } return gone; }),
    // key/value meta (config, team, digest bookkeeping)
    meta: k => meta.get(k),
    setMeta: (k, v) => write(() => { const had = meta.has(k), prev = meta.get(k); meta.set(k, v); log(() => had ? meta.set(k, prev) : meta.delete(k)); }),
    /** Memoise a read query until the store changes or the time bucket moves on. */
    memo(key, bucket, compute) {
      if (cacheVersion !== version) { cache.clear(); cacheVersion = version; }
      const k = key + '@' + bucket;
      if (cache.has(k)) { cacheHits++; return cache.get(k); }
      cacheMisses++;
      const v = compute(); cache.set(k, v); return v;
    },
    snapshot: () => ({
      contacts: [...contacts.values()], reminders: [...reminders.values()], events: [...events],
      threads: Object.fromEntries(threads), outbox: [...outbox], meta: Object.fromEntries(meta),
    }),
    load(snap = {}) {
      if (journal) throw new Error('Cannot load inside a transaction');
      contacts = new Map(); reminders = new Map(); events = []; threads = new Map(); outbox = []; meta = new Map();
      [byPhone, remindersByContact, eventsByContact, eventById].forEach(m => m.clear());
      (snap.contacts || []).forEach(c => raw.setContact(freeze(c)));
      (snap.reminders || []).forEach(r => raw.setReminder(freeze(r)));
      (snap.events || []).forEach(e => raw.addEvent(freeze(e)));
      Object.entries(snap.threads || {}).forEach(([k, v]) => threads.set(k, v.map(freeze)));
      outbox = (snap.outbox || []).map(freeze);
      Object.entries(snap.meta || {}).forEach(([k, v]) => meta.set(k, v));
      version++; emit();
    },
    stats: () => ({
      version, contacts: contacts.size, reminders: reminders.size, events: events.length, threads: threads.size, outbox: outbox.length,
      indexes: { byPhone: byPhone.size, remindersByContact: remindersByContact.size, eventsByContact: eventsByContact.size },
      cache: { entries: cache.size, hits: cacheHits, misses: cacheMisses },
    }),
  };
  return api;
}
export default { createMemStore };
