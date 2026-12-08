// End-to-end tests in a real browser (Playwright/Chromium):
//   1. the bundled single-file demo (demo/index.html, local adapter, opened from disk)
//   2. the hosted app (web/ served by the real server, remote adapter, real sign-in)
// Run: npm run test:e2e   (needs `npm run build:demo` first and Playwright with Chromium installed)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createApp } from '../../src/server/server.js';
import { seedDemo, DEMO_TEAM, DEMO_PASSWORD, DEMO_CONFIG } from '../../seed/demo.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('# Playwright is not installed: skipping end-to-end tests'); process.exit(0); }

const DEMO = pathToFileURL(path.join(ROOT, 'demo', 'index.html')).href;
let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser?.close(); });

async function page(t, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)|status of 40[13]/.test(m.text())) errors.push(m.text()); });
  t.after(async () => { await ctx.close(); assert.deepEqual(errors, [], 'no errors in the browser console'); });
  return p;
}
const kpi = (p, id) => p.textContent(`#${id} b`);
const send = async (p, text) => { await p.fill('#say', text); await p.press('#say', 'Enter'); };

test('demo: boots with seed data and the conversation that produced it', async (t) => {
  const p = await page(t);
  await p.goto(DEMO);
  await p.waitForSelector('.card');
  assert.equal(await p.locator('.card').count(), 9);
  assert.equal(await kpi(p, 'kpi-open'), '6');
  assert.ok(await p.locator('#msgs .m.me').count() > 5, 'seeded chat is visible');
  assert.match(await p.textContent('header'), /Lumen Crafts/);
});

test('demo: chat command shows what changed, updates the board, and undo reverts it', async (t) => {
  const p = await page(t);
  await p.goto(DEMO); await p.waitForSelector('.card');
  const before = await kpi(p, 'kpi-won');
  await send(p, 'won Priya 9500');
  await p.waitForSelector('.act h4:has-text("Moved to Won")');
  await p.waitForFunction((b) => document.querySelector('#kpi-won b').textContent !== b, before);
  await p.click('.act [data-undo]');
  await p.waitForSelector('.m.sys:has-text("Undone")');
  assert.equal(await kpi(p, 'kpi-won'), before);
  assert.match(await p.textContent('.act h4'), /undone/);
});

test('demo: permissions follow the role (member cannot delete; owner can, with undo)', async (t) => {
  const p = await page(t);
  await p.goto(DEMO); await p.waitForSelector('.card');
  await p.click('[data-who="919800000002"]'); // Ravi, member
  await p.waitForSelector('.role.mem');
  await p.click('.card [data-menu]');
  assert.match(await p.textContent('#menu [data-m="del"]'), /owner only/);
  await p.keyboard.press('Escape');
  await p.click('[data-who="919800000001"]'); // Asha, owner
  await p.waitForSelector('.role:not(.mem)');
  const n = await p.locator('.card').count();
  await p.click('.card [data-menu]');
  await p.click('#menu [data-m="del"]');
  await p.click('#dlgA .warn');
  await p.waitForFunction((x) => document.querySelectorAll('.card').length === x - 1, n);
  await p.click('#toastB'); // Undo
  await p.waitForFunction((x) => document.querySelectorAll('.card').length === x, n);
});

test('demo: drag a card to another stage', async (t) => {
  const p = await page(t);
  await p.goto(DEMO); await p.waitForSelector('.card');
  const name = await p.textContent('[data-col="new"] .card .nm');
  await p.dragAndDrop('[data-col="new"] .card', '[data-col="talking"]');
  await p.waitForSelector(`[data-col="talking"] .card:has-text("${name}")`);
});

test('demo: add a lead from the board, blocking duplicates by number', async (t) => {
  const p = await page(t);
  await p.goto(DEMO); await p.waitForSelector('.card');
  await p.click('#addT');
  await p.fill('#aName', 'Priya Again'); await p.fill('#aPhone', '98765 43210');
  await p.waitForSelector('#dupe.block');
  await p.fill('#aName', 'Anita Desai'); await p.fill('#aPhone', '98111 00000');
  await p.waitForFunction(() => document.querySelector('#dupe')?.classList.contains('hide') || !document.querySelector('#dupe.block'));
  await p.click('#addF button.p');
  await p.waitForSelector('#drawer.open #dTitle:has-text("Anita Desai")');
  assert.equal(await p.locator('.card').count(), 10);
});

