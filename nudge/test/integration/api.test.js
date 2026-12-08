// HTTP-level tests: authentication, server-side authorization, CSRF, undo, webhook signature, persistence.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../../src/server/server.js';

const A = '919800000001', R = '919800000002';
const quiet = { error() {}, warn() {}, log() {} };

async function boot(env = {}, file = ':memory:') {
  const app = createApp({ DB_FILE: file, TEAM: `${A}:Asha:owner,${R}:Ravi`, TZ_OFFSET_MIN: '330', JOIN_CODE: '', ...env }, { log: quiet });
  if (!app.store.passwordHash(A)) app.auth.setPassword(A, 'owner-pass-1'); // (setting a password signs out sessions)
  if (!app.store.passwordHash(R)) app.auth.setPassword(R, 'member-pass-1');
  await new Promise((r) => app.server.listen(0, r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const req = async (method, url, { body, cookie, token, csrf = true, raw, headers = {} } = {}) => {
    const h = { ...headers };
    if (body !== undefined) h['content-type'] = 'application/json';
    if (csrf) h['x-nudge'] = '1';
    if (cookie) h.cookie = cookie;
    if (token) h.authorization = `Bearer ${token}`;
    const res = await fetch(base + url, { method, headers: h, body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined), redirect: 'manual' });
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = text; }
    return { status: res.status, json, headers: res.headers };
  };
  const login = async (phone, password) => {
    const r = await req('POST', '/api/login', { body: { phone, password } });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    return r.headers.get('set-cookie').split(';')[0];
  };
  return { app, req, login, close: () => app.close() };
}

test('api: every data endpoint requires a session', async (t) => {
  const s = await boot(); t.after(s.close);
  for (const [m, u] of [['GET', '/api/kpis'], ['GET', '/api/board'], ['POST', '/api/leads'], ['GET', '/api/backup'], ['POST', '/api/undo']]) {
    assert.equal((await s.req(m, u, { body: m === 'POST' ? {} : undefined })).status, 401, u);
  }
  assert.equal((await s.req('GET', '/api/session')).json.actor, null);
});

test('api: login sets an HttpOnly SameSite cookie; wrong passwords and rate limit', async (t) => {
  const s = await boot(); t.after(s.close);
  const ok = await s.req('POST', '/api/login', { body: { phone: '+91 98000 00001', password: 'owner-pass-1' } });
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('set-cookie'), /nudge_session=.+HttpOnly; SameSite=Strict/);
  assert.equal(ok.json.actor.role, 'owner');
  assert.equal((await s.req('POST', '/api/login', { body: { phone: A, password: 'nope' } })).status, 401);
  assert.equal((await s.req('POST', '/api/login', { body: { phone: '919999999999', password: 'nope' } })).status, 401);
  assert.equal((await s.req('POST', '/api/login', { body: { phone: A, password: 'owner-pass-1' }, csrf: false })).status, 403);
  let last;
  for (let i = 0; i < 12; i++) last = await s.req('POST', '/api/login', { body: { phone: A, password: 'bad' } });
  assert.equal(last.status, 429);
});

test('api: authorization is enforced by the server, not the UI', async (t) => {
  const s = await boot(); t.after(s.close);
  const ravi = await s.login(R, 'member-pass-1');
  const asha = await s.login(A, 'owner-pass-1');
  const made = await s.req('POST', '/api/leads', { cookie: ravi, body: { name: 'Priya', phone: '98765 43210' } });
  assert.equal(made.status, 201);
  const id = made.json.contact.id;
  assert.equal((await s.req('DELETE', `/api/leads/${id}`, { cookie: ravi })).status, 403);
  assert.equal((await s.req('GET', '/api/backup', { cookie: ravi })).status, 403);
  assert.equal((await s.req('POST', '/api/restore', { cookie: ravi, body: {} })).status, 403);
  assert.equal((await s.req('PUT', '/api/settings', { cookie: ravi, body: { lostReasons: ['x'] } })).status, 403);
  assert.ok(!(await s.req('GET', '/api/settings', { cookie: ravi })).json.permissions.includes('lead.delete'));
  assert.equal((await s.req('POST', '/api/simulate', { cookie: ravi, body: { from: A, text: 'list' } })).status, 403, 'cannot impersonate the owner');
  assert.equal((await s.req('DELETE', `/api/leads/${id}`, { cookie: asha })).status, 200);
  assert.equal((await s.req('GET', `/api/leads/${id}`, { cookie: asha })).status, 404);
});

test('api: cookie writes need the CSRF header; bearer tokens do not', async (t) => {
  const s = await boot(); t.after(s.close);
  const cookie = await s.login(A, 'owner-pass-1');
  assert.equal((await s.req('POST', '/api/leads', { cookie, csrf: false, body: { name: 'X' } })).status, 403);
  const { json } = await s.req('POST', '/api/login', { body: { phone: A, password: 'owner-pass-1', wantToken: true } });
  assert.equal((await s.req('POST', '/api/leads', { token: json.token, csrf: false, body: { name: 'X' } })).status, 201);
});

