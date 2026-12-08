const test = require('node:test');
const assert = require('node:assert');
const { parseWhen, formatWhen } = require('../src/when');
const { openStore } = require('../src/db');
const { openMemStore } = require('../src/memstore');
const { createBot } = require('../src/commands');

const OFF = 330; // IST
// Mon 2026-12-07 16:41 IST
const NOW = Date.UTC(2026, 11, 7, 16, 41) - OFF * 60000;
const fmt = (ts) => formatWhen(ts, NOW, OFF);
const w = (s) => parseWhen(s.split(' '), NOW, OFF);

test('when: tomorrow 5pm', () => assert.equal(fmt(w('tomorrow 5pm').ts), 'tomorrow 5:00 PM'));
test('when: in 2 hours', () => assert.equal(w('in 2 hours').ts, NOW + 2 * 3600e3));
test('when: in 3 days defaults 10am', () => assert.equal(fmt(w('in 3 days').ts), 'Thu 10:00 AM'));
test('when: monday on a Monday = next week', () => assert.equal(fmt(w('monday').ts), 'Mon 14 Dec 10:00 AM'));
test('when: time already passed rolls to tomorrow', () => assert.equal(fmt(w('9am').ts), 'tomorrow 9:00 AM'));
test('when: 5 pm split token + trailing text', () => {
  const r = w('friday at 5 pm send quote');
  assert.equal(fmt(r.ts), 'Fri 5:00 PM');
  assert.equal(r.used, 4);
});
test('when: "at" without time is not consumed', () => assert.equal(w('tomorrow at home').used, 1));
test('when: none', () => assert.equal(w('send quote'), null));

