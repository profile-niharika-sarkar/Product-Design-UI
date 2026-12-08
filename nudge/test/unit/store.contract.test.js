// One contract, two implementations: SQLite (server) and the in-memory store (browser) must behave identically.
import nodeTest from 'node:test';
import assert from 'node:assert/strict';
import { STORES, NOW, A, R } from '../helpers.js';

for (const [label, open] of STORES) {
  const test = (name, fn) => nodeTest(`[${label}] store: ${name}`, fn);
  const fresh = () => {
    const s = open();
    s.addTeam(A, 'Asha', NOW, 'owner'); s.addTeam(R, 'Ravi', NOW + 1, 'member');
    const p = s.addContact({ name: 'Priya Shah', phone: '919876543210', owner: A, source: 'team' }, NOW);
    const m = s.addContact({ name: 'Meera', phone: '919833344455', owner: null, source: 'whatsapp' }, NOW - 5 * 864e5);
    s.setStage(m.id, 'quoted', NOW - 5 * 864e5);
    return { s, p, m };
  };

  test('team roles and password hashes stay private', () => {
    const { s } = fresh();
    s.setPassword(A, 'hash');
    assert.equal(s.teamMember(A).role, 'owner');
    assert.equal(s.teamMember(A).pass_hash, undefined);
    assert.equal(s.passwordHash(A), 'hash');
    assert.deepEqual(s.team().map((t) => t.name), ['Asha', 'Ravi']);
  });

  test('search filters by text, phone digits, owner, overdue and cold', () => {
    const { s, p, m } = fresh();
    s.addReminder(p.id, A, NOW - 1000, 'call');
    assert.deepEqual(s.searchContacts({ q: 'pri' }).map((c) => c.name), ['Priya Shah']);
    assert.deepEqual(s.searchContacts({ q: '33344' }).map((c) => c.name), ['Meera']);
    assert.deepEqual(s.searchContacts({ owner: 'none' }).map((c) => c.name), ['Meera']);
    assert.deepEqual(s.searchContacts({ overdueBefore: NOW }).map((c) => c.name), ['Priya Shah']);
    assert.deepEqual(s.searchContacts({ staleBefore: NOW - 3 * 864e5, coldStages: ['quoted'] }).map((c) => c.name), ['Meera']);
    assert.equal(s.searchContacts({ id: p.id })[0].next_text, 'call');
    assert.equal(s.coldCount(NOW - 3 * 864e5, ['quoted']), 1);
    assert.equal(s.searchContacts({ q: '%' }).length, 0, 'LIKE wildcards are escaped');
  });

  test('reminder lifecycle, lists and counts', () => {
    const { s, p } = fresh();
    const dayEnd = NOW + 3600e3;
    const r1 = s.addReminder(p.id, A, NOW - 10, 'late');
    const r2 = s.addReminder(p.id, R, NOW + 60e3, 'soon');
    s.addReminder(p.id, A, NOW + 864e5, 'later');
    assert.deepEqual(s.reminderCounts({ now: NOW, dayEnd }), { overdue: 1, today: 1, upcoming: 1, done: 0 });
    assert.deepEqual(s.reminderCounts({ now: NOW, dayEnd, owner: R }), { overdue: 0, today: 1, upcoming: 0, done: 0 });
    assert.deepEqual(s.reminderList({ group: 'overdue', now: NOW, dayEnd }).map((r) => r.text), ['late']);
    s.completeReminder(r1, NOW);
    assert.deepEqual(s.reminderList({ group: 'done', now: NOW, dayEnd }).map((r) => r.cname), ['Priya Shah']);
    s.rescheduleReminder(r2, NOW + 7200e3, 'moved', A, 0);
    assert.equal(s.reminderById(r2).text, 'moved');
    assert.equal(s.reminderById(r2).owner, A);
    const closed = s.doneReminders(p.id, NOW);
    assert.equal(closed.length, 2);
    s.reopenReminders(closed);
    assert.equal(s.openReminders(p.id).length, 2);
  });

  test('export, delete and restore a lead with its history', () => {
    const { s, p } = fresh();
    s.addEvent(p.id, 'note', 'hello', A, NOW);
    s.addReminder(p.id, A, NOW + 1, 'x');
    const snap = s.exportContact(p.id);
    s.deleteContact(p.id);
    assert.equal(s.contactById(p.id), undefined);
    assert.equal(s.openReminders(p.id).length, 0);
    s.restoreContact(snap);
    assert.equal(s.contactById(p.id).name, 'Priya Shah');
    assert.equal(s.events(p.id)[0].text, 'hello');
    assert.equal(s.openReminders(p.id).length, 1);
  });

  test('stats aggregate by stage, source, owner and lost reason', () => {
    const { s, p, m } = fresh();
    s.setStage(p.id, 'won', NOW, 12000);
    s.setStage(m.id, 'lost', NOW, null, 'Price');
    const st = s.stats({ openStages: ['new', 'talking', 'quoted'] });
    assert.equal(st.byStage.find((x) => x.stage === 'won').value, 12000);
    assert.deepEqual(st.lostReasons.map((r) => ({ ...r })), [{ reason: 'Price', n: 1 }]);
    assert.equal(st.bySource.find((x) => x.source === 'whatsapp').n, 1);
    assert.equal(st.byOwner.find((x) => x.owner === A).won, 1);
  });

  test('version changes on every write (cache key)', () => {
    const { s, p } = fresh();
    const v = s.version();
    s.touch(p.id, NOW);
    assert.ok(s.version() > v);
  });

  test('backup round-trip', () => {
    const { s } = fresh();
    s.logOut(A, 'hi', NOW, 'dry', 'nudge');
    const all = s.exportAll();
    const t = open(); t.addTeam(A, 'Asha', NOW, 'owner');
    t.importAll(all);
    assert.equal(t.allContacts().length, 2);
    assert.deepEqual(t.outboxCounts(), { nudge: 1 });
    assert.equal(t.addContact({ name: 'New' }, NOW).id, 3, 'ids continue after import');
  });
}
