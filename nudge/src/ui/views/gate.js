/* ui/views/gate · everything before the workspace: sign in, sign up, reset, create or join */

import D from '../dom.js';
import Dlg from './dialogs.js';

const { esc } = D;
const el = () => D.$('#gate');
const inviteCode = () => new URLSearchParams(location.search).get('join') || '';
const field = (name, label, attrs = '', hint = '') => `<label class="f"><span>${label}</span><input name="${name}" ${attrs}></label>${hint ? `<p class="hint">${hint}</p>` : ''}`;

/** One card with one form. `submit(values)` may throw; the message lands on the right field. */
function card({ title, intro = '', body = '', button, alt = '', submit, links = {} }) {
  el().innerHTML = `<div class="gate-card"><a class="logo" href="/" aria-label="Nudge home">nudge<i>.</i></a><h1>${title}</h1>${intro ? `<p class="muted">${intro}</p>` : ''}
    ${button ? `<form novalidate>${body}<p class="gate-err" role="alert" hidden></p><button class="btn primary">${button}</button></form>` : body}${alt ? `<div class="gate-alt">${alt}</div>` : ''}</div>`;
  D.$$('[data-link]', el()).forEach(b => b.addEventListener('click', () => links[b.dataset.link]()));
  const form = D.$('form', el());
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = D.$('.btn.primary', form), err = D.$('.gate-err', form);
    D.clearAllInvalid(form); err.hidden = true; btn.disabled = true;
    try { await submit(Object.fromEntries(new FormData(form))); }
    catch (x) {
      const input = x.details && x.details.field && form.elements[x.details.field];
      if (input) D.markInvalid(input, x.message); else { err.textContent = x.message; err.hidden = false; }
    }
    if (btn.isConnected) btn.disabled = false;
  });
  const first = D.$('input', form); if (first) first.focus();
}

const email = 'type="email" autocomplete="email" required', oldPass = 'type="password" autocomplete="current-password" required', newPass = 'type="password" autocomplete="new-password" minlength="8" required';

function signIn(api, next, { notice = '' } = {}) {
  card({
    title: 'Sign in to Nudge', intro: esc(notice) || (inviteCode() ? 'You’ve been invited to a workspace. Sign in or create an account to join.' : ''),
    body: field('email', 'Email', email) + field('password', 'Password', oldPass), button: 'Sign in',
    alt: '<button type="button" data-link="up">Create an account</button><button type="button" data-link="forgot">Forgot password?</button>',
    links: { up: () => signUp(api, next), forgot: () => forgot(api, next) },
    submit: async v => { await api.request('POST', '/api/auth/sign-in', v); await next(); },
  });
}
function signUp(api, next) {
  card({
    title: 'Create your account', body: field('email', 'Email', email) + field('password', 'Password', newPass, 'At least 8 characters.'), button: 'Create account',
    alt: '<button type="button" data-link="in">I already have an account</button><a href="/#workspace">Try the demo</a>', links: { in: () => signIn(api, next) },
    submit: async v => {
      const r = await api.request('POST', '/api/auth/sign-up', v);
      if (!r.confirm) return next();
      card({ title: 'Check your email', intro: `We sent a link to <b>${esc(v.email)}</b>. Open it to confirm your account, then sign in.${inviteCode() ? ' Then open your invite link again.' : ''}`, alt: '<button type="button" data-link="in">Back to sign in</button>', links: { in: () => signIn(api, next) } });
    },
  });
}
function forgot(api, next) {
  card({
    title: 'Reset your password', intro: 'We’ll email you a link to choose a new one.', body: field('email', 'Email', email), button: 'Send link',
    alt: '<button type="button" data-link="in">Back to sign in</button>', links: { in: () => signIn(api, next) },
    submit: async v => {
      await api.request('POST', '/api/auth/forgot', v);
      card({ title: 'Check your email', intro: `If <b>${esc(v.email)}</b> has an account, a reset link is on its way.`, alt: '<button type="button" data-link="in">Back to sign in</button>', links: { in: () => signIn(api, next) } });
    },
  });
}
function newPassword(api, next) {
  card({ title: 'Choose a new password', body: field('password', 'New password', newPass, 'At least 8 characters.'), button: 'Save password', submit: async v => { await api.request('POST', '/api/auth/password', v); await next(); } });
}

const you = () => field('name', 'Your name', 'autocomplete="name" maxlength="80" required') + field('phone', 'Your WhatsApp number (optional)', 'inputmode="tel" autocomplete="tel" placeholder="98765 43210"', 'Messages from this number are read as commands. Include + and the country code if it is outside your default country.');

function createOrJoin(api, user, next) {
  const signOut = async () => { await api.request('POST', '/api/auth/sign-out', {}); await next(); };
  if (inviteCode()) return join(api, user, next, signOut);
  const zone = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return 'Asia/Kolkata'; } })();
  card({
    title: 'Set up your workspace', intro: `Signed in as ${esc(user.email)}.`, button: 'Create workspace',
    body: field('business', 'Business name', 'maxlength="60" autocomplete="organization" required') + you()
      + `<div class="grid2"><label class="f"><span>Currency</span><select name="currency">${['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD'].map(c => `<option>${c}</option>`).join('')}</select></label>${field('countryCode', 'Country code', 'inputmode="numeric" value="91" maxlength="4" required')}</div>
        <label class="f"><span>Time zone</span><select name="timezone">${Dlg.zoneOptions(zone, false)}</select></label>
        <label class="gate-check"><input type="checkbox" name="sample"><span>Start with sample leads. You can delete them later from Data.</span></label>`,
    alt: '<button type="button" data-link="join">I have an invite code</button><button type="button" data-link="out">Sign out</button>', links: { join: () => join(api, user, next, signOut), out: signOut },
    submit: async v => { await api.request('POST', '/api/workspace', { ...v, sample: !!v.sample }); await next(); },
  });
}
function join(api, user, next, signOut) {
  card({
    title: 'Join a workspace', intro: `Signed in as ${esc(user.email)}.`, button: 'Join',
    body: field('code', 'Invite code', `value="${esc(inviteCode())}" autocomplete="off" required`) + you(),
    alt: '<button type="button" data-link="create">Create a new workspace instead</button><button type="button" data-link="out">Sign out</button>',
    links: { create: () => { history.replaceState(null, '', '/app'); createOrJoin(api, user, next); }, out: signOut },
    submit: async v => { await api.request('POST', '/api/workspace/join', v); history.replaceState(null, '', '/app'); await next(); },
  });
}

/** Confirmation and reset links land here with tokens after the #. Swap them for a cookie and clean the address bar. */
async function fromEmailLink(api) {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has('access_token') && !h.has('error_description')) return null;
  history.replaceState(null, '', location.pathname + location.search);
  if (h.has('error_description')) return { linkError: h.get('error_description') + '.' };
  try { await api.request('POST', '/api/auth/exchange', { access_token: h.get('access_token'), refresh_token: h.get('refresh_token') }); }
  catch (e) { return { linkError: e.message }; }
  return h.get('type') === 'recovery' ? { recovery: true } : null;
}
const problem = (message, retry) => card({ title: 'Nudge can’t load', intro: esc(message), alt: '<button type="button" data-link="retry">Try again</button><a href="/#workspace">Try the demo</a>', links: { retry } });
const setup = missing => card({ title: 'Connect Supabase', intro: `Sign-in turns on once the server has these environment variables: <b>${missing.map(esc).join(', ')}</b>. See the README for where to find them, then redeploy.`, alt: '<a href="/#workspace">Try the demo</a>' });

export default { signIn, newPassword, createOrJoin, fromEmailLink, problem, setup };
