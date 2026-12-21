import { ApiError } from './errors.js';
import { UserDb } from './supabase.js';

// Verified tokens are remembered per isolate for a minute to save a round trip
// on bursts such as autosave. Keys are hashes, never the tokens themselves.
const cache = new Map();
const TTL = 60_000;

async function hash(token) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return btoa(String.fromCharCode(...new Uint8Array(d)));
}

async function verify(env, token) {
  const key = await hash(token);
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.user;
  const res = await fetch(`${env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10000),
  });
  if (res.status >= 500 || res.status === 429) throw new ApiError(503, 'auth_unavailable', 'Sign-in could not be verified right now. Try again.');
  if (!res.ok) throw new ApiError(401, 'unauthorized', 'Your session has expired. Sign in again.');
  const { id, email } = await res.json();
  if (cache.size > 500) cache.clear();
  cache.set(key, { user: { id, email }, until: Date.now() + TTL });
  return { id, email };
}

export async function requireUser(c, next) {
  if (!c.env.SUPABASE_URL || !c.env.SUPABASE_PUBLISHABLE_KEY) {
    throw new ApiError(503, 'not_configured', 'The API is missing its Supabase settings. See docs/DEPLOYMENT.md.');
  }
  const token = c.req.header('Authorization')?.match(/^Bearer ([\w.-]{20,4096})$/)?.[1];
  if (!token) throw new ApiError(401, 'unauthorized', 'Sign in to continue.');
  const user = await verify(c.env, token);
  c.set('user', user);
  c.set('db', new UserDb(c.env, token, user.id));
  await next();
}
