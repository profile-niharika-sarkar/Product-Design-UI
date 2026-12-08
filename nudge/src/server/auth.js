// Server-side authentication. Passwords are scrypt-hashed; sessions are random tokens stored only as SHA-256 hashes,
// delivered as an HttpOnly SameSite=Strict cookie (browser) or a Bearer token (scripts). Authorization is never decided
// by the client: every API call resolves the actor here and the service layer checks its permissions.
import crypto from 'node:crypto';
import { unauthenticated, DomainError } from '../core/errors.js';
import { normPhone } from '../core/format.js';

const N = 16384;
export function hashPassword(pw) {
  if (String(pw).length < 8) throw new DomainError('invalid', 'Passwords need at least 8 characters.', 400);
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(pw), salt, 32, { N });
  return `scrypt$${N}$${salt.toString('base64')}$${hash.toString('base64')}`;
}
export function verifyPassword(pw, stored) {
  const [alg, n, salt, hash] = String(stored || '').split('$');
  if (alg !== 'scrypt' || !salt || !hash) return false;
  const want = Buffer.from(hash, 'base64');
  const got = crypto.scryptSync(String(pw), Buffer.from(salt, 'base64'), want.length, { N: Number(n) });
  return crypto.timingSafeEqual(want, got);
}
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
export const COOKIE = 'nudge_session';

export function createAuth({ store, services, now = () => Date.now(), ttlMs = 7 * 864e5, secure = false }) {
  const attempts = new Map(); // ip → [timestamps]
  const LIMIT = 10, WINDOW = 10 * 6e4;
  const dummy = hashPassword('timing-equaliser');

  function rateLimit(ip) {
    const t = now(), list = (attempts.get(ip) || []).filter((x) => t - x < WINDOW);
    if (list.length >= LIMIT) throw new DomainError('rate_limited', 'Too many sign-in attempts. Try again in a few minutes.', 429);
    list.push(t); attempts.set(ip, list);
    if (attempts.size > 10000) attempts.clear();
  }

  function login(phone, password, ip = '?') {
    rateLimit(ip);
    const p = normPhone(services.config(), phone) || '';
    const hash = p && store.passwordHash(p);
    const ok = verifyPassword(password, hash || dummy) && Boolean(hash); // same work whether or not the user exists
    if (!ok) throw unauthenticated('That phone number and password do not match.');
    attempts.delete(ip);
    const token = crypto.randomBytes(32).toString('base64url');
    store.createSession(sha(token), p, now(), now() + ttlMs);
    store.purgeSessions(now());
    return { token, actor: services.actor(p), expires: now() + ttlMs };
  }

  const cookieToken = (req) => {
    for (const part of String(req.headers.cookie || '').split(';')) {
      const [k, ...v] = part.trim().split('=');
      if (k === COOKIE) return decodeURIComponent(v.join('='));
    }
    return null;
  };
  const bearer = (req) => String(req.headers.authorization || '').match(/^Bearer\s+(\S+)$/i)?.[1] || null;

  /** Returns { actor, token, via } or null. */
  function resolve(req) {
    const b = bearer(req), c = b ? null : cookieToken(req), token = b || c;
    if (!token) return null;
    const s = store.getSession(sha(token), now());
    const actor = s && services.actor(s.phone);
    return actor ? { actor, token, via: b ? 'bearer' : 'cookie' } : null;
  }

  function logout(token) { if (token) store.deleteSession(sha(token)); }
  function setPassword(phone, pw) { store.setPassword(phone, hashPassword(pw)); store.deleteSessionsFor(phone); }

  const cookie = (token, maxAgeS) =>
    `${COOKIE}=${token ? encodeURIComponent(token) : ''}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeS}${secure ? '; Secure' : ''}`;

  return { login, logout, resolve, setPassword, cookie, ttlMs };
}