test('demo: clock controls deliver reminders into the right phone and the outbox', async (t) => {
  const p = await page(t);
  await p.goto(DEMO); await p.waitForSelector('.card');
  await p.click('#tab-outbox');
  const sent = Number(await p.textContent('#tab-outbox i'));
  await p.click('#nextN');
  await p.waitForFunction((n) => Number(document.querySelector('#tab-outbox i').textContent) > n, sent);
  assert.match(await p.textContent('#toastT'), /reminder for .+ sent to/);
  assert.ok(await p.locator('.ahead').isVisible());
});

test('demo: settings are configurable and survive a reload', async (t) => {
  const p = await page(t);
  await p.goto(DEMO); await p.waitForSelector('.card');
  await p.click('#setB');
  await p.fill('input[name="digest.staleDays"]', '5');
  await p.fill('textarea[name="lostReasons"]', 'Budget\nTiming');
  await p.click('#dlgA .p');
  await p.waitForSelector('#kpi-cold small:has-text("5+ days")');
  await p.reload(); await p.waitForSelector('.card');
  assert.match(await p.textContent('#kpi-cold small'), /5\+ days/);
  await p.click('[data-col="quoted"] .card .nm');
  await p.click('#drawer [data-stage="lost"]');
  assert.deepEqual(await p.locator('#lostF [data-reason]').allTextContents(), ['Budget', 'Timing']);
});

test('demo: phone layout switches between chat and workspace', async (t) => {
  const p = await page(t, { viewport: { width: 390, height: 844 } });
  await p.goto(DEMO); await p.waitForSelector('#say');
  assert.ok(await p.isVisible('#chatcol'));
  assert.ok(!(await p.isVisible('#work')));
  await p.click('.switch [data-view="work"]');
  assert.ok(await p.isVisible('#work'));
  assert.ok(await p.isVisible('.stagebar'));
});

// ---------- hosted app against the real server ----------
async function server(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nudge-e2e-'));
  const app = createApp({ DB_FILE: path.join(dir, 'n.db'), TZ_OFFSET_MIN: '330', DEMO: '1' }, { log: { error() {} } });
  app.services.updateConfig({ role: 'owner', phone: 'x', name: 'x' }, DEMO_CONFIG);
  await seedDemo({ store: app.store, bot: app.bot, scheduler: app.scheduler, clock: app.clock, offsetMin: 330, send: (to, x, k) => app.wa.send(to, x, k) });
  for (const m of DEMO_TEAM) app.auth.setPassword(m.phone, DEMO_PASSWORD);
  await new Promise((r) => app.server.listen(0, r));
  t.after(() => app.close());
  return `http://127.0.0.1:${app.server.address().port}`;
}
async function signIn(p, phone, password) {
  await p.fill('#lPhone', phone); await p.fill('#lPass', password); await p.click('#loginF button');
}

test('hosted: sign-in is required and checked by the server', async (t) => {
  const base = await server(t), p = await page(t);
  await p.goto(base + '/app');
  await p.waitForSelector('#loginF');
  await signIn(p, '98000 00001', 'wrong-password');
  await p.waitForSelector('#lErr:not(.hide)');
  await signIn(p, '98000 00001', DEMO_PASSWORD);
  await p.waitForSelector('.card');
  assert.equal(await p.locator('.card').count(), 9);
  await p.click('#outB');
  await p.waitForSelector('#loginF');
});

test('hosted: a member works leads but the server refuses owner-only actions', async (t) => {
  const base = await server(t), p = await page(t);
  await p.goto(base + '/app');
  await p.waitForSelector('#loginF');
  await signIn(p, '9800000002', DEMO_PASSWORD);
  await p.waitForSelector('.card');
  await send(p, 'note Priya called back, ready to order');
  await p.waitForSelector('.act h4:has-text("Note saved")');
  assert.ok(await p.isDisabled('#drawer #delC').catch(() => true));
  const status = await p.evaluate(async () => (await fetch('/api/leads/1', { method: 'DELETE', headers: { 'X-Nudge': '1' } })).status);
  assert.equal(status, 403, 'forcing the request from the browser does not help');
});
