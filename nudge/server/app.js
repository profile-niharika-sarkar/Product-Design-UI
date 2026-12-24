/** The Nudge API: one fetch-style handler, used by the Vercel function, the dev server and the tests. */
import { createClient } from '@supabase/supabase-js';
import Ops from '../src/core/operations.js';
import E from '../src/core/errors.js';
import F from '../src/core/format.js';
import C from '../src/core/config.js';
import W from '../src/core/when.js';
import { readEnv } from './env.js';
import { createAuth } from './auth.js';
import { createWhatsApp, safeEqual } from './whatsapp.js';
import { createWorkspaces } from './workspace.js';
import { readArgs } from './args.js';
import { normaliseBackup } from './restore.js';
import { createEnquiries } from './enquiry.js';

const MAX_BODY = 4_000_000;
const SERVER_ONLY = new Set(['session', 'clock']);

export function createApp({ env = readEnv(), fetchImpl } = {}) {
  let client = null;
  const db = () => client ||= createClient(env.supabaseUrl, env.secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const auth = createAuth(env), whatsapp = createWhatsApp(env.whatsapp, fetchImpl);
  const workspaces = createWorkspaces({ db, whatsapp });
  const enquiries = createEnquiries({ env, db, workspaces });

  /* ── CRM operations ── */
  const isOwner = run => run.engine.services.actor(run.actorId).role === 'owner';
  const OPS = {
    stats: run => ({ ...run.store.stats(), adapter: 'Supabase', clockOffset: 0 }),
    tick: run => run.engine.scheduler.tick(),
    /** "Test customer" in the chat simulator. Creates a real lead, but never sends a real WhatsApp message. */
    inbound: (run, a) => {
      run.engine.perms.assertCan(run.engine.services.actor(run.actorId), 'lead.create');
      run.send = 'none';
      if (!F.normPhone(a.phone, run.store.meta('config').countryCode)) throw E.validation('A valid WhatsApp number is required.', { field: 'phone' });
      run.engine.deliver('cust:' + a.phone, a.text, { name: a.name });
      return { ok: true };
    },
    restore: (run, a) => {
      const { services, scheduler } = run.engine, team = run.store.meta('team');
      services.actor(run.actorId);
      run.replace = true; run.send = 'none';
      const r = services.restore(run.actorId, { backup: normaliseBackup(a.backup, team, run.actorId) });
      run.store.setMeta('config', C.validateConfig({ ...run.store.meta('config'), timezone: run.store.meta('config').timezone || W.getZone() }).value);
      scheduler.tick();
      return r;
    },
    reset: (run, { demo = false }) => {
      const { services, perms, scheduler } = run.engine, cfg = run.store.meta('config'), team = run.store.meta('team');
      perms.assertCan(services.actor(run.actorId), 'data.reset');
      run.replace = true; run.send = 'none';
      run.store.load({ meta: { team, config: demo ? C.validateConfig({ workspaceName: cfg.workspaceName, currency: cfg.currency, locale: cfg.locale, countryCode: cfg.countryCode, timezone: cfg.timezone }).value : cfg } });
      if (demo) return { report: run.engine.seed(who => who.startsWith('u_') ? run.actorId : who) };
      scheduler.tick();
      return { report: null };
    },
  };
  function perform(run, op, args) {
    if (op === 'thread' && args.threadId !== 'actor:' + run.actorId && !String(args.threadId).startsWith('cust:')) throw E.forbidden('thread', 'read someone else’s chat');
    const a = { ...args, actorId: run.actorId };
    if (op === 'bot' && !(a.text || '').trim()) throw E.validation('Message is empty.');
    return OPS[op] ? OPS[op](run, a) : run.engine.ops[op](a);
  }
  const needWorkspace = r => { if (!r) throw E.conflict('Set up your workspace first.', { setup: true }); return r; };
  async function requireUser(ctx) { const u = await auth.user(ctx); if (!u) throw E.unauthenticated(); return u; }
  async function runOp(ctx, op, raw) {
    const u = await requireUser(ctx), args = readArgs(op, raw);
    const r = needWorkspace(await workspaces.transact({ userId: u.id, full: op === 'backup' }, run => perform(run, op, args)));
    ctx.version = r.version;
    return r.result;
  }
  /** Many reads, one workspace load: the page asks for everything it shows in a single request. */
  async function batch(ctx, body) {
    const list = Array.isArray(body.ops) ? body.ops.slice(0, 30) : [], u = await requireUser(ctx);
    const r = needWorkspace(await workspaces.transact({ userId: u.id }, run => list.map(x => {
      try {
        const { op, args } = x || {};
        if (!Ops.READS.has(op) || op === 'backup' || SERVER_ONLY.has(op)) throw E.validation('Only reads can be batched.');
        return { data: perform(run, op, readArgs(op, args || {})) ?? null };
      } catch (e) { if (!E.isNudgeError(e)) throw e; return e.toJSON(); }
    })));
    ctx.version = r.version;
    return { results: r.result };
  }

  /* ── sign-in, workspace and team ── */
  async function session(ctx) {
    if (env.missing.length) return { configured: false, missing: env.missing };
    const u = await auth.user(ctx);
    if (!u) return { configured: true, user: null };
    const r = await workspaces.transact({ userId: u.id }, run => ({ actor: run.engine.services.actor(u.id), team: run.engine.services.team(), config: run.store.meta('config'), whatsapp: run.live }));
    if (r) ctx.version = r.version;
    return { configured: true, user: { id: u.id, email: u.email }, workspace: r && { id: r.id }, ...(r && r.result), customers: [] };
  }
  const personName = v => { const n = String(v || '').trim().replace(/\s+/g, ' ').slice(0, 80); if (!n) throw E.validation('Enter your name.', { field: 'name' }); return n; };
  const personPhone = (v, cc) => { if (!String(v || '').trim()) return null; const p = F.normPhone(v, cc); if (!p) throw E.validation(`"${String(v).slice(0, 40)}" doesn't look like a phone number.`, { field: 'phone' }); return p; };

  async function createWorkspace(ctx, b) {
    const u = await requireUser(ctx), countryCode = String(b.countryCode || '91');
    if (!String(b.business || '').trim()) throw E.validation('Enter your business name.', { field: 'business' });
    await workspaces.create({ userId: u.id, business: String(b.business).trim(), name: personName(b.name), phone: personPhone(b.phone, countryCode), currency: b.currency || 'INR', timezone: b.timezone || 'Asia/Kolkata', countryCode });
    if (b.sample) await workspaces.transact({ userId: u.id }, run => perform(run, 'reset', { demo: true }));
    return { ok: true };
  }
  async function joinWorkspace(ctx, b) {
    const u = await requireUser(ctx);
    const id = await workspaces.rpc('join_workspace', { p_user: u.id, p_code: String(b.code || '').trim().toLowerCase(), p_name: personName(b.name), p_phone: personPhone(b.phone, String(b.countryCode || '91')) });
    if (!id) throw E.validation('That invite code isn’t valid. Ask the owner for a new one.', { field: 'code' });
    return { ok: true };
  }
  async function me(ctx) {
    const u = await requireUser(ctx);
    const r = needWorkspace(await workspaces.transact({ userId: u.id }, run => ({ owner: isOwner(run), team: run.engine.services.team(), cc: run.store.meta('config').countryCode })));
    return { ...r.result, userId: u.id, id: r.id };
  }
  const ownersOnly = m => { if (!m.owner) throw E.forbidden('team', 'manage the team'); return m; };
  const outcome = r => { if (r === 'last_owner') throw E.validation('A workspace needs at least one owner. Make someone else an owner first.'); if (r === 'missing') throw E.notFound('Team member'); return { ok: true }; };
  async function invite(ctx, rotate) {
    const m = ownersOnly(await me(ctx)), t = db().from('workspaces');
    const { data, error } = await (rotate ? t.update({ join_code: crypto.randomUUID().replace(/-/g, '').slice(0, 16) }) : t).select('join_code').eq('id', m.id).single();
    if (error) throw new Error(error.message);
    return { code: data.join_code, workspaceId: m.id };
  }
  async function updateMember(ctx, id, b) {
    const m = await me(ctx), who = m.team.find(t => t.id === id);
    if (!who) throw E.notFound('Team member');
    if (id !== m.userId) ownersOnly(m);
    if (b.role !== undefined && b.role !== who.role) { ownersOnly(m); if (!['owner', 'member'].includes(b.role)) throw E.validation('Role must be owner or member.', { field: 'role' }); }
    return outcome(await workspaces.rpc('update_member', { p_workspace: m.id, p_member: id, p_name: b.name === undefined ? who.name : personName(b.name), p_phone: b.phone === undefined ? who.phone : personPhone(b.phone, m.cc), p_role: b.role || who.role }));
  }
  async function removeMember(ctx, id) {
    const m = await me(ctx);
    if (id !== m.userId) ownersOnly(m);
    const heir = id !== m.userId ? m.userId : (m.team.find(t => t.role === 'owner' && t.id !== id) || {}).id;
    const r = outcome(await workspaces.rpc('remove_member', { p_workspace: m.id, p_member: id, p_heir: heir || null }));
    workspaces.forget(id);
    return r;
  }

  /* ── machines ── */
  async function webhook(ctx, raw) {
    if (!whatsapp.verifySignature(raw, ctx.request.headers.get('x-hub-signature-256'))) throw E.forbidden('webhook', 'call this webhook');
    for (const m of whatsapp.parse(JSON.parse(raw))) {
      await workspaces.transact({ workspaceId: env.whatsapp.workspaceId, inboundId: m.id }, run => {
        const member = run.engine.services.team().find(t => t.phone === m.phone);
        run.send = 'all';
        try { run.engine.deliver(member ? member.id : 'cust:' + m.phone, m.text, { name: m.name }); }
        catch (e) { if (!E.isNudgeError(e)) throw e; console.warn('webhook message ignored:', e.message); }   // e.g. customers may not message: retrying would not help
        run.engine.scheduler.tick();
      });
    }
    return { ok: true };
  }
  /** Called every minute by Supabase pg_cron (and daily by Vercel): due follow-ups, morning digests, unsent messages. */
  async function cron(ctx) {
    if (!env.cronSecret || !safeEqual(ctx.request.headers.get('authorization'), `Bearer ${env.cronSecret}`)) throw E.unauthenticated();
    const ids = await workspaces.rpc('workspaces_due', {}), until = Date.now() + 40_000;
    let done = 0, failed = 0, sent = 0;
    const queue = [...ids];
    await Promise.all(Array.from({ length: 5 }, async () => {
      while (queue.length && Date.now() < until) {
        const id = queue.pop();
        try { const r = await workspaces.transact({ workspaceId: id }, run => run.engine.scheduler.tick()); sent += r ? r.result.sent : 0; await workspaces.flush(id); done++; }
        catch (e) { failed++; console.error('cron', id, e.message); }
      }
    }));
    if (new Date().getUTCMinutes() === 0 || /^vercel-cron/.test(ctx.request.headers.get('user-agent') || '')) await workspaces.rpc('housekeeping', {});
    return { due: ids.length, done, failed, sent };
  }

  /* ── routing ── */
  async function route(ctx, method, path, query) {
    if (path === '/api/session' && method === 'GET') return session(ctx);
    if (path === '/api/health') return { ok: !env.missing.length, missing: env.missing, whatsapp: whatsapp.ready, cron: !!env.cronSecret };
    if (path === '/api/enquiry' && method === 'GET') return enquiries.info();
    if (env.missing.length) throw new E.NudgeError('NETWORK', `The server is missing ${env.missing.join(', ')}.`);

    if (path === '/api/webhooks/whatsapp') {
      if (method === 'POST') return webhook(ctx, await readBody(ctx.request));
      if (query['hub.mode'] === 'subscribe' && whatsapp.verifyToken(query['hub.verify_token'])) return new Response(query['hub.challenge'], { headers: { 'Content-Type': 'text/plain', 'X-Content-Type-Options': 'nosniff' } });
      throw E.forbidden('webhook', 'verify this webhook');
    }
    if (path === '/api/cron') return cron(ctx);

    // Every write needs a header that other sites cannot add, which blocks cross-site request forgery.
    let body = {};
    if (method !== 'GET') {
      if (ctx.request.headers.get('x-requested-with') !== 'nudge') throw E.forbidden('csrf', 'make this request from another site');
      const raw = await readBody(ctx.request);
      if (raw) { try { body = JSON.parse(raw); } catch { throw E.validation('The request is not valid JSON.'); } }
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw E.validation('The request must be a JSON object.');
    }
    const fixed = {
      'POST /api/enquiry': () => enquiries.submit(ctx, body),
      'POST /api/auth/sign-up': () => auth.signUp(ctx, body), 'POST /api/auth/sign-in': () => auth.signIn(ctx, body), 'POST /api/auth/sign-out': () => auth.signOut(ctx),
      'POST /api/auth/forgot': () => auth.forgot(ctx, body), 'POST /api/auth/exchange': () => auth.exchange(ctx, body), 'POST /api/auth/password': () => auth.setPassword(ctx, body),
      'POST /api/workspace': () => createWorkspace(ctx, body), 'POST /api/workspace/join': () => joinWorkspace(ctx, body),
      'GET /api/team/invite': () => invite(ctx, false), 'POST /api/team/invite': () => invite(ctx, true), 'POST /api/batch': () => batch(ctx, body),
      'GET /api/pulse': async () => { const u = await requireUser(ctx); const w = needWorkspace(await workspaces.load({ userId: u.id })); ctx.version = w.version; return { version: w.version }; },
    }[`${method} ${path}`];
    if (fixed) return fixed();
    const member = /^\/api\/team\/([0-9a-f-]{36})$/.exec(path);
    if (member && method === 'PATCH') return updateMember(ctx, member[1], body);
    if (member && method === 'DELETE') return removeMember(ctx, member[1]);
    const hit = Ops.matchRoute(method, path);
    if (!hit || SERVER_ONLY.has(hit.op)) throw E.notFound('That address');
    return runOp(ctx, hit.op, { ...query, ...body, ...hit.params });
  }
  async function readBody(request) {
    if (Number(request.headers.get('content-length')) > MAX_BODY) throw new E.NudgeError('TOO_LARGE', 'That is too large. The limit is 4 MB.');
    const raw = await request.text();
    if (raw.length > MAX_BODY) throw new E.NudgeError('TOO_LARGE', 'That is too large. The limit is 4 MB.');
    return raw;
  }
  async function handle(request) {
    const url = new URL(request.url), query = Object.fromEntries(url.searchParams);
    // Behind the rewrite in vercel.json the original path normally survives; __path is the fallback when it does not.
    const path = (/^\/api(\/index)?\/?$/.test(url.pathname) && query.__path != null ? '/api/' + query.__path : url.pathname).replace(/\/+$/, '');
    delete query.__path;
    const proto = request.headers.get('x-forwarded-proto') || url.protocol.slice(0, -1);
    const ctx = { request, secure: proto === 'https', site: env.siteUrl || `${proto}://${request.headers.get('host') || url.host}`, cookies: null, version: null };
    let status = 200, body;
    try { body = await route(ctx, request.method, path, query); }
    catch (e) {
      if (!E.isNudgeError(e)) { console.error(request.method, path, e); e = new E.NudgeError('SERVER', 'Something went wrong on our side. Please try again.'); }
      status = e.status; body = e.toJSON();
    }
    if (body instanceof Response) return body;
    const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    if (ctx.version != null) headers.set('X-Nudge-Version', String(ctx.version));
    for (const c of ctx.cookies || []) headers.append('Set-Cookie', c);
    return new Response(JSON.stringify(body ?? null), { status, headers });
  }
  return { handle, workspaces };
}
