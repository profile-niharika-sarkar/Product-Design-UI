// Sign-in for the hosted app. The server sets an HttpOnly session cookie; the page never sees the token.
import { $, esc } from '../lib/dom.js';

export function mountLogin(ctx, session, done) {
  const el = $('#login');
  el.classList.remove('hide');
  el.innerHTML = `<div class="login panel">
    <div class="logo">nudge<span>.</span></div>
    <h1>Sign in to ${esc(session.business)}</h1>
    <p class="muted" style="margin:0">Use the WhatsApp number you are registered with and the password your owner set.</p>
    <form id="loginF">
      <label class="f">WhatsApp number<input name="phone" inputmode="tel" autocomplete="username" required id="lPhone"></label>
      <label class="f">Password<input name="password" type="password" autocomplete="current-password" required id="lPass"></label>
      <div id="lErr" class="err hide" role="alert"></div>
      <button class="btn p">Sign in</button>
    </form></div>`;
  $('#lPhone').focus();
  $('#loginF').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target)), btn = e.target.querySelector('button');
    btn.disabled = true;
    try { await ctx.be.login(v.phone, v.password); done(); }
    catch (err) { $('#lErr').textContent = err.message; $('#lErr').classList.remove('hide'); btn.disabled = false; $('#lPass').select(); }
  });
}
