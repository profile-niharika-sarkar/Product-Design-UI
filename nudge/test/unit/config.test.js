import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, mergeConfig } from '../../src/core/config.js';
import { can } from '../../src/core/permissions.js';
import { scoreLead } from '../../src/core/scoring.js';
import { normPhone, fmtPhone, money, parseAmount } from '../../src/core/format.js';

const NOW = Date.UTC(2026, 11, 7, 12);
const cfg = mergeConfig(DEFAULT_CONFIG);

test('config: merge replaces arrays, merges objects, validates', () => {
  const c = mergeConfig(DEFAULT_CONFIG, { business: { name: 'Lumen' }, lostReasons: ['A'] });
  assert.equal(c.business.name, 'Lumen');
  assert.equal(c.business.currency, 'INR');
  assert.deepEqual(c.lostReasons, ['A']);
  assert.throws(() => mergeConfig(DEFAULT_CONFIG, { stages: [{ id: 'a', label: 'A', open: true }, { id: 'won', label: 'W' }, { id: 'x', label: 'X' }] }), /won.*lost/);
  assert.throws(() => mergeConfig(DEFAULT_CONFIG, { digest: { hour: 30 } }), /Digest hour/);
  assert.throws(() => mergeConfig(DEFAULT_CONFIG, { roles: { owner: ['read'] } }), /owner role/);
  assert.throws(() => mergeConfig(DEFAULT_CONFIG, { roles: { member: ['fly'] } }), /Unknown permission/);
  assert.ok(Object.isFrozen(DEFAULT_CONFIG));
});

test('permissions come from config roles', () => {
  assert.ok(can(cfg, { role: 'owner' }, 'lead.delete'));
  assert.ok(!can(cfg, { role: 'member' }, 'lead.delete'));
  assert.ok(can(cfg, { role: 'member' }, 'lead.note'));
  assert.ok(!can(cfg, { role: 'stranger' }, 'read'));
  assert.ok(!can(cfg, null, 'read'));
});

test('scoring: stage base, recency, follow-ups, source and thresholds from config', () => {
  const base = { stage: 'quoted', last_touch: NOW - 3600e3, source: 'team', next_due: NOW - 1 };
  const s = scoreLead(cfg, base, NOW);
  assert.equal(s.n, 62 + 12 + 12);
  assert.equal(s.label, 'Hot');
  assert.ok(s.why.includes('follow-up overdue'));
  assert.equal(scoreLead(cfg, { ...base, stage: 'won' }, NOW), null);
  const quiet = scoreLead(cfg, { ...base, last_touch: NOW - 10 * 864e5, next_due: null }, NOW);
  assert.equal(quiet.n, 62 - 25 - 8);
  assert.equal(quiet.label, 'Cool');
  const strict = mergeConfig(DEFAULT_CONFIG, { scoring: { hot: 95, warm: 90 } });
  assert.equal(scoreLead(strict, base, NOW).label, 'Cool');
});

test('format: phones and money follow business config', () => {
  assert.equal(normPhone(cfg, '098765 43210'), '919876543210');
  assert.equal(normPhone(cfg, '12'), null);
  assert.equal(fmtPhone(cfg, '919876543210'), '+91 98765 43210');
  assert.equal(money(cfg, 12500), '₹12,500');
  const us = mergeConfig(DEFAULT_CONFIG, { business: { currency: 'USD', locale: 'en-US', countryCode: '1' } });
  assert.equal(money(us, 12500), '$12,500');
  assert.equal(normPhone(us, '415 555 0100'), '14155550100');
  assert.equal(parseAmount('₹12,500 cash').value, 12500);
  assert.equal(parseAmount('3k').value, 3000);
});
