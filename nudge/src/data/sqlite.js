// SQLite store (server). Same interface as memstore.js; the contract tests run against both.
// Schema is migrated in place (PRAGMA user_version) and every hot query is backed by an index.
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS team (phone TEXT PRIMARY KEY, name TEXT NOT NULL, created INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT UNIQUE, stage TEXT NOT NULL DEFAULT 'new',
    value REAL NOT NULL DEFAULT 0, owner TEXT, created INTEGER NOT NULL, updated INTEGER NOT NULL, last_touch INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT, contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
    kind TEXT NOT NULL, text TEXT NOT NULL, by TEXT, ts INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT, contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
    owner TEXT NOT NULL, due INTEGER NOT NULL, text TEXT NOT NULL DEFAULT '', done INTEGER NOT NULL DEFAULT 0, notified INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS outbox (id INTEGER PRIMARY KEY AUTOINCREMENT, to_phone TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL, status TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
`;

// Each entry upgrades the schema by one version.
const MIGRATIONS = [
  (db) => {
    const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
    const add = (t, def) => { if (!cols(t).includes(def.split(' ')[0])) db.exec(`ALTER TABLE ${t} ADD COLUMN ${def}`); };
    add('team', "role TEXT NOT NULL DEFAULT 'member'");
    add('team', 'pass_hash TEXT');
    add('contacts', "source TEXT NOT NULL DEFAULT 'team'");
    add('contacts', 'lost_reason TEXT');
    add('reminders', 'done_at INTEGER');
    add('outbox', "kind TEXT NOT NULL DEFAULT 'reply'");
    db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, phone TEXT NOT NULL REFERENCES team(phone) ON DELETE CASCADE, created INTEGER NOT NULL, expires INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS idx_rem_due ON reminders(done, notified, due);
      CREATE INDEX IF NOT EXISTS idx_rem_contact ON reminders(contact_id, done, due);
      CREATE INDEX IF NOT EXISTS idx_rem_owner ON reminders(owner, done, due);
      CREATE INDEX IF NOT EXISTS idx_ev_contact ON events(contact_id, ts);
      CREATE INDEX IF NOT EXISTS idx_ev_ts ON events(ts);
      CREATE INDEX IF NOT EXISTS idx_ev_by ON events(by, ts);
      CREATE INDEX IF NOT EXISTS idx_c_stage ON contacts(stage, last_touch);
      CREATE INDEX IF NOT EXISTS idx_c_owner ON contacts(owner, last_touch);
      CREATE INDEX IF NOT EXISTS idx_c_touch ON contacts(last_touch);
      CREATE INDEX IF NOT EXISTS idx_outbox_kind ON outbox(kind, id);
      CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires);
    `);
    // Backfill from the v1 event log.
    db.exec(`UPDATE contacts SET source='whatsapp' WHERE id IN (SELECT contact_id FROM events WHERE kind='created' AND text LIKE 'Messaged%')`);
    const first = db.prepare("SELECT phone FROM team ORDER BY created LIMIT 1").get();
    if (first && !db.prepare("SELECT 1 FROM team WHERE role='owner'").get()) db.prepare("UPDATE team SET role='owner' WHERE phone=?").run(first.phone);
  },
];