// Every bot test runs against SQLite (server) and the in-memory store (browser demo) to keep them identical.
for (const [label, open] of [['sqlite', () => openStore(':memory:')], ['memory', () => openMemStore()]]) {
const test = (name, fn) => require('node:test')(`[${label}] ${name}`, fn);
function setup() {
  let t = NOW;
  const store = open();
  store.addTeam('919800000001', 'Asha', t);
  store.addTeam('919800000002', 'Ravi', t);
  const bot = createBot({ store, now: () => t, offsetMin: OFF, joinCode: 'sesame' });
  const say = (from, text) => bot.handle(from, text).replies.join('\n');
  return { store, bot, say, advance: (ms) => { t += ms; }, A: '919800000001', R: '919800000002' };
}

test('add parses name, phone, note', () => {
  const { say, store, A } = setup();
  say(A, 'add Priya Shah 98765 43210 wants 50 candles');
  const c = store.contactByPhone('919876543210');
  assert.equal(c.name, 'Priya Shah');
  assert.match(store.events(c.id)[0].text, /wants 50 candles/);
});

test('add without phone', () => {
  const { say, store, A } = setup();
  say(A, 'add Walk-in Mehta - asked about gifting');
  assert.equal(store.allContacts()[0].name, 'Walk-in Mehta');
});

test('duplicate phone does not duplicate contact', () => {
  const { say, store, A } = setup();
  say(A, 'add Priya 9876543210');
  say(A, 'add Priya S 9876543210 again');
  assert.equal(store.allContacts().length, 1);
});

test('remind + nudge fires at due time to owner only', () => {
  const { say, bot, advance, A } = setup();
  say(A, 'add Priya 9876543210');
  assert.match(say(A, 'remind Priya in 1 hour send quote'), /Got it/);
  assert.equal(bot.dueNudges().length, 0);
  advance(61 * 60e3);
  const n = bot.dueNudges();
  assert.equal(n.length, 1);
  assert.equal(n[0].to, A);
  assert.match(n[0].text, /send quote/);
});

test('done closes follow-ups', () => {
  const { say, bot, advance, A } = setup();
  say(A, 'add Priya 9876543210'); say(A, 'remind Priya in 1 hour');
  say(A, 'done Priya spoke, she will pay friday');
  advance(2 * 3600e3);
  assert.equal(bot.dueNudges().length, 0);
});

test('won with amount, lost with reason', () => {
  const { say, store, A } = setup();
  say(A, 'add Priya 9876543210'); say(A, 'add Raj 9123456789');
  say(A, 'won Priya ₹12,500');
  say(A, 'lost Raj too expensive');
  assert.equal(store.contactByPhone('919876543210').stage, 'won');
  assert.equal(store.contactByPhone('919876543210').value, 12500);
  assert.equal(store.contactByPhone('919123456789').stage, 'lost');
  assert.match(say(A, 'won Priya 3k'), /3,000/);
});

test('free text starting with a contact becomes a note', () => {
  const { say, store, A } = setup();
  say(A, 'add Priya Shah 9876543210');
  assert.match(say(A, 'Priya called, wants blue'), /Noted/);
  assert.equal(store.events(1)[0].text, 'called, wants blue');
});

test('ambiguous names ask which one', () => {
  const { say, A } = setup();
  say(A, 'add Priya Shah 9876543210'); say(A, 'add Priya Nair 9123456789');
  assert.match(say(A, 'note Priya hello'), /Which one/);
  assert.match(say(A, 'note Priya Nair hello'), /Noted/);
});

test('stranger becomes a lead and the whole team is notified', () => {
  const { bot, store } = setup();
  const r = bot.handle('919555000111', 'Hi, price of gift hamper?', 'Meera');
  assert.equal(store.contactByPhone('919555000111').name, 'Meera');
  assert.equal(r.notify.length, 2);
  assert.match(r.notify[0].text, /New lead/);
  assert.equal(store.events(1)[0].kind, 'inbound');
});

test('join code adds teammate; wrong code is just a lead', () => {
  const { bot, store } = setup();
  bot.handle('919700000009', 'join sesame Kiran');
  assert.equal(store.teamMember('919700000009').name, 'Kiran');
  const r = bot.handle('919700000008', 'join wrong');
  assert.equal(store.teamMember('919700000008'), undefined);
  assert.ok(r.notify.length);
});

test('today lists overdue and today; digest includes cold leads', () => {
  const { say, bot, advance, store, A } = setup();
  say(A, 'add Priya 9876543210'); say(A, 'move Priya quoted');
  say(A, 'remind Priya in 30 min call');
  advance(26 * 3600e3);
  assert.match(say(A, 'today'), /Overdue/);
  say(A, 'add Raj 9123456789'); say(A, 'move Raj talking');
  advance(5 * 86400e3);
  assert.match(bot.digest(store.teamMember(A)), /Going cold/);
});

test('typo suggests the closest command', () => {
  const { say, A } = setup();
  say(A, 'add Priya 9876543210');
  assert.match(say(A, 'remnd Priya tomorrow'), /Did you mean \*remind\*/);
});

test('reschedule makes a delivered reminder fire again; completed list', () => {
  const { say, bot, store, advance, A, R } = setup();
  say(A, 'add Priya 9876543210'); say(A, 'remind Priya in 1 hour call');
  advance(61 * 60e3);
  const [n] = bot.dueNudges(); store.markNotified(n.id);
  assert.equal(bot.dueNudges().length, 0);
  store.rescheduleReminder(n.id, store.openReminders(1)[0].due + 3600e3, null, R);
  advance(61 * 60e3);
  const again = bot.dueNudges();
  assert.equal(again.length, 1);
  assert.equal(again[0].to, R);
  assert.match(again[0].text, /call/);
  store.completeReminder(n.id);
  assert.equal(store.completedReminders()[0].cname, 'Priya');
  store.setOwner(1, R);
  assert.equal(store.contactById(1).owner, R);
});

test('help and unknown', () => {
  const { say, A } = setup();
  assert.match(say(A, 'hi'), /pocket CRM/);
  assert.match(say(A, 'asdf qwer'), /not sure/);
});

}
