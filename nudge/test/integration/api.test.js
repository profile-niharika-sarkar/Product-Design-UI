/** Runs the real API against local Supabase (`npm run db:start` first). Only Meta's WhatsApp server is faked. */
import { beforeAll, describe, expect, it } from 'vitest';
import { createHmac, randomUUID } from 'node:crypto';
import { loadEnv } from 'vite';
import { createClient } from '@supabase/supabase-js';
import { createApp } from '../../server/app.js';
import { readEnv } from '../../server/env.js';

const base = readEnv({ ...loadEnv('test', process.cwd(), ''), ...process.env, SITE_URL: 'http://localhost:5173', CRON_SECRET: 'cron' });
if (!/127\.0\.0\.1|localhost/.test(base.supabaseUrl)) throw new Error('These tests write data. Point SUPABASE_URL at a local Supabase.');
const app = createApp({ env: base });
const run = randomUUID().slice(0, 8);

/** A tiny browser: keeps cookies, sends JSON. */
function browser(target = app) {
  const jar = {};
  const call = async (method, path, body, headers = {}) => {
    const res = await target.handle(new Request('http://localhost:5173' + path, { method, headers: { 'x-requested-with': 'nudge', cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '), ...headers }, body: body && JSON.stringify(body) }));
    for (const c of res.headers.getSetCookie()) { const [, k, v] = /^([^=]+)=([^;]*)/.exec(c); if (v) jar[k] = v; else delete jar[k]; expect(c).toContain('HttpOnly'); }
    return { status: res.status, body: await res.json().catch(() => null), version: Number(res.headers.get('x-nudge-version')) };
  };
  return { jar, call, get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
const signUp = async (name, target) => { const b = browser(target); b.email = `${name}-${run}@example.com`; const r = await b.post('/api/auth/sign-up', { email: b.email, password: 'correct horse' }); expect(r.body).toEqual({ ok: true }); return b; };
const setup = async (name, extra = {}) => { const b = await signUp(name); const r = await b.post('/api/workspace', { business: name + ' Ltd', name, timezone: 'Asia/Kolkata', ...extra }); expect(r.body).toEqual({ ok: true }); b.session = (await b.get('/api/session')).body; return b; };
const leads = async b => (await b.get('/api/board?limits=' + encodeURIComponent('{"new":500}'))).body.columns.flatMap(c => c.items);

describe('sign-in', () => {
  it('needs an account, the right password and the CSRF header', async () => {
    const b = browser();
    expect((await b.get('/api/session')).body).toEqual({ configured: true, user: null });
    expect((await b.get('/api/kpis')).status).toBe(401);
    await signUp('auth');
    expect((await b.post('/api/auth/sign-in', { email: `auth-${run}@example.com`, password: 'wrong wrong' })).status).toBe(422);
    expect((await b.call('POST', '/api/auth/sign-in', {}, { 'x-requested-with': '' })).status).toBe(403);
    expect((await b.post('/api/auth/sign-in', { email: `auth-${run}@example.com`, password: 'correct horse' })).status).toBe(200);
    expect((await b.get('/api/session')).body.workspace).toBe(null);
    expect((await b.get('/api/kpis')).status).toBe(409);
    delete b.jar.nudge_at;                                        // expired access token → refreshed silently
    expect((await b.get('/api/session')).body.user.email).toBe(`auth-${run}@example.com`);
    expect(b.jar.nudge_at).toBeTruthy();
    await b.post('/api/auth/sign-out');
    expect(b.jar).toEqual({});
  });
  it('resets a password from the emailed link', async () => {
    const b = await signUp('reset'), other = browser();
    await other.post('/api/auth/forgot', { email: b.email });
    let id = null;
    for (let i = 0; i < 20 && !id; i++) { await new Promise(r => setTimeout(r, 250)); id = (await (await fetch('http://127.0.0.1:54324/api/v1/search?query=' + encodeURIComponent('to:' + b.email))).json()).messages[0]?.ID; }
    const link = /href="([^"]+)"/.exec((await (await fetch('http://127.0.0.1:54324/api/v1/message/' + id)).json()).HTML)[1].replace(/&amp;/g, '&');
    const back = new URL((await fetch(link, { redirect: 'manual' })).headers.get('location'));
    expect(back.origin + back.pathname).toBe('http://localhost:5173/app');
    const h = new URLSearchParams(back.hash.slice(1)); expect(h.get('type')).toBe('recovery');
    expect((await other.post('/api/auth/exchange', { access_token: h.get('access_token'), refresh_token: h.get('refresh_token') })).status).toBe(200);
    expect((await other.post('/api/auth/password', { password: 'brand new pass' })).body).toEqual({ ok: true });
    expect((await browser().post('/api/auth/sign-in', { email: b.email, password: 'brand new pass' })).status).toBe(200);
    expect((await browser().post('/api/auth/sign-in', { email: b.email, password: 'correct horse' })).status).toBe(422);
  });
});

describe('workspace', () => {
  let a, b;
  beforeAll(async () => { [a, b] = await Promise.all([setup('Asha', { sample: true, phone: '98765 43210' }), setup('Bina')]); });

  it('starts with sample leads when asked', async () => {
    expect((await leads(a)).length).toBeGreaterThanOrEqual(5); expect(await leads(b)).toEqual([]);
    const s = a.session; expect(s.actor.role).toBe('owner'); expect(s.actor.phone).toBe('+919876543210'); expect(s.config.workspaceName).toBe('Asha Ltd');
  });
  it('keeps workspaces apart', async () => {
    const lead = (await leads(a))[0];
    expect((await b.get('/api/leads/' + lead.id)).status).toBe(404);
    expect((await b.call('DELETE', '/api/leads/' + lead.id)).status).toBe(404);
    expect((await b.get('/api/threads/actor:' + a.session.actor.id)).status).toBe(403);
    expect((await b.call('PATCH', '/api/team/' + a.session.actor.id, { name: 'x' })).status).toBe(404);
  });
  it('blocks direct database access, even with a real user token', async () => {
    const sb = createClient(base.supabaseUrl, base.publishableKey);
    await sb.auth.signInWithPassword({ email: a.email, password: 'correct horse' });
    for (const t of ['workspaces', 'members', 'leads', 'reminders', 'events', 'messages', 'outbox', 'undo_stacks', 'deliveries', 'inbound_messages']) { const r = await sb.from(t).select('*'); expect(r.error, t).toBeTruthy(); }
    for (const [f, args] of [['load_for_user', { p_user: a.session.actor.id }], ['workspaces_due', {}], ['commit_workspace', { p_workspace: a.session.workspace.id, p_expected: 1, p_changes: {} }], ['housekeeping', {}]]) expect((await sb.rpc(f, args)).error, f).toBeTruthy();
  });
  it('loses nothing when many people save at once, across servers', async () => {
    const twin = createApp({ env: base }), c = browser(twin); Object.assign(c.jar, b.jar);
    const add = (who, i) => who.post('/api/leads', { name: 'Rush ' + i });
    const rs = await Promise.all(Array.from({ length: 6 }, (_, i) => add(i % 2 ? b : c, i)));
    const saved = rs.filter(r => r.status === 200).length;
    expect(rs.every(r => r.status === 200 || r.status === 409)).toBe(true);
    expect(saved).toBeGreaterThanOrEqual(5); expect((await leads(b)).length).toBe(saved); expect((await leads(c)).length).toBe(saved);
  });
  it('undoes a change made on another server', async () => {
    const twin = browser(createApp({ env: base })); Object.assign(twin.jar, b.jar);
    const { body } = await b.post('/api/bot/messages', { text: 'add Farah Khan 98111 22233 40k corporate gifts' });
    expect(body.replies[0].card.title).toBe('Lead added');
    await b.post(`/api/leads/${body.replies[0].leadId}/stage`, { stage: 'won', value: 38000 });
    expect((await twin.post('/api/undo')).status).toBe(200);
    expect((await twin.get('/api/leads/' + body.replies[0].leadId)).body.contact.stage).toBe('new');
  });
  it('stores the awkward text people paste', async () => {
    const id = (await leads(b))[0].id, note = 'x'.repeat(999) + '😀 \u0000 end';
    expect((await b.post(`/api/leads/${id}/notes`, { text: note })).status).toBe(200);
    expect((await b.get('/api/leads/' + id)).body.events[0].text.length).toBe(1000);
  });
  it('reads "fri 4pm" in the workspace time zone', async () => {
    await b.post('/api/bot/messages', { text: 'remind Farah tomorrow 4pm call' });
    const id = (await leads(b)).find(l => l.name === 'Farah Khan').id, at = (await b.get('/api/leads/' + id)).body.reminders[0].at;
    expect(new Date(at).toISOString()).toMatch(/T10:30:00/);
  });
  it('answers many reads in one request and refuses writes there', async () => {
    const r = (await a.post('/api/batch', { ops: [{ op: 'kpis' }, { op: 'config' }, { op: 'deleteLead', args: { id: 'x' } }] })).body.results;
    expect(r[0].data.openCount).toBeGreaterThan(0); expect(r[1].data.workspaceName).toBe('Asha Ltd'); expect(r[2].error.code).toBe('VALIDATION');
  });
  it('restores a backup into another workspace, with the new owner', async () => {
    const { backup } = (await a.get('/api/backup')).body, n = backup.data.contacts.length;
    expect((await b.post('/api/restore', { backup })).body).toEqual({ contacts: n });
    expect((await leads(b)).every(l => l.ownerId === b.session.actor.id)).toBe(true);
    expect((await b.get('/api/team')).body.map(t => t.name)).toEqual(['Bina']);
    expect((await b.post('/api/restore', { backup: { app: 'nudge', schema: 1, data: { contacts: [{ id: 'z' }] } } })).status).toBe(422);
    expect((await leads(b)).length).toBeGreaterThan(0);
  });
});

describe('team', () => {
  it('invites, limits members, protects the last owner, and hands leads over', async () => {
    const o = await setup('Olga'), m = await signUp('max'), { code } = (await o.get('/api/team/invite')).body;
    expect((await m.post('/api/workspace/join', { code: 'nope', name: 'Max' })).status).toBe(422);
    expect((await m.post('/api/workspace/join', { code, name: 'Max', phone: '90000 11111' })).status).toBe(200);
    const lead = (await m.post('/api/leads', { name: 'Kiran' })).body.contact, mid = (await m.get('/api/session')).body.actor.id;
    expect((await m.call('DELETE', '/api/leads/' + lead.id)).status).toBe(403);
    expect((await m.call('PUT', '/api/config', { config: { coldDays: 2 } })).status).toBe(403);
    expect((await m.get('/api/team/invite')).status).toBe(403);
    expect((await m.call('PATCH', '/api/team/' + mid, { role: 'owner' })).status).toBe(403);
    expect((await m.post('/api/workspace', { business: 'Two', name: 'Max' })).status).toBe(409);
    expect((await o.call('PATCH', '/api/team/' + o.session.actor.id, { role: 'member' })).status).toBe(422);
    expect((await o.call('PATCH', '/api/team/' + o.session.actor.id, { phone: '90000 11111' })).status).toBe(409);
    const next = (await o.post('/api/team/invite')).body.code; expect(next).not.toBe(code);
    expect((await o.call('DELETE', '/api/team/' + mid)).status).toBe(200);
    expect((await m.get('/api/kpis')).status).toBe(409);
    expect((await leads(o))[0].ownerId).toBe(o.session.actor.id);
    expect((await o.call('DELETE', '/api/team/' + o.session.actor.id)).status).toBe(422);
  });
});

describe('WhatsApp and the schedule', () => {
  let o, live, sent, down = false;
  const admin = createClient(base.supabaseUrl, base.secretKey, { auth: { persistSession: false } });
  const receive = (from, text, id = randomUUID(), sig) => {
    const raw = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: '55' }, contacts: [{ wa_id: from, profile: { name: 'Tara Singh' } }], messages: [{ id, from, type: 'text', text: { body: text } }] } }] }] });
    return live.handle(new Request('http://x/api/webhooks/whatsapp', { method: 'POST', body: raw, headers: { 'x-hub-signature-256': sig || 'sha256=' + createHmac('sha256', 'shh').update(raw).digest('hex') } }));
  };
  const cron = (secret = 'cron') => live.handle(new Request('http://x/api/cron', { headers: { authorization: 'Bearer ' + secret } }));
  beforeAll(async () => {
    o = await setup('Omar', { phone: '91234 56789' }); sent = [];
    live = createApp({
      env: { ...base, whatsapp: { token: 't', phoneNumberId: '55', appSecret: 'shh', verifyToken: 'vt', workspaceId: o.session.workspace.id, template: '', templateLang: 'en', graphUrl: 'https://graph.example' } },
      fetchImpl: async (_, r) => { if (down) return Response.json({ error: { message: 'down' } }, { status: 503 }); const m = JSON.parse(r.body); sent.push([m.to, m.text.body]); return Response.json({ messages: [{ id: 'wamid.' + sent.length }] }); },
    });
    await admin.from('workspaces').update({ last_digest: null }).eq('id', o.session.workspace.id);
  });
  it('verifies the webhook and its signatures', async () => {
    const ok = await live.handle(new Request('http://x/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=vt&hub.challenge=42')); expect(await ok.text()).toBe('42');
    expect((await live.handle(new Request('http://x/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=no&hub.challenge=42'))).status).toBe(403);
    expect((await receive('919812300456', 'hi', 'x', 'sha256=bad')).status).toBe(403);
  });
  it('turns a customer message into a lead once, replies, and alerts the owner', async () => {
    const id = randomUUID();
    expect((await receive('919812300456', 'Do you deliver to Pune?', id)).status).toBe(200);
    expect((await receive('919812300456', 'Do you deliver to Pune?', id)).status).toBe(200);     // redelivered
    const l = await leads(o); expect(l.map(x => [x.name, x.source])).toEqual([['Tara Singh', 'WhatsApp']]);
    expect(sent.filter(([to]) => to === '919812300456').length).toBe(1); expect(sent.filter(([to, t]) => to === '911234567890' || (to === '919123456789' && t.includes('New WhatsApp lead'))).length).toBe(1);
    expect((await o.get('/api/outbox')).body.items.find(i => i.kind === 'auto-reply').status).toBe('sent');
  });
  it('reads a teammate’s message as a command and answers on WhatsApp', async () => {
    sent.length = 0; await receive('919123456789', 'move Tara quoted');
    expect(sent).toEqual([['919123456789', expect.stringContaining('Stage updated')]]); expect((await leads(o))[0].stage).toBe('quoted');
  });
  it('sends due follow-ups on schedule, and retries when WhatsApp is down', async () => {
    expect((await cron('wrong')).status).toBe(401);
    await cron(); const id = (await leads(o))[0].id;
    await o.post(`/api/leads/${id}/reminders`, { at: Date.now() + 5000, text: 'send quote' });
    await admin.from('reminders').update({ at: new Date(Date.now() - 1000).toISOString() }).eq('contact_id', id);
    await admin.from('workspaces').update({ version: 1000 }).eq('id', o.session.workspace.id);    // direct edits bypass the version counter
    sent.length = 0; down = true; expect((await cron()).status).toBe(200); expect(sent).toEqual([]);
    const item = async () => (await o.get('/api/outbox')).body.items.find(i => i.kind === 'reminder');
    expect((await item()).status).toBe('queued');
    down = false; await admin.from('deliveries').update({ next_attempt_at: new Date(0).toISOString() }).eq('workspace_id', o.session.workspace.id).eq('status', 'queued');
    await cron(); expect(sent.filter(([, t]) => t.includes('send quote')).length).toBe(1); expect((await item()).status).toBe('sent');
    await cron(); expect(sent.filter(([, t]) => t.includes('send quote')).length).toBe(1);
  });
  it('never sends real messages for the test customer', async () => {
    const b = browser(live); Object.assign(b.jar, o.jar); sent.length = 0;
    expect((await b.post('/api/simulate/inbound', { phone: '+919000000000', name: 'Test customer', text: 'hello' })).status).toBe(200);
    expect(sent).toEqual([]); expect((await b.get('/api/outbox')).body.items[0].status).toBe('simulated');
  });
});

describe('public enquiry form', () => {
  it('saves a lead without sign-in, merges repeats and limits one sender', async () => {
    const owner = await setup('Enq');
    const workspaceId = (await owner.get('/api/team/invite')).body.workspaceId;
    const form = createApp({ env: { ...base, enquiry: { workspaceId, whatsappNumber: '' } } });
    const visitor = browser(form), ip = { 'x-forwarded-for': `10.0.0.${Math.floor(Math.random() * 250)}-${run}` };
    const body = { name: 'Test Visitor', phone: '+91 90000 00002', email: 'v@example.com', service: 'website', budget: 'Not sure yet', start: 'Just exploring', channel: 'Email', requirements: 'A made-up requirement.', consent: true, privacy: true };
    const send = () => visitor.call('POST', '/api/enquiry', body, ip);
    for (let i = 0; i < 5; i++) expect((await send()).body.reference).toMatch(/^NDG-/);
    expect((await send()).status).toBe(429);
    expect((await leads(owner)).filter(l => l.phone === '+919000000002')).toHaveLength(1);
  });
});
