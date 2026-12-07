const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { openStore } = require('./db');
const { createBot } = require('./commands');
const { createWhatsApp } = require('./whatsapp');
const { localDayRange } = require('./when');

function createApp(env = process.env, opts = {}) {
  const now = opts.now || (() => Date.now());
  const store = openStore(env.DB_FILE || path.join(__dirname, '..', 'data', 'nudge.db'));
  const offsetMin = parseInt(env.TZ_OFFSET_MIN ?? '330', 10);
  const bot = createBot({ store, now, offsetMin, defaultCC: env.DEFAULT_CC ?? '91', joinCode: env.JOIN_CODE || '' });
  const wa = createWhatsApp({ store, now, env });
  const dashToken = env.DASH_TOKEN || '';
  const seen = new Set(); // webhook de-dupe (Meta retries)

  // Pre-register team members from env: TEAM="919876543210:Asha,919812345678:Ravi"
  for (const part of (env.TEAM || '').split(',').map((s) => s.trim()).filter(Boolean)) {
    const [p, n] = part.split(':');
    store.addTeam(bot.normPhone(p), (n || 'Teammate').trim(), now());
  }

  // Demo mode: give the simulator a team member so commands can be tried straight away.
  if (!wa.live && store.team().length === 0) store.addTeam('919800000001', 'You (demo)', now());

  async function processIncoming(from, text, name, capture) {
    const result = bot.handle(from, text, name);
    for (const r of result.replies) capture ? capture.push({ to: from, text: r }) : await wa.send(from, r);
    for (const n of result.notify) await wa.send(n.to, n.text);
    return result;
  }

  // ---------- scheduler ----------
  async function tick() {
    for (const n of bot.dueNudges()) {
      await wa.send(n.to, n.text);
      store.markNotified(n.id);
    }
    // daily digest, once per local day, at DIGEST_HOUR (default 9am)
    const hour = parseInt(env.DIGEST_HOUR ?? '9', 10);
    const L = new Date(now() + offsetMin * 60000);
    const key = L.toISOString().slice(0, 10);
    if (hour >= 0 && L.getUTCHours() >= hour && store.getMeta('digest_day') !== key) {
      store.setMeta('digest_day', key);
      for (const m of store.team()) await wa.send(m.phone, bot.digest(m));
    }
  }

  // ---------- http ----------
  const readBody = (req) => new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => { size += c.length; if (size > 1e6) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
  const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
  const authed = (req, url) => !dashToken || req.headers['x-token'] === dashToken || url.searchParams.get('token') === dashToken;

  const staticFiles = { '/': 'index.html', '/app': 'app.html', '/demo': '../demo/index.html' };
  const pub = path.join(__dirname, '..', 'public');

  function contactView(c) {
    return { ...c, reminders: store.openReminders(c.id), events: store.events(c.id, 40) };
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    try {
      // --- WhatsApp webhook ---
      if (url.pathname === '/webhook') {
        if (req.method === 'GET') {
          if (url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === (env.WA_VERIFY_TOKEN || 'nudge-verify')) {
            res.writeHead(200); return res.end(url.searchParams.get('hub.challenge'));
          }
          res.writeHead(403); return res.end();
        }
        if (req.method === 'POST') {
          const raw = await readBody(req);
          if (!wa.verifySignature(raw, req.headers['x-hub-signature-256'])) { res.writeHead(401); return res.end(); }
          res.writeHead(200); res.end('ok'); // ack fast, Meta retries on slow responses
          let payload; try { payload = JSON.parse(raw.toString()); } catch { return; }
          for (const m of wa.parseWebhook(payload)) {
            if (seen.has(m.id)) continue;
            seen.add(m.id); if (seen.size > 5000) seen.clear();
            await processIncoming(m.from, m.text, m.name).catch((e) => console.error('handler error', e));
          }
          return;
        }
      }

      // --- API ---
      if (url.pathname.startsWith('/api/')) {
        if (!authed(req, url)) return json(res, 401, { error: 'bad token' });
        const p = url.pathname;
        if (req.method === 'GET' && p === '/api/state') {
          const [from, to] = localDayRange(now(), offsetMin);
          const contacts = store.allContacts();
          const open = store.allOpenReminders();
          const won = contacts.filter((c) => c.stage === 'won');
          return json(res, 200, {
            now: now(), live: wa.live, team: store.team(), stages: store.STAGES, contacts, reminders: open,
            today: { from, to },
            stats: {
              leads: contacts.length,
              openPipeline: contacts.filter((c) => ['new', 'talking', 'quoted'].includes(c.stage)).length,
              won: won.length, wonValue: won.reduce((a, c) => a + c.value, 0),
              dueToday: open.filter((r) => r.due < to).length,
            },
            outbox: store.outbox(30),
          });
        }
        let m;
        if (req.method === 'GET' && (m = p.match(/^\/api\/contacts\/(\d+)$/))) {
          const c = store.contactById(+m[1]); return c ? json(res, 200, contactView(c)) : json(res, 404, { error: 'not found' });
        }
        const body = req.method === 'POST' ? JSON.parse((await readBody(req)).toString() || '{}') : {};
        if (req.method === 'POST' && p === '/api/contacts') {
          const name = String(body.name || '').trim(); if (!name) return json(res, 400, { error: 'name required' });
          const phone = bot.normPhone(body.phone);
          if (phone && store.contactByPhone(phone)) return json(res, 409, { error: 'phone already exists' });
          const c = store.addContact({ name, phone }, now()); store.addEvent(c.id, 'created', 'Added from web board', null, now());
          if (body.note) store.addEvent(c.id, 'note', String(body.note), null, now());
          return json(res, 201, contactView(c));
        }
        if (req.method === 'POST' && (m = p.match(/^\/api\/contacts\/(\d+)\/(stage|note|remind|delete|reminder-done)$/))) {
          const c = store.contactById(+m[1]); if (!c) return json(res, 404, { error: 'not found' });
          const act = m[2];
          if (act === 'stage') {
            if (!store.STAGES.includes(body.stage)) return json(res, 400, { error: 'bad stage' });
            store.setStage(c.id, body.stage, now(), body.value != null ? Number(body.value) : null);
            store.addEvent(c.id, 'stage', `Moved to ${body.stage}${body.value ? ' · ₹' + Number(body.value).toLocaleString('en-IN') : ''} (web)`, null, now());
            if (body.stage === 'won' || body.stage === 'lost') store.doneReminders(c.id, now());
          } else if (act === 'note') {
            if (!body.text) return json(res, 400, { error: 'text required' });
            store.addEvent(c.id, 'note', String(body.text), null, now()); store.touch(c.id, now());
          } else if (act === 'remind') {
            const owner = body.owner || store.team()[0]?.phone;
            if (!owner) return json(res, 400, { error: 'no team member to assign; add TEAM or join via WhatsApp' });
            const due = Date.parse(body.due); if (!due) return json(res, 400, { error: 'bad due' });
            store.addReminder(c.id, owner, due, String(body.text || ''));
            store.addEvent(c.id, 'reminder', `Follow-up set${body.text ? ': ' + body.text : ''} (web)`, null, now());
          } else if (act === 'reminder-done') {
            store.completeReminder(+body.id);
          } else if (act === 'delete') {
            store.deleteContact(c.id); return json(res, 200, { ok: true });
          }
          return json(res, 200, contactView(store.contactById(c.id)));
        }
        // Simulator: pretend to be a phone number messaging the bot. Replies are captured, not sent.
        if (req.method === 'POST' && p === '/api/simulate') {
          const out = [];
          const from = String(body.from || '').replace(/\D/g, '');
          if (!from) return json(res, 400, { error: 'from required' });
          const r = await processIncoming(from, String(body.text || ''), body.name, out);
          const notified = r.notify.map((n) => ({ to: n.to, text: n.text }));
          return json(res, 200, { replies: out, notified });
        }
        return json(res, 404, { error: 'not found' });
      }

      // --- static ---
      const f = staticFiles[url.pathname];
      if (f && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(fs.readFileSync(path.join(pub, f)));
      }
      if (url.pathname === '/health') return json(res, 200, { ok: true, live: wa.live });
      res.writeHead(404); res.end('not found');
    } catch (e) {
      console.error(e);
      if (!res.headersSent) json(res, 500, { error: 'server error' });
    }
  });

  return { server, store, bot, wa, tick, processIncoming };
}

module.exports = { createApp };

if (require.main === module) {
  const dir = path.join(__dirname, '..', 'data');
  if (!process.env.DB_FILE) fs.mkdirSync(dir, { recursive: true });
  const app = createApp();
  const port = parseInt(process.env.PORT || '3000', 10);
  app.server.listen(port, () => {
    console.log(`Nudge running → http://localhost:${port}/app   (WhatsApp ${app.wa.live ? 'LIVE' : 'dry-run: set WA_TOKEN + WA_PHONE_ID to go live'})`);
  });
  setInterval(() => app.tick().catch((e) => console.error('tick', e)), 30e3);
}