test('api: validation errors map to 400/409 with readable messages', async (t) => {
  const s = await boot(); t.after(s.close);
  const c = await s.login(A, 'owner-pass-1');
  await s.req('POST', '/api/leads', { cookie: c, body: { name: 'Priya', phone: '9876543210' } });
  const dup = await s.req('POST', '/api/leads', { cookie: c, body: { name: 'Again', phone: '+919876543210' } });
  assert.equal(dup.status, 409);
  assert.match(dup.json.message, /Priya already has this number/);
  assert.equal((await s.req('POST', '/api/leads/1/stage', { cookie: c, body: { stage: 'flying' } })).status, 400);
  assert.equal((await s.req('POST', '/api/leads', { cookie: c, raw: '{bad', headers: { 'content-type': 'application/json' } })).status, 400);
  assert.equal((await s.req('GET', '/api/leads/1/stage', { cookie: c })).status, 405);
});

test('api: undo is per user and server-side', async (t) => {
  const s = await boot(); t.after(s.close);
  const c = await s.login(A, 'owner-pass-1');
  const { json } = await s.req('POST', '/api/leads', { cookie: c, body: { name: 'Priya' } });
  const id = json.contact.id;
  const won = await s.req('POST', `/api/leads/${id}/stage`, { cookie: c, body: { stage: 'won', value: 9000 } });
  assert.match(won.json.undoLabel, /Priya marked won/);
  const u = await s.req('POST', '/api/undo', { cookie: c });
  assert.equal(u.status, 200);
  assert.equal((await s.req('GET', `/api/leads/${id}`, { cookie: c })).json.stage, 'new');
  const ravi = await s.login(R, 'member-pass-1');
  assert.equal((await s.req('POST', '/api/undo', { cookie: ravi })).status, 404, "Ravi cannot undo Asha's work");
});

test('api: CSV export and backup → restore round trip', async (t) => {
  const s = await boot(); t.after(s.close);
  const c = await s.login(A, 'owner-pass-1');
  await s.req('POST', '/api/leads', { cookie: c, body: { name: 'Priya "P" Shah', phone: '9876543210' } });
  const csv = await s.req('GET', '/api/export.csv', { cookie: c });
  assert.match(csv.headers.get('content-type'), /text\/csv/);
  assert.match(csv.json, /"Priya ""P"" Shah","\+919876543210","New"/);
  const backup = (await s.req('GET', '/api/backup', { cookie: c })).json;
  await s.req('DELETE', '/api/leads/1', { cookie: c });
  assert.equal((await s.req('POST', '/api/restore', { cookie: c, body: backup })).status, 200);
  assert.equal((await s.req('GET', '/api/leads/1', { cookie: c })).json.name, 'Priya "P" Shah');
});

test('webhook: rejects bad signatures, processes good ones once', async (t) => {
  const s = await boot({ WA_APP_SECRET: 'shh' }); t.after(s.close);
  const payload = JSON.stringify({ entry: [{ changes: [{ value: { contacts: [{ wa_id: '919845012345', profile: { name: 'Kavya' } }], messages: [{ id: 'wamid.1', from: '919845012345', type: 'text', text: { body: 'Hi, custom orders?' } }] } }] }] });
  const sig = 'sha256=' + crypto.createHmac('sha256', 'shh').update(payload).digest('hex');
  assert.equal((await s.req('POST', '/webhook', { raw: payload, headers: { 'x-hub-signature-256': 'sha256=00' } })).status, 401);
  for (let i = 0; i < 2; i++) assert.equal((await s.req('POST', '/webhook', { raw: payload, headers: { 'x-hub-signature-256': sig } })).status, 200);
  await new Promise((r) => setTimeout(r, 50));
  const leads = s.app.store.allContacts();
  assert.equal(leads.length, 1);
  assert.equal(leads[0].source, 'whatsapp');
  assert.equal(s.app.store.events(leads[0].id).filter((e) => e.kind === 'inbound').length, 1, 'retries are de-duplicated');
  const v = await s.req('GET', '/webhook?hub.mode=subscribe&hub.verify_token=nudge-verify&hub.challenge=42');
  assert.equal(v.json, 42);
});

test('persistence: data, sessions and saved settings survive a restart', async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'nudge-')), 'n.db');
  let s = await boot({}, file);
  const c = await s.login(A, 'owner-pass-1');
  await s.req('POST', '/api/leads', { cookie: c, body: { name: 'Priya' } });
  await s.req('PUT', '/api/settings', { cookie: c, body: { lostReasons: ['Budget', 'Timing'] } });
  await s.close();
  s = await boot({}, file);
  try {
    assert.equal((await s.req('GET', '/api/board', { cookie: c })).json.columns[0].leads[0].name, 'Priya', 'session still valid');
    assert.deepEqual((await s.req('GET', '/api/settings', { cookie: c })).json.config.lostReasons, ['Budget', 'Timing']);
    await s.req('POST', '/api/logout', { cookie: c });
    assert.equal((await s.req('GET', '/api/kpis', { cookie: c })).status, 401);
  } finally { await s.close(); }
});

test('static: web app and core modules are served; server code and data are not', async (t) => {
  const s = await boot(); t.after(s.close);
  assert.equal((await s.req('GET', '/app')).status, 302);
  assert.equal((await s.req('GET', '/src/core/services.js')).status, 200);
  for (const u of ['/src/server/auth.js', '/src/data/sqlite.js', '/package.json', '/data/nudge.db', '/web/%2e%2e/package.json']) {
    assert.equal((await s.req('GET', u)).status, 404, u);
  }
});
