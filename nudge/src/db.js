const { DatabaseSync } = require('node:sqlite');

const STAGES = ['new', 'talking', 'quoted', 'won', 'lost'];

function openStore(file = ':memory:') {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS team (
      phone TEXT PRIMARY KEY, name TEXT NOT NULL, created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT UNIQUE,
      stage TEXT NOT NULL DEFAULT 'new',
      value REAL NOT NULL DEFAULT 0,
      owner TEXT,
      created INTEGER NOT NULL,
      updated INTEGER NOT NULL,
      last_touch INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,        -- note | inbound | stage | reminder | created
      text TEXT NOT NULL,
      by TEXT,
      ts INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
      owner TEXT NOT NULL,
      due INTEGER NOT NULL,
      text TEXT NOT NULL DEFAULT '',
      done INTEGER NOT NULL DEFAULT 0,
      notified INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS outbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      to_phone TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL, status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
    CREATE INDEX IF NOT EXISTS idx_rem_due ON reminders(done, notified, due);
    CREATE INDEX IF NOT EXISTS idx_ev_contact ON events(contact_id, ts);
  `);
  db.exec('PRAGMA foreign_keys = ON');

  const q = (sql) => db.prepare(sql);
  const s = {
    db,
    STAGES,
    addTeam: (phone, name, now) => q('INSERT OR REPLACE INTO team (phone,name,created) VALUES (?,?,?)').run(phone, name, now),
    team: () => q('SELECT * FROM team ORDER BY created').all(),
    teamMember: (phone) => q('SELECT * FROM team WHERE phone=?').get(phone),

    contactById: (id) => q('SELECT * FROM contacts WHERE id=?').get(id),
    contactByPhone: (p) => q('SELECT * FROM contacts WHERE phone=?').get(p),
    allContacts: () => q('SELECT * FROM contacts ORDER BY last_touch DESC').all(),
    addContact({ name, phone = null, owner = null, stage = 'new' }, now) {
      const r = q('INSERT INTO contacts (name,phone,stage,owner,created,updated,last_touch) VALUES (?,?,?,?,?,?,?)')
        .run(name, phone, stage, owner, now, now, now);
      return s.contactById(Number(r.lastInsertRowid));
    },
    touch: (id, now) => q('UPDATE contacts SET updated=?, last_touch=? WHERE id=?').run(now, now, id),
    setStage(id, stage, now, value) {
      if (value != null) q('UPDATE contacts SET stage=?, value=?, updated=? WHERE id=?').run(stage, value, now, id);
      else q('UPDATE contacts SET stage=?, updated=? WHERE id=?').run(stage, now, id);
    },
    setName: (id, name) => q('UPDATE contacts SET name=? WHERE id=?').run(name, id),
    setPhone: (id, phone) => q('UPDATE contacts SET phone=? WHERE id=?').run(phone, id),
    setOwner: (id, owner) => q('UPDATE contacts SET owner=? WHERE id=?').run(owner, id),
    deleteContact: (id) => q('DELETE FROM contacts WHERE id=?').run(id),

    addEvent: (contact_id, kind, text, by, now) =>
      q('INSERT INTO events (contact_id,kind,text,by,ts) VALUES (?,?,?,?,?)').run(contact_id, kind, text, by, now),
    events: (contact_id, limit = 30) =>
      q('SELECT * FROM events WHERE contact_id=? ORDER BY ts DESC, id DESC LIMIT ?').all(contact_id, limit),

    addReminder: (contact_id, owner, due, text) =>
      Number(q('INSERT INTO reminders (contact_id,owner,due,text) VALUES (?,?,?,?)').run(contact_id, owner, due, text).lastInsertRowid),
    openReminders: (contact_id) => q('SELECT * FROM reminders WHERE contact_id=? AND done=0 ORDER BY due').all(contact_id),
    doneReminders: (contact_id, now) => {
      const r = q('UPDATE reminders SET done=1 WHERE contact_id=? AND done=0').run(contact_id);
      return r.changes;
    },
    completeReminder: (id) => q('UPDATE reminders SET done=1 WHERE id=?').run(id),
    // Move a reminder to a new time (and optionally new text/owner); it becomes undelivered again.
    rescheduleReminder: (id, due, text, owner) => q(
      'UPDATE reminders SET due=?, text=COALESCE(?,text), owner=COALESCE(?,owner), notified=0, done=0 WHERE id=?').run(due, text ?? null, owner ?? null, id),
    completedReminders: (limit = 20) => q(
      'SELECT r.*, c.name AS cname, c.phone AS cphone FROM reminders r JOIN contacts c ON c.id=r.contact_id WHERE r.done=1 ORDER BY r.due DESC, r.id DESC LIMIT ?').all(limit),
    dueReminders: (now) => q(
      'SELECT r.*, c.name AS cname, c.phone AS cphone FROM reminders r JOIN contacts c ON c.id=r.contact_id WHERE r.done=0 AND r.notified=0 AND r.due<=? ORDER BY r.due').all(now),
    markNotified: (id) => q('UPDATE reminders SET notified=1 WHERE id=?').run(id),
    remindersBetween: (from, to, owner) => q(
      `SELECT r.*, c.name AS cname, c.phone AS cphone FROM reminders r JOIN contacts c ON c.id=r.contact_id
       WHERE r.done=0 AND r.due<? AND r.due>=? ${owner ? 'AND r.owner=?' : ''} ORDER BY r.due`)
      .all(...(owner ? [to, from, owner] : [to, from])),
    overdue: (before, owner) => q(
      `SELECT r.*, c.name AS cname, c.phone AS cphone FROM reminders r JOIN contacts c ON c.id=r.contact_id
       WHERE r.done=0 AND r.due<? ${owner ? 'AND r.owner=?' : ''} ORDER BY r.due`)
      .all(...(owner ? [before, owner] : [before])),
    allOpenReminders: () => q(
      `SELECT r.*, c.name AS cname FROM reminders r JOIN contacts c ON c.id=r.contact_id WHERE r.done=0 ORDER BY r.due`).all(),
    staleLeads: (before) => q(
      `SELECT * FROM contacts WHERE stage IN ('talking','quoted') AND last_touch<? AND
       id NOT IN (SELECT contact_id FROM reminders WHERE done=0) ORDER BY last_touch LIMIT 10`).all(before),

    logOut: (to, text, now, status) => q('INSERT INTO outbox (to_phone,text,ts,status) VALUES (?,?,?,?)').run(to, text, now, status),
    outbox: (limit = 50) => q('SELECT * FROM outbox ORDER BY id DESC LIMIT ?').all(limit),

    getMeta: (k) => q('SELECT v FROM meta WHERE k=?').get(k)?.v,
    setMeta: (k, v) => q('INSERT OR REPLACE INTO meta (k,v) VALUES (?,?)').run(k, String(v)),
  };
  return s;
}

module.exports = { openStore, STAGES };
