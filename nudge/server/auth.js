/**
 * Supabase Auth behind HttpOnly cookies. The browser never holds a token, so page scripts cannot leak one.
 * Access tokens last an hour; when one expires it is refreshed here and new cookies go out with the response.
 */
import { createClient } from '@supabase/supabase-js';
import E from '../src/core/errors.js';

const AT = 'nudge_at', RT = 'nudge_rt', MONTH = 60 * 60 * 24 * 30;
const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

const parseCookies = h => Object.fromEntries((h || '').split(/;\s*/).filter(Boolean).map(p => { const i = p.indexOf('='); return [p.slice(0, i), p.slice(i + 1)]; }));

function friendly(error) {
  if (!error.status || error.status >= 500) return new E.NudgeError('NETWORK', 'Sign-in is unavailable right now. Please try again.');
  if (error.status === 429) return new E.NudgeError('RATE_LIMITED', 'Too many attempts. Wait a minute and try again.');
  const known = { invalid_credentials: 'That email and password don’t match.', email_not_confirmed: 'Confirm your email first: open the link we sent you.', user_already_exists: 'That email already has an account. Sign in instead.' };
  return E.validation(known[error.code] || error.message);
}

export function createAuth(env) {
  const client = () => createClient(env.supabaseUrl, env.publishableKey, options);
  const cookie = (name, value, age, secure) => `${name}=${value}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=${age}${secure ? '; Secure' : ''}`;
  const setSession = (ctx, s) => ctx.cookies = [cookie(AT, s.access_token, MONTH, ctx.secure), cookie(RT, s.refresh_token, MONTH, ctx.secure)];
  const clear = ctx => ctx.cookies = [cookie(AT, '', 0, ctx.secure), cookie(RT, '', 0, ctx.secure)];

  /** The signed-in user as { id, email }, or null. */
  async function user(ctx) {
    const { [AT]: at, [RT]: rt } = parseCookies(ctx.request.headers.get('cookie'));
    if (!at && !rt) return null;
    const sb = client();
    if (at) {
      const { data } = await sb.auth.getClaims(at).catch(() => ({}));
      if (data && data.claims.sub) return { id: data.claims.sub, email: data.claims.email, token: at };
    }
    if (rt) {
      const { data, error } = await sb.auth.refreshSession({ refresh_token: rt });
      if (data && data.session) { setSession(ctx, data.session); return { id: data.user.id, email: data.user.email, token: data.session.access_token }; }
      if (error && (!error.status || error.status >= 500)) throw friendly(error);   // an outage must not sign people out
    }
    clear(ctx);
    return null;
  }
  const creds = b => {
    const email = String(b.email || '').trim(), password = String(b.password || '');
    if (!/^\S+@\S+\.\S+$/.test(email)) throw E.validation('Enter your email address.', { field: 'email' });
    if (!password) throw E.validation('Enter your password.', { field: 'password' });
    return { email, password };
  };
  const strong = p => { if (String(p || '').length < 8) throw E.validation('Use at least 8 characters.', { field: 'password' }); };

  return {
    user,
    async signUp(ctx, body) {
      const c = creds(body); strong(c.password);
      const { data, error } = await client().auth.signUp({ ...c, options: { emailRedirectTo: `${ctx.site}/app` } });
      if (error) throw friendly(error);
      if (!data.session) return { confirm: true };
      setSession(ctx, data.session);
      return { ok: true };
    },
    async signIn(ctx, body) {
      const { data, error } = await client().auth.signInWithPassword(creds(body));
      if (error) throw friendly(error);
      setSession(ctx, data.session);
      return { ok: true };
    },
    async signOut(ctx) {
      const u = await user(ctx).catch(() => null);
      if (u) await createClient(env.supabaseUrl, env.secretKey, options).auth.admin.signOut(u.token, 'local').catch(() => {});
      clear(ctx);
      return { ok: true };
    },
    async forgot(ctx, body) {
      const { error } = await client().auth.resetPasswordForEmail(String(body.email || '').trim(), { redirectTo: `${ctx.site}/app` });
      if (error && (error.status === 429 || error.status >= 500)) throw friendly(error);
      return { ok: true };   // the same answer whether or not the account exists
    },
    /** Email links come back with tokens in the URL fragment; the page hands them over here and forgets them. */
    async exchange(ctx, body) {
      const { data, error } = await client().auth.setSession({ access_token: String(body.access_token || ''), refresh_token: String(body.refresh_token || '') });
      if (error || !data.session) throw E.validation('That link has expired. Ask for a new one.');
      setSession(ctx, data.session);
      return { ok: true };
    },
    async setPassword(ctx, body) {
      strong(body.password);
      if (!(await user(ctx))) throw E.unauthenticated();
      const jar = ctx.cookies ? Object.fromEntries(ctx.cookies.map(c => c.split(';')[0].split(/=(.*)/s))) : parseCookies(ctx.request.headers.get('cookie'));
      const sb = client();
      const s = await sb.auth.setSession({ access_token: jar[AT], refresh_token: jar[RT] });
      if (s.error) throw friendly(s.error);
      const { error } = await sb.auth.updateUser({ password: String(body.password) });
      if (error) throw friendly(error);
      const { data } = await sb.auth.getSession();
      if (data.session) setSession(ctx, data.session);
      return { ok: true };
    },
  };
}
