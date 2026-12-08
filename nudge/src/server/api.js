// REST API. Thin by design: authenticate → match a route from the shared table → call the service layer, which owns
// validation and permissions → map DomainErrors to HTTP status codes.
import { OPS, matchRoute } from '../core/operations.js';
import { DomainError, unauthenticated, forbidden, invalid } from '../core/errors.js';
import { assertCan } from '../core/permissions.js';

export const readBody = (req, max = 1e6) => new Promise((resolve, reject) => {
  const chunks = [];
  let size = 0;
  req.on('data', (c) => {
    size += c.length;
    if (size > max) { reject(new DomainError('too_large', 'Request body is too large.', 413)); req.destroy(); } else chunks.push(c);
  });
  req.on('end', () => resolve(Buffer.concat(chunks)));
  req.on('error', reject);
});

const send = (res, code, body, headers = {}) => {
  const isText = typeof body === 'string';
  res.writeHead(code, { 'Content-Type': isText ? 'text/plain; charset=utf-8' : 'application/json', 'Cache-Control': 'no-store', ...headers });
  res.end(isText ? body : JSON.stringify(body));
};

export function createApi({ services, auth, bot, wa, simulateAllowed = false, log = console }) {
  const config = () => services.config();
  const clientIp = (req) => req.socket.remoteAddress || '?';

  async function json(req, max) {
    const raw = await readBody(req, max);
    if (!raw.length) return {};
    try { const v = JSON.parse(raw.toString('utf8')); return v && typeof v === 'object' ? v : {}; }
    catch { throw invalid('Request body must be JSON.'); }
  }

  // Browsers cannot add custom headers cross-site without a CORS preflight we never grant, so requiring one on
  // cookie-authenticated writes blocks CSRF. Bearer-token clients are not exposed to CSRF.
  const csrfOk = (req, via) => via === 'bearer' || req.headers['x-nudge'] === '1';

  async function simulate(actor, body) {
    if (!simulateAllowed) throw forbidden('The simulator is only available in demo or dry-run mode.');
    assertCan(config(), actor, 'simulate');
    const from = String(body.from || '').replace(/\D/g, '');
    if (!from) throw invalid('from is required.');
    // Acting as a customer is fine; acting as another teammate would bypass their permissions.
    if (from !== actor.phone && services.actor(from)) throw forbidden('You can only simulate your own number or a customer.');
    const r = bot.handle(from, String(body.text || ''), body.name ? String(body.name).slice(0, 80) : undefined);
    for (const t of r.replies) await wa.send(from, t, 'reply');
    for (const n of r.notify) await wa.send(n.to, n.text, 'alert');
    return { replies: r.replies, notify: r.notify, effects: r.effects, undoLabel: services.undoLabel(services.actor(from)) };
  }

  return async function handle(req, res, url) {
    const p = url.pathname;
    if (!p.startsWith('/api/')) return false;
    try {
      if (p === '/api/login' && req.method === 'POST') {
        if (req.headers['x-nudge'] !== '1') throw forbidden('Missing X-Nudge header.');
        const b = await json(req);
        const s = auth.login(b.phone, b.password, clientIp(req));
        send(res, 200, { actor: s.actor, token: b.wantToken ? s.token : undefined, expires: s.expires },
          { 'Set-Cookie': auth.cookie(s.token, Math.floor(auth.ttlMs / 1000)) });
        return true;
      }
      const session = auth.resolve(req);
      if (p === '/api/session' && req.method === 'GET') {
        send(res, 200, { actor: session?.actor || null, mode: wa.live ? 'live' : 'dry-run', simulate: simulateAllowed, business: config().business.name });
        return true;
      }
      if (!session) throw unauthenticated();
      const write = req.method !== 'GET' && req.method !== 'HEAD';
      if (write && !csrfOk(req, session.via)) throw forbidden('Missing X-Nudge header.');
      const { actor } = session;

      if (p === '/api/logout' && req.method === 'POST') {
        auth.logout(session.token);
        send(res, 200, { ok: true }, { 'Set-Cookie': auth.cookie('', 0) });
        return true;
      }
      if (p === '/api/simulate' && req.method === 'POST') { send(res, 200, await simulate(actor, await json(req))); return true; }

      const m = matchRoute(req.method, p);
      if (!m) { send(res, 404, { error: 'not_found', message: 'No such endpoint.' }); return true; }
      if (m.methodNotAllowed) { send(res, 405, { error: 'method_not_allowed', message: 'Method not allowed.' }); return true; }
      const args = req.method === 'GET' || req.method === 'DELETE'
        ? Object.fromEntries(url.searchParams)
        : await json(req, m.op === 'restore' ? 25e6 : 1e6);
      const result = OPS[m.op](services, actor, { ...args, ...m.params });

      if (m.op === 'exportCsv') {
        send(res, 200, result, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="nudge-leads.csv"' });
      } else if (m.op === 'backup') {
        send(res, 200, result, { 'Content-Disposition': 'attachment; filename="nudge-backup.json"' });
      } else {
        const write2 = write ? { undoLabel: services.undoLabel(actor) } : {};
        send(res, m.op.match(/^add|^schedule/) ? 201 : 200, write ? { ...result, ...write2 } : result);
      }
      return true;
    } catch (e) {
      if (e instanceof DomainError) {
        send(res, e.status, { error: e.code, message: e.message }, e.status === 401 ? { 'Set-Cookie': auth.cookie('', 0) } : {});
      } else {
        log.error?.('api error', e);
        send(res, 500, { error: 'server_error', message: 'Something went wrong on our side.' });
      }
      return true;
    }
  };
}
