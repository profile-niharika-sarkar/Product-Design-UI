// Composition root: config → store → services → bot → scheduler → HTTP (API, WhatsApp webhook, static web app).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openSqliteStore } from '../data/sqlite.js';
import { DEFAULT_CONFIG, mergeConfig } from '../core/config.js';
import { createServices } from '../core/services.js';
import { createBot } from '../core/bot.js';
import { createScheduler } from '../core/scheduler.js';
import { normPhone } from '../core/format.js';
import { createWhatsApp } from './whatsapp.js';
import { createAuth } from './auth.js';
import { createApi, readBody } from './api.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Config layers, lowest first: defaults → env basics → NUDGE_CONFIG file → settings the owner saved in the app. */
export function loadConfig(env, store) {
  const fromEnv = { business: {}, digest: {} };
  if (env.BUSINESS_NAME) fromEnv.business.name = env.BUSINESS_NAME;
  if (env.TZ_OFFSET_MIN) fromEnv.business.tzOffsetMin = parseInt(env.TZ_OFFSET_MIN, 10);
  if (env.DEFAULT_CC) fromEnv.business.countryCode = String(env.DEFAULT_CC);
  if (env.CURRENCY) fromEnv.business.currency = env.CURRENCY;
  if (env.LOCALE) fromEnv.business.locale = env.LOCALE;
  if (env.DIGEST_HOUR) fromEnv.digest.hour = parseInt(env.DIGEST_HOUR, 10);
  if (env.JOIN_CODE !== undefined) fromEnv.joinCode = env.JOIN_CODE;
  if (env.AUTO_REPLY !== undefined) fromEnv.autoReply = env.AUTO_REPLY;
  const file = env.NUDGE_CONFIG ? JSON.parse(fs.readFileSync(env.NUDGE_CONFIG, 'utf8')) : {};
  const saved = store.getMeta('config') ? JSON.parse(store.getMeta('config')) : {};
  try { return mergeConfig(DEFAULT_CONFIG, fromEnv, file, saved); }
  catch (e) { console.warn('Ignoring saved settings that are no longer valid:', e.message); return mergeConfig(DEFAULT_CONFIG, fromEnv, file); }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon' };
// Only these trees are served. The web app imports the isomorphic core straight from /src/core (no build step).
const STATIC_ROOTS = ['/web/', '/src/core/', '/seed/'];
const STATIC_FILES = { '/': 'public/index.html', '/demo': 'demo/index.html', '/src/data/memstore.js': 'src/data/memstore.js' };
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'none'",
};

export function createApp(env = process.env, opts = {}) {
  let fixed = null;
  const clock = { now: () => fixed ?? (opts.now ? opts.now() : Date.now()), set: (t) => { fixed = t; }, reset: () => { fixed = null; } };
  const now = clock.now;
  const store = opts.store || openSqliteStore(env.DB_FILE || path.join(ROOT, 'data', 'nudge.db'));
  const config = loadConfig(env, store);
  const services = createServices({ store, config, now });
  const bot = createBot({ store, services, now });
  const wa = createWhatsApp({ store, now, env });
  const scheduler = createScheduler({ store, bot, services, now, send: (to, text, kind) => wa.send(to, text, kind) });
  const auth = createAuth({ store, services, now, secure: env.COOKIE_SECURE === '1' });
  const demo = env.DEMO === '1';
  const api = createApi({ services, auth, bot, wa, simulateAllowed: demo || !wa.live, log: opts.log || console });
  const seen = new Set(); // webhook de-dupe (Meta retries)

  // TEAM="919876543210:Asha:owner,919812345678:Ravi" — adds anyone missing; never demotes.
  for (const part of (env.TEAM || '').split(',').map((s) => s.trim()).filter(Boolean)) {
    const [p, n, role] = part.split(':');
    const phone = normPhone(services.config(), p);
    if (phone && !store.teamMember(phone)) store.addTeam(phone, (n || 'Teammate').trim(), now(), role === 'owner' ? 'owner' : 'member');
  }
  if (store.team().length && !store.team().some((t) => t.role === 'owner')) store.setRole(store.team()[0].phone, 'owner');
  const owner = store.team().find((t) => t.role === 'owner');
  if (owner && env.OWNER_PASSWORD && !store.passwordHash(owner.phone)) auth.setPassword(owner.phone, env.OWNER_PASSWORD);

  async function processIncoming(from, text, name) {
    const r = bot.handle(from, text, name);
    for (const t of r.replies) await wa.send(from, t, 'reply');
    for (const n of r.notify) await wa.send(n.to, n.text, 'alert');
    return r;
  }

  function serveStatic(req, res, pathname) {
    let rel = STATIC_FILES[pathname];
    if (!rel && STATIC_ROOTS.some((r) => pathname.startsWith(r))) rel = pathname.slice(1);
    if (pathname === '/web/') rel = 'web/index.html';
    if (!rel) return false;
    const file = path.resolve(ROOT, decodeURIComponent(rel));
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return false;
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ...SECURITY_HEADERS });
    fs.createReadStream(file).pipe(res);
    return true;
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    try {
      if (url.pathname === '/webhook') {
        if (req.method === 'GET') {
          const ok = url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === (env.WA_VERIFY_TOKEN || 'nudge-verify');
          res.writeHead(ok ? 200 : 403); return res.end(ok ? url.searchParams.get('hub.challenge') : '');
        }
        if (req.method === 'POST') {
          const raw = await readBody(req);
          if (!wa.verifySignature(raw, req.headers['x-hub-signature-256'])) { res.writeHead(401); return res.end(); }
          res.writeHead(200); res.end('ok'); // ack fast; Meta retries slow responses
          let payload; try { payload = JSON.parse(raw.toString()); } catch { return; }
          for (const m of wa.parseWebhook(payload)) {
            if (seen.has(m.id)) continue;
            seen.add(m.id); if (seen.size > 5000) seen.clear();
            await processIncoming(m.from, m.text, m.name).catch((e) => console.error('handler error', e));
          }
          return;
        }
      }
      if (await api(req, res, url)) return;
      if (url.pathname === '/health') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: true, live: wa.live })); }
      if (url.pathname === '/app' || url.pathname === '/web') { res.writeHead(302, { Location: '/web/' }); return res.end(); }
      if (req.method === 'GET' && serveStatic(req, res, url.pathname)) return;
      res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found');
    } catch (e) {
      console.error(e);
      if (!res.headersSent) { res.writeHead(e.status || 500); res.end(); }
    }
  });

  let timer = null;
  const start = (port, cb) => {
    timer = setInterval(() => scheduler.tick().catch((e) => console.error('tick', e)), 30e3);
    return server.listen(port, cb);
  };
  const close = () => new Promise((r) => { clearInterval(timer); server.close(() => { store.close?.(); r(); }); });
  return { server, store, services, bot, wa, auth, scheduler, clock, processIncoming, start, close };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  if (!process.env.DB_FILE) fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
  const app = createApp();
  const port = parseInt(process.env.PORT || '3000', 10);
  app.start(port, () => {
    const hasPw = app.store.team().some((t) => app.store.passwordHash(t.phone));
    console.log(`Nudge → http://localhost:${port}/app   (WhatsApp ${app.wa.live ? 'LIVE' : 'dry-run: set WA_TOKEN + WA_PHONE_ID to go live'})`);
    if (!hasPw) console.log('No one can sign in yet. Run: npm run user -- password <phone> <password>   (or set OWNER_PASSWORD)');
  });
  app.scheduler.tick().catch(() => {});
}