export function openSqliteStore(file = ':memory:') {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  db.exec(SCHEMA);
  let ver = db.prepare('PRAGMA user_version').get().user_version;
  for (; ver < MIGRATIONS.length; ver++) { db.exec('BEGIN'); MIGRATIONS[ver](db); db.exec(`PRAGMA user_version = ${ver + 1}`); db.exec('COMMIT'); }

  const stmts = new Map();
  const q = (sql) => { let s = stmts.get(sql); if (!s) { s = db.prepare(sql); stmts.set(sql, s); } return s; };
  let version = 0, depth = 0;
  const bump = () => { version++; };
  const R = `SELECT r.*, c.name AS cname, c.phone AS cphone FROM reminders r JOIN contacts c ON c.id=r.contact_id`;
  const like = (s) => '%' + s.replace(/[\\%_]/g, (m) => '\\' + m) + '%';
  const inList = (arr) => arr.map(() => '?').join(',') || "''";
  const noPass = ({ pass_hash, ...t }) => t;

  const s = {
    db,
    version: () => version,
    transaction(fn) {
      if (depth) return fn();
      depth++; db.exec('BEGIN');
      try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } finally { depth--; bump(); }
    },

    // ---------- team ----------
    addTeam(phone, name, now, role = 'member') {
      q('INSERT INTO team (phone,name,created,role) VALUES (?,?,?,?) ON CONFLICT(phone) DO UPDATE SET name=excluded.name, role=excluded.role').run(phone, name, now, role);
      bump();
    },
    team: () => q('SELECT * FROM team ORDER BY created, phone').all().map(noPass),
    teamMember: (phone) => { const t = q('SELECT * FROM team WHERE phone=?').get(phone ?? ''); return t && noPass(t); },
    setRole: (phone, role) => { q('UPDATE team SET role=? WHERE phone=?').run(role, phone); bump(); },
    setPassword: (phone, hash) => q('UPDATE team SET pass_hash=? WHERE phone=?').run(hash, phone),
    passwordHash: (phone) => q('SELECT pass_hash FROM team WHERE phone=?').get(phone)?.pass_hash || null,
    removeTeam: (phone) => { q('DELETE FROM team WHERE phone=?').run(phone); bump(); },

    // ---------- sessions (server only) ----------
    createSession: (hash, phone, now, expires) => q('INSERT INTO sessions (token_hash,phone,created,expires) VALUES (?,?,?,?)').run(hash, phone, now, expires),
    getSession: (hash, now) => q('SELECT * FROM sessions WHERE token_hash=? AND expires>?').get(hash, now),
    deleteSession: (hash) => q('DELETE FROM sessions WHERE token_hash=?').run(hash),
    deleteSessionsFor: (phone) => q('DELETE FROM sessions WHERE phone=?').run(phone),
    purgeSessions: (now) => q('DELETE FROM sessions WHERE expires<=?').run(now),

    // ---------- contacts ----------
    contactById: (id) => q('SELECT * FROM contacts WHERE id=?').get(id),
    contactByPhone: (p) => q('SELECT * FROM contacts WHERE phone=?').get(p),
    allContacts: () => q('SELECT * FROM contacts ORDER BY last_touch DESC, id').all(),
    addContact({ name, phone = null, owner = null, stage = 'new', source = 'team' }, now) {
      const r = q('INSERT INTO contacts (name,phone,stage,owner,source,created,updated,last_touch) VALUES (?,?,?,?,?,?,?,?)').run(name, phone, stage, owner, source, now, now, now);
      bump();
      return s.contactById(Number(r.lastInsertRowid));
    },
    updateContact(id, patch) {
      const keys = ['name', 'phone', 'owner'].filter((k) => k in patch);
      if (!keys.length) return;
      q(`UPDATE contacts SET ${keys.map((k) => k + '=?').join(',')} WHERE id=?`).run(...keys.map((k) => patch[k]), id);
      bump();
    },
    touch: (id, now) => { q('UPDATE contacts SET updated=?, last_touch=? WHERE id=?').run(now, now, id); bump(); },
    setStage(id, stage, now, value, lostReason) {
      const lr = stage === 'lost' ? lostReason ?? null : null;
      if (value != null) q('UPDATE contacts SET stage=?, value=?, lost_reason=?, updated=? WHERE id=?').run(stage, value, lr, now, id);
      else q('UPDATE contacts SET stage=?, lost_reason=?, updated=? WHERE id=?').run(stage, lr, now, id);
      bump();
    },
    deleteContact: (id) => { q('DELETE FROM contacts WHERE id=?').run(id); bump(); },
    exportContact: (id) => ({
      contact: s.contactById(id),
      events: q('SELECT * FROM events WHERE contact_id=? ORDER BY id').all(id),
      reminders: q('SELECT * FROM reminders WHERE contact_id=? ORDER BY id').all(id),
    }),
    restoreContact({ contact: c, events, reminders }) {
      s.transaction(() => {
        q('INSERT INTO contacts (id,name,phone,stage,value,owner,source,lost_reason,created,updated,last_touch) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
          .run(c.id, c.name, c.phone, c.stage, c.value, c.owner, c.source, c.lost_reason, c.created, c.updated, c.last_touch);
        for (const e of events) q('INSERT INTO events (id,contact_id,kind,text,by,ts) VALUES (?,?,?,?,?,?)').run(e.id, e.contact_id, e.kind, e.text, e.by, e.ts);
        for (const r of reminders) q('INSERT INTO reminders (id,contact_id,owner,due,text,done,notified,done_at) VALUES (?,?,?,?,?,?,?,?)').run(r.id, r.contact_id, r.owner, r.due, r.text, r.done, r.notified, r.done_at);
      });
    },
    // Filtering runs in SQL; the next open follow-up comes from the (contact_id, done, due) index.
    searchContacts({ id, q: text, owner, overdueBefore, staleBefore, coldStages = [] } = {}) {
      const where = [], args = [];
      if (id != null) { where.push('c.id=?'); args.push(id); }
      if (text) {
        const digits = text.replace(/\D/g, '');
        if (digits.length >= 3) { where.push("(c.name LIKE ? ESCAPE '\\' OR c.phone LIKE ?)"); args.push(like(text), like(digits)); }
        else { where.push("c.name LIKE ? ESCAPE '\\'"); args.push(like(text)); }
      }
      if (owner && owner !== 'all') { if (owner === 'none') where.push('c.owner IS NULL'); else { where.push('c.owner=?'); args.push(owner); } }
      if (overdueBefore != null) { where.push('r.due < ?'); args.push(overdueBefore); }
      if (staleBefore != null) { where.push(`c.stage IN (${inList(coldStages)}) AND c.last_touch < ? AND r.id IS NULL`); args.push(...coldStages, staleBefore); }
      return q(`SELECT c.*, r.id AS next_id, r.due AS next_due, r.text AS next_text, r.owner AS next_owner, r.notified AS next_notified
        FROM contacts c LEFT JOIN reminders r ON r.id = (SELECT id FROM reminders WHERE contact_id=c.id AND done=0 ORDER BY due, id LIMIT 1)
        ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY c.last_touch DESC, c.id`).all(...args);
    },
    staleLeads: (before, stages = ['talking', 'quoted'], limit = 10) => q(`SELECT * FROM contacts WHERE stage IN (${inList(stages)}) AND last_touch<? AND
       NOT EXISTS (SELECT 1 FROM reminders WHERE contact_id=contacts.id AND done=0) ORDER BY last_touch LIMIT ?`).all(...stages, before, limit),
    coldCount: (before, stages) => q(`SELECT COUNT(*) n FROM contacts WHERE stage IN (${inList(stages)}) AND last_touch<? AND
       NOT EXISTS (SELECT 1 FROM reminders WHERE contact_id=contacts.id AND done=0)`).get(...stages, before).n,

    // ---------- events ----------
    addEvent(contact_id, kind, text, by, ts) {
      const r = q('INSERT INTO events (contact_id,kind,text,by,ts) VALUES (?,?,?,?,?)').run(contact_id, kind, text, by ?? null, ts);
      bump();
      return Number(r.lastInsertRowid);
    },
    events: (cid, limit = 30) => q('SELECT * FROM events WHERE contact_id=? ORDER BY ts DESC, id DESC LIMIT ?').all(cid, limit),
    removeEvent: (id) => { q('DELETE FROM events WHERE id=?').run(id); bump(); },
    activity({ by, before, limit = 50 } = {}) {
      const where = [], args = [];
      if (by) { if (by === 'system') where.push('e.by IS NULL'); else { where.push('e.by=?'); args.push(by); } }
      if (before != null) { where.push('e.ts<?'); args.push(before); }
      return q(`SELECT e.*, c.name AS cname FROM events e JOIN contacts c ON c.id=e.contact_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
        ORDER BY e.ts DESC, e.id DESC LIMIT ?`).all(...args, limit);
    },

    // ---------- reminders ----------
    addReminder(contact_id, owner, due, text) {
      const r = q('INSERT INTO reminders (contact_id,owner,due,text) VALUES (?,?,?,?)').run(contact_id, owner, due, text || '');
      bump();
      return Number(r.lastInsertRowid);
    },
    reminderById: (id) => q(`${R} WHERE r.id=?`).get(id),
    openReminders: (cid) => q('SELECT * FROM reminders WHERE contact_id=? AND done=0 ORDER BY due, id').all(cid),
    doneReminders(cid, now) {
      const ids = q('SELECT id FROM reminders WHERE contact_id=? AND done=0').all(cid).map((r) => r.id);
      if (ids.length) { q('UPDATE reminders SET done=1, done_at=? WHERE contact_id=? AND done=0').run(now, cid); bump(); }
      return ids;
    },
    reopenReminders(ids) { for (const id of ids) q('UPDATE reminders SET done=0, done_at=NULL WHERE id=?').run(id); bump(); },
    completeReminder: (id, now) => { q('UPDATE reminders SET done=1, done_at=? WHERE id=?').run(now, id); bump(); },
    rescheduleReminder(id, due, text, owner, notified = 0) {
      q('UPDATE reminders SET due=?, text=COALESCE(?,text), owner=COALESCE(?,owner), notified=?, done=0, done_at=NULL WHERE id=?').run(due, text ?? null, owner ?? null, notified, id);
      bump();
    },
    deleteReminder: (id) => { q('DELETE FROM reminders WHERE id=?').run(id); bump(); },
    dueReminders: (now) => q(`${R} WHERE r.done=0 AND r.notified=0 AND r.due<=? ORDER BY r.due, r.id`).all(now),
    markNotified: (id) => { q('UPDATE reminders SET notified=1 WHERE id=?').run(id); bump(); },
    remindersBetween: (from, to, owner) => owner
      ? q(`${R} WHERE r.done=0 AND r.due<? AND r.due>=? AND r.owner=? ORDER BY r.due, r.id`).all(to, from, owner)
      : q(`${R} WHERE r.done=0 AND r.due<? AND r.due>=? ORDER BY r.due, r.id`).all(to, from),
    overdue: (before, owner) => owner
      ? q(`${R} WHERE r.done=0 AND r.due<? AND r.owner=? ORDER BY r.due, r.id`).all(before, owner)
      : q(`${R} WHERE r.done=0 AND r.due<? ORDER BY r.due, r.id`).all(before),
    allOpenReminders: () => q(`${R} WHERE r.done=0 ORDER BY r.due, r.id`).all(),
    completedReminders: (limit = 20) => q(`${R} WHERE r.done=1 ORDER BY r.done_at DESC, r.id DESC LIMIT ?`).all(limit),
    reminderList({ group = 'all', owner, now, dayEnd, limit = 100 }) {
      const ow = owner ? ' AND r.owner=?' : '', oa = owner ? [owner] : [];
      if (group === 'done') return q(`${R} WHERE r.done=1${ow} ORDER BY r.done_at DESC, r.id DESC LIMIT ?`).all(...oa, limit);
      const g = { overdue: ['r.due<?', [now]], today: ['r.due>=? AND r.due<?', [now, dayEnd]], upcoming: ['r.due>=?', [dayEnd]] }[group] || ['1', []];
      return q(`${R} WHERE r.done=0 AND ${g[0]}${ow} ORDER BY r.due, r.id LIMIT ?`).all(...g[1], ...oa, limit);
    },
    reminderCounts({ now, dayEnd, owner }) {
      const r = q(`SELECT SUM(done=1) done, SUM(done=0 AND due<?) overdue, SUM(done=0 AND due>=? AND due<?) today, SUM(done=0 AND due>=?) upcoming
        FROM reminders ${owner ? 'WHERE owner=?' : ''}`).get(now, now, dayEnd, dayEnd, ...(owner ? [owner] : []));
      return { overdue: r.overdue || 0, today: r.today || 0, upcoming: r.upcoming || 0, done: r.done || 0 };
    },

    // ---------- analytics (aggregate queries) ----------
    stats({ openStages = [] } = {}) {
      return {
        byStage: q("SELECT stage, COUNT(*) n, SUM(CASE WHEN stage='won' THEN value ELSE 0 END) value FROM contacts GROUP BY stage").all(),
        bySource: q("SELECT source, COUNT(*) n, SUM(stage='won') won, SUM(CASE WHEN stage='won' THEN value ELSE 0 END) value FROM contacts GROUP BY source").all(),
        byOwner: q(`SELECT owner, SUM(stage IN (${inList(openStages)})) open, SUM(stage='won') won, SUM(CASE WHEN stage='won' THEN value ELSE 0 END) value
          FROM contacts WHERE owner IS NOT NULL GROUP BY owner`).all(...openStages),
        lostReasons: q("SELECT COALESCE(lost_reason,'No reason given') reason, COUNT(*) n FROM contacts WHERE stage='lost' GROUP BY 1 ORDER BY n DESC").all(),
      };
    },

    // ---------- outbox ----------
    logOut: (to, text, now, status, kind = 'reply') => { q('INSERT INTO outbox (to_phone,text,ts,status,kind) VALUES (?,?,?,?,?)').run(to, text, now, status, kind); bump(); },
    outbox: ({ kind, limit = 50 } = {}) => kind
      ? q('SELECT * FROM outbox WHERE kind=? ORDER BY id DESC LIMIT ?').all(kind, limit)
      : q('SELECT * FROM outbox ORDER BY id DESC LIMIT ?').all(limit),
    outboxCounts: () => Object.fromEntries(q('SELECT kind, COUNT(*) n FROM outbox GROUP BY kind').all().map((r) => [r.kind, r.n])),

    // ---------- meta & bulk ----------
    getMeta: (k) => q('SELECT v FROM meta WHERE k=?').get(k)?.v,
    setMeta: (k, v) => q('INSERT OR REPLACE INTO meta (k,v) VALUES (?,?)').run(k, String(v)),
    exportAll: () => ({
      team: s.team(), contacts: q('SELECT * FROM contacts ORDER BY id').all(), events: q('SELECT * FROM events ORDER BY id').all(),
      reminders: q('SELECT * FROM reminders ORDER BY id').all(), outbox: q('SELECT * FROM outbox ORDER BY id').all(),
    }),
    importAll(data) {
      s.transaction(() => {
        db.exec('DELETE FROM reminders; DELETE FROM events; DELETE FROM outbox; DELETE FROM contacts;');
        const ins = (t, cols, rows) => { const st = db.prepare(`INSERT INTO ${t} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`); for (const r of rows || []) st.run(...cols.map((c) => r[c] ?? null)); };
        ins('contacts', ['id', 'name', 'phone', 'stage', 'value', 'owner', 'source', 'lost_reason', 'created', 'updated', 'last_touch'], (data.contacts || []).map((c) => ({ source: 'team', value: 0, ...c, owner: c.owner && s.teamMember(c.owner) ? c.owner : null })));
        ins('events', ['id', 'contact_id', 'kind', 'text', 'by', 'ts'], data.events);
        ins('reminders', ['id', 'contact_id', 'owner', 'due', 'text', 'done', 'notified', 'done_at'], data.reminders);
        ins('outbox', ['id', 'to_phone', 'text', 'ts', 'status', 'kind'], (data.outbox || []).map((o) => ({ kind: 'reply', ...o })));
      });
    },
    close: () => db.close(),
  };
  return s;
}
