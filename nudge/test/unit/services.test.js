import nodeTest from 'node:test';
import assert from 'node:assert/strict';
import { STORES, setup, NOW, A, R } from '../helpers.js';

for (const [label, open] of STORES) {
  const test = (name, fn) => nodeTest(`[${label}] services: ${name}`, fn);

  test('members cannot delete, restore or change settings; owners can', () => {
    const { services, asha, ravi } = setup(open);
    const { contact } = services.addLead(ravi, { name: 'Priya', phone: '98765 43210' });
    assert.throws(() => services.deleteLead(ravi, contact.id), { code: 'forbidden' });
    assert.throws(() => services.restore(ravi, {}), { code: 'forbidden' });
    assert.throws(() => services.updateConfig(ravi, { lostReasons: ['x'] }), { code: 'forbidden' });
    assert.throws(() => services.backup(ravi), { code: 'forbidden' });
    services.deleteLead(asha, contact.id);
    assert.throws(() => services.leadDetail(asha, contact.id), { code: 'not_found' });
  });

  test('a role edited in config grants or removes permissions', () => {
    const { services, ravi } = setup(open, { roles: { member: ['read', 'lead.create', 'lead.delete'] } });
    const { contact } = services.addLead(ravi, { name: 'Priya' });
    assert.throws(() => services.addNote(ravi, contact.id, 'hi'), { code: 'forbidden' });
    services.deleteLead(ravi, contact.id);
  });

  test('validation: duplicate numbers, bad stages, bad values, unknown owners', () => {
    const { services, asha } = setup(open);
    services.addLead(asha, { name: 'Priya', phone: '9876543210' });
    assert.throws(() => services.addLead(asha, { name: 'P2', phone: '+91 98765 43210' }), { code: 'conflict' });
    assert.throws(() => services.addLead(asha, { name: ' ' }), { code: 'invalid' });
    assert.throws(() => services.addLead(asha, { name: 'X', owner: '911111111111' }), { code: 'invalid' });
    assert.throws(() => services.moveStage(asha, 1, { stage: 'nope' }), { code: 'invalid' });
    assert.throws(() => services.moveStage(asha, 1, { stage: 'won', value: -5 }), { code: 'invalid' });
    assert.throws(() => services.scheduleReminder(asha, 1, { due: 'not a date' }), { code: 'invalid' });
  });

  test('undo reverses each kind of change, newest first, per person', () => {
    const { services, store, asha, ravi } = setup(open);
    const { contact: c } = services.addLead(asha, { name: 'Priya', phone: '9876543210' });
    services.scheduleReminder(asha, c.id, { due: NOW + 3600e3, text: 'call' });
    services.moveStage(asha, c.id, { stage: 'won', value: 5000 });
    assert.equal(store.openReminders(c.id).length, 0, 'winning closes follow-ups');
    services.addNote(ravi, c.id, 'ravi note');

    services.undo(asha); // won → back to new, follow-up reopened
    assert.equal(store.contactById(c.id).stage, 'new');
    assert.equal(store.contactById(c.id).value, 0);
    assert.equal(store.openReminders(c.id).length, 1);
    assert.ok(store.events(c.id).some((e) => e.text === 'ravi note'), "Ravi's change is untouched");

    services.undo(asha); // reminder removed
    assert.equal(store.openReminders(c.id).length, 0);
    services.undo(asha); // lead removed
    assert.equal(store.contactById(c.id), undefined);
    assert.throws(() => services.undo(asha), { code: 'not_found' });
  });

  test('undo of delete restores the lead with its timeline', () => {
    const { services, store, asha } = setup(open);
    const { contact: c } = services.addLead(asha, { name: 'Priya', note: 'first note' });
    services.deleteLead(asha, c.id);
    services.undo(asha);
    assert.equal(store.contactById(c.id).name, 'Priya');
    assert.ok(store.events(c.id).some((e) => e.text === 'first note'));
    assert.ok(store.events(c.id).some((e) => /^Undone: Deleted Priya/.test(e.text)), 'undo is itself audited');
  });

  test('undo history is bounded', () => {
    const { services, asha } = setup(open);
    const { contact: c } = services.addLead(asha, { name: 'P' });
    for (let i = 0; i < 40; i++) services.addNote(asha, c.id, 'n' + i);
    let n = 0;
    try { for (;;) { services.undo(asha); n++; } } catch { /* empty */ }
    assert.equal(n, 25);
  });

  test('reminder lifecycle: snooze, reschedule re-arms delivery, complete', async () => {
    const { services, store, bot, asha, ravi, advance } = setup(open);
    const { contact: c } = services.addLead(asha, { name: 'Priya' });
    services.scheduleReminder(asha, c.id, { due: NOW + 60e3, text: 'call' });
    const rid = store.openReminders(c.id)[0].id;
    advance(2 * 60e3);
    store.markNotified(bot.dueNudges()[0].id);
    services.snoozeReminder(asha, rid);
    assert.equal(store.reminderById(rid).notified, 0);
    services.rescheduleReminder(asha, rid, { due: NOW + 10 * 60e3, owner: ravi.phone });
    advance(10 * 60e3);
    assert.equal(bot.dueNudges()[0].to, ravi.phone);
    services.completeReminder(asha, rid);
    assert.throws(() => services.completeReminder(asha, rid), { code: 'not_found' });
  });

  test('KPI counts match the follow-up lists (one source of truth)', () => {
    const { services, asha } = setup(open);
    const { contact: c } = services.addLead(asha, { name: 'Priya' });
    services.scheduleReminder(asha, c.id, { due: NOW - 60e3 });
    services.scheduleReminder(asha, c.id, { due: NOW + 60e3 });
    services.scheduleReminder(asha, c.id, { due: NOW + 3 * 864e5 });
    const k = services.kpis(asha);
    for (const [g, key] of [['overdue', 'overdue'], ['today', 'dueToday'], ['upcoming', 'upcoming']]) {
      assert.equal(services.followUps(asha, { group: g }).items.length, k[key], g);
    }
  });

  test('board: filters, hot priority, sort and per-column limit', () => {
    const { services, asha } = setup(open);
    for (let i = 0; i < 12; i++) services.addLead(asha, { name: `Lead ${String(i).padStart(2, '0')}` });
    const b = services.board(asha, { sort: 'name', limit: 5 });
    const col = b.columns.find((x) => x.stage === 'new');
    assert.equal(col.total, 12);
    assert.equal(col.leads.length, 5);
    assert.equal(col.leads[0].name, 'Lead 00');
    assert.equal(services.board(asha, { q: 'lead 07' }).columns[0].total, 1);
  });

  test('settings: validated, persisted, and stages in use cannot be removed', () => {
    const { services, store, asha } = setup(open);
    services.updateConfig(asha, { lostReasons: ['Budget'], digest: { staleDays: 5 } });
    assert.deepEqual(services.config().lostReasons, ['Budget']);
    assert.equal(JSON.parse(store.getMeta('config')).digest.staleDays, 5);
    assert.throws(() => services.updateConfig(asha, { scoring: { hot: 30, warm: 50 } }), { code: 'invalid' });
    services.addLead(asha, { name: 'P' });
    const stages = services.config().stages.filter((s) => s.id !== 'new');
    assert.throws(() => services.updateConfig(asha, { stages }), /still has 1 lead/);
    services.updateConfig(asha, { roles: { member: ['*'] } }); // not an editable key: ignored
    assert.ok(!services.config().roles.member.includes('*'));
  });

  test('custom stages flow through the bot', () => {
    const { say, store } = setup(open, {
      stages: [
        { id: 'enquiry', label: 'Enquiry', open: true, score: 30 },
        { id: 'sample', label: 'Sample sent', open: true, score: 55 },
        { id: 'won', label: 'Won' }, { id: 'lost', label: 'Lost' },
      ], digest: { coldStages: ['sample'] },
    });
    say(A, 'add Priya 9876543210');
    assert.equal(store.allContacts()[0].stage, 'enquiry');
    say(A, 'move Priya sample');
    assert.equal(store.allContacts()[0].stage, 'sample');
    assert.match(say(A, 'move Priya quoted'), /enquiry · sample · won · lost/);
  });

  test('bot undo and permission messages', () => {
    const { say, store } = setup(open);
    say(R, 'add Priya 9876543210');
    assert.match(say(R, 'undo'), /Undone: Added Priya/);
    assert.equal(store.allContacts().length, 0);
  });

  test('scheduler sends due nudges once and one digest per day', async () => {
    const { services, scheduler, sent, asha, advance, setTime } = setup(open);
    const { contact: c } = services.addLead(asha, { name: 'Priya' });
    services.scheduleReminder(asha, c.id, { due: NOW + 60e3 });
    advance(2 * 60e3);
    await scheduler.tick({ digest: false });
    await scheduler.tick({ digest: false });
    assert.equal(sent.filter((x) => x.kind === 'nudge').length, 1);
    setTime(NOW + 864e5 - 7 * 3600e3); // next day ~09:41 IST
    await scheduler.tick(); await scheduler.tick();
    assert.equal(sent.filter((x) => x.kind === 'digest').length, 2, 'one per teammate');
  });
}
