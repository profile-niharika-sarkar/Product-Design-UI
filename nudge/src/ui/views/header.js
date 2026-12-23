/* ui/views/header */

import D from '../dom.js';
import W from '../../core/when.js';
import Dlg from './dialogs.js';
import Team from './team.js';

export default {
  mount(ctx) {
    const el = D.$('#hdr'), { esc, icon } = D, remote = ctx.api.kind === 'remote';
    const tzName = () => { try { return new Intl.DateTimeFormat('en-IN', { timeZoneName: 'short', ...(W.getZone() && { timeZone: W.getZone() }) }).formatToParts(new Date()).find(p => p.type === 'timeZoneName').value; } catch { return 'Local'; } };
    const effTheme = () => { const s = ctx.state.get(); return s.theme === 'auto' ? (s.osDark ? 'dark' : 'light') : s.theme; };
    ctx.state.select(s => ({ ws: s.config.workspaceName, zone: s.config.timezone, team: s.team, theme: s.theme, osDark: s.osDark, perms: s.perms }), ({ ws, perms }) => {
      const dark = effTheme() === 'dark', canClock = !!perms['clock.control'];
      el.innerHTML = `<div class="hdr-in">
        <div class="brand"><span class="logo" aria-label="nudge">nudge<i>.</i></span><span class="ws"><b>${esc(ws)}</b><br>Sales workspace</span></div>
        <div class="clock"><time class="clk" id="clk" aria-live="off"></time><span class="tz" id="tz" title="Time zone"></span>
          ${remote ? '' : `<div class="skipt" role="group" aria-label="Fast-forward the demo clock">
            <button type="button" class="btn sm" data-skip="h" ${canClock ? '' : 'disabled'} title="Advance one hour">+1h</button>
            <button type="button" class="btn sm" data-skip="d" ${canClock ? '' : 'disabled'} title="Advance one day">+1d</button>
            <button type="button" class="btn sm" data-skip="next" ${canClock ? '' : 'disabled'} title="Jump to the next follow-up">${icon('alarm')}Next reminder</button>
            <button type="button" class="btn sm ghost" data-skip="live" id="liveB" hidden title="Return to real time">Live</button></div>`}</div>
        <div class="hdr-acts">
          <button type="button" class="btn ghost icon" id="themeB" aria-label="Switch to ${dark ? 'light' : 'dark'} theme" title="Switch to ${dark ? 'light' : 'dark'} theme">${icon(dark ? 'sun' : 'moon')}</button>
          <button type="button" class="btn" id="dataB" aria-haspopup="menu" aria-expanded="false">${icon('db')}Data${icon('chev')}</button>
          <button type="button" class="btn" id="setB">${icon('gear')}Settings</button>
          ${remote ? `<button type="button" class="btn" id="teamB">${icon('user')}Team</button><button type="button" class="btn ghost" id="meB" aria-haspopup="menu" aria-expanded="false">${esc((ctx.actor().name || '').split(' ')[0])}${icon('chev')}</button>` : ''}</div></div>`;
      tick();
    });
    function tick() {
      const now = ctx.api.now(), off = ctx.api.clockOffset(), d = new Date(now), p = W.parts(now);
      const clk = D.$('#clk'), tz = D.$('#tz'), live = D.$('#liveB');
      if (!clk) return;
      clk.textContent = `${W.dateText(now, { weekday: 'short', day: 'numeric', month: 'short' })} · ${String(p.h).padStart(2, '0')}:${String(p.mi).padStart(2, '0')}`;
      clk.dateTime = d.toISOString();
      const sim = Math.abs(off) > 30e3;
      tz.className = 'tz' + (sim ? ' sim' : '');
      tz.textContent = sim ? `${tzName()} · SIM +${W.relative(now, Date.now()).replace(/^in |^just now$/, '') || '0m'}` : tzName();
      tz.title = sim ? 'Simulated time — the clock has been fast-forwarded' : W.getZone() ? `Workspace time zone: ${W.getZone()}` : 'Your local time zone';
      if (live) live.hidden = !sim;
    }
    ctx.state.select(s => s.minute, tick);   // repaints on every (simulated) minute and after clock skips
    D.on(el, 'click', '[data-skip]', async (e, b) => {
      const k = b.dataset.skip;
      const res = await ctx.run('clock', k === 'h' ? { action: 'advance', ms: W.HOUR } : k === 'd' ? { action: 'advance', ms: W.DAY } : { action: k });
      if (res) { ctx.refreshClock(); D.toast(k === 'live' ? 'Back to real time' : `Clock → ${W.formatWhen(res.now, res.now)}${res.sent ? ` · ${res.sent} message${res.sent > 1 ? 's' : ''} sent by Nudge` : ''}`); }
    });
    D.on(el, 'click', '#themeB', () => ctx.state.set({ theme: effTheme() === 'dark' ? 'light' : 'dark' }));
    D.on(el, 'click', '#setB', () => Dlg.settings(ctx));
    D.on(el, 'click', '#teamB', () => Team.open(ctx));
    D.on(el, 'click', '#meB', (e, b) => D.menu(b, [
      { label: 'Your profile…', run: () => Team.profile(ctx, ctx.actor()) },
      { label: 'Sign out', hint: ctx.account.email, run: () => ctx.account.signOut() },
    ]));
    D.on(el, 'click', '#dataB', (e, b) => {
      const can = p => !!ctx.state.get().perms[p];
      D.menu(b, [
        { label: 'Export leads (CSV)', run: () => ctx.dataAction('csv'), disabled: !can('data.export') },
        { label: 'Download backup (JSON)', run: () => ctx.dataAction('backup'), disabled: !can('data.export') },
        { label: 'Restore from backup…', run: () => ctx.pickRestore(), disabled: !can('data.restore') },
        'sep',
        { label: remote ? 'Replace with sample data…' : 'Reset demo data', run: () => ctx.dataAction('reset'), disabled: !can('data.reset'), danger: true },
        { label: remote ? 'Delete all leads…' : 'Start empty workspace', run: () => ctx.dataAction('empty'), disabled: !can('data.reset'), danger: true },
        'sep',
        { label: 'Diagnostics & tests…', run: () => Dlg.data(ctx), hint: 'Run tests' },
      ]);
    });
  },
};
