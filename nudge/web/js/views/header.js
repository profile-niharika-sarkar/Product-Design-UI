// Header: business, clock (demo time controls), data, settings and sign-out. Also the narrow-screen Chat/Workspace switch.
import { $, $$, esc, on } from '../lib/dom.js';

export function mountHeader(ctx) {
  const { st, be, f, actions } = ctx;
  const el = $('#header');
  const local = be.kind === 'local';

  st.select((s) => ({ name: s.settings?.config.business.name, me: s.settings?.me, clock: s.clock, mode: s.session?.mode }), ({ name, me, mode }) => {
    const skew = local ? be.clock.skew() : 0, h = Math.round(skew / 36e5);
    el.innerHTML = `<div class="logo">nudge<span>.</span></div>
      <div class="biz"><b>${esc(name)}</b>${local ? 'Sample workspace · saved only in this browser' : `Signed in as ${esc(me?.name)} · WhatsApp ${mode === 'live' ? 'live' : 'dry-run'}`}</div>
      <div class="clock" aria-label="${local ? 'Simulated clock' : 'Clock'}">
        <span class="now">${esc(f.date(be.now()))} · ${esc(f.time(be.now()))} ${esc(f.tzLabel())}</span>
        ${local && h >= 1 ? `<span class="ahead">${h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h ahead` : `${h}h ahead`}</span>` : ''}
        ${local ? '<button class="btn" data-skip="3600000">+1 hour</button><button class="btn" data-skip="86400000">+1 day</button><button class="btn" id="nextN">Next reminder</button>' : ''}
        <button class="btn" id="dataB">Data</button><button class="btn" id="setB">Settings</button>
        ${local ? '' : '<button class="btn" id="outB">Sign out</button>'}
      </div>`;
  });
  on(el, 'click', 'button', (b) => {
    if (b.dataset.skip) return actions.advance(+b.dataset.skip);
    if (b.id === 'nextN') return actions.nextReminder();
    if (b.id === 'dataB') return ctx.dataDialog();
    if (b.id === 'setB') return ctx.settingsDialog();
    if (b.id === 'outB') return actions.logout();
  });

  st.select((s) => s.view, (view) => {
    document.body.dataset.view = view;
    $$('.switch button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === view));
  });
  on($('.switch'), 'click', 'button', (b) => actions.setView(b.dataset.view));
}
