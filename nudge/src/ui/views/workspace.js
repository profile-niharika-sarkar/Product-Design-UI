/* ui/views/workspace · head, KPI tiles, tabs, tab router */

import D from '../dom.js';
import Dlg from './dialogs.js';
import Pipeline from './pipeline.js';
import FollowUps from './followups.js';
import Outbox from './outbox.js';
import Insights from './insights.js';
import Activity from './activity.js';

export default {
  mount(ctx) {
    const { esc, icon } = D;
    const TABS = [
      { id: 'pipeline', label: 'Pipeline', view: Pipeline, desc: 'Drag cards between stages, or focus a card and press Shift + ←/→. Click a card for details.' },
      { id: 'followups', label: 'Follow-ups', view: FollowUps, desc: 'Every open follow-up, plus leads that have gone quiet with nothing scheduled.' },
      { id: 'outbox', label: 'Sent by Nudge', view: Outbox, desc: 'Auto-replies to new customers, follow-up nudges and morning digests that Nudge sent on WhatsApp.' },
      { id: 'insights', label: 'Insights', view: Insights, desc: 'Pipeline health, conversion over the last 30 days and how each person is doing.' },
      { id: 'activity', label: 'Activity', view: Activity, desc: 'Everything that happened, newest first.' },
    ];
    ctx.state.select(s => ({ actorId: s.actorId, team: s.team, can: s.perms['lead.create'] }), ({ actorId, can }) => {
      const a = ctx.actor();
      D.$('#whead').innerHTML = `<div><h1>Pipeline workspace</h1><p>Acting as <b>${esc(a.name)}</b> · ${a.role === 'owner' ? 'Owner' : 'Sales member'}${ctx.api.kind === 'remote' ? '' : ' — switch with the persona buttons beside the phone.'}</p></div>
        <div class="acts"><button type="button" class="btn primary" id="addLeadB" ${can ? '' : 'disabled title="Your role cannot add leads"'}>${icon('plus')}Add lead</button></div>`;
    });
    D.on(D.$('#whead'), 'click', '#addLeadB', () => Dlg.addLead(ctx));

    // KPI tiles
    ctx.bind(s => ({ v: s.version, m: s.minute, a: s.actorId, cur: s.config.currency }), () => ctx.api.call('kpis', { actorId: ctx.actorId() }), k => {
      if (!k) return;
      const f = ctx.fmt;
      const tiles = [
        { lbl: 'Open pipeline', v: f.moneyShort(k.openValue), sub: `${k.openCount} open lead${k.openCount === 1 ? '' : 's'}`, go: ['pipeline'], tone: '' },
        { lbl: 'Due today', v: k.dueToday, sub: k.dueToday ? 'follow-ups left today' : 'nothing else today', go: ['followups'], tone: k.dueToday ? 'amber' : '' },
        { lbl: 'Overdue', v: k.overdue, sub: k.overdue ? 'need attention now' : 'all caught up', go: ['followups'], tone: k.overdue ? 'red' : '' },
        { lbl: 'Won · 30 days', v: f.moneyShort(k.wonValue), sub: `${k.wonCount} deal${k.wonCount === 1 ? '' : 's'} closed`, go: ['insights'], tone: k.wonCount ? 'acc' : '' },
        { lbl: 'Win rate · 30 days', v: k.winRate == null ? '—' : f.pct(k.winRate), sub: k.closedCount ? `${k.closedCount} decided deals` : 'no closed deals yet', go: ['insights'], tone: '' },
      ];
      D.$('#kpis').innerHTML = tiles.map(t => `<button type="button" class="kpi ${t.tone}" data-go="${t.go[0]}" aria-label="${esc(t.lbl)}: ${esc(t.v)}, ${esc(t.sub)}. Open ${esc(TABS.find(x => x.id === t.go[0]).label)}">
        <span class="lbl">${t.tone === 'red' || t.tone === 'amber' ? `<i class="dot" style="background:var(--${t.tone})"></i>` : ''}${esc(t.lbl)}</span><b>${esc(t.v)}</b><small>${esc(t.sub)}</small></button>`).join('');
    });
    D.on(D.$('#kpis'), 'click', '[data-go]', (e, b) => { ctx.state.set({ tab: b.dataset.go }); D.$('#tabs [aria-selected=true]').focus(); });

    // tabs with live counts
    ctx.bind(s => ({ tab: s.tab, v: s.version, m: s.minute }), () => ctx.api.call('kpis', { actorId: ctx.actorId() }).catch(() => null), (k, { tab }) => {
      const t = TABS.find(x => x.id === tab) || TABS[0];
      D.$('#tabs').innerHTML = TABS.map(x => {
        const n = x.id === 'followups' && k ? k.overdue + k.dueToday : 0;
        return `<button type="button" role="tab" class="tab" id="tab-${x.id}" aria-controls="view" aria-selected="${x.id === t.id}" tabindex="${x.id === t.id ? 0 : -1}" data-tab="${x.id}">${esc(x.label)}${n ? `<span class="cnt ${k.overdue ? 'red' : ''}" aria-label="${n} due">${n}</span>` : ''}</button>`;
      }).join('');
      D.$('#desc').textContent = t.desc;
      D.$('#view').setAttribute('aria-labelledby', 'tab-' + t.id);
    });
    const tabsEl = D.$('#tabs');
    D.on(tabsEl, 'click', '[data-tab]', (e, b) => ctx.state.set({ tab: b.dataset.tab }));
    tabsEl.addEventListener('keydown', e => {
      const ids = TABS.map(t => t.id), i = ids.indexOf(ctx.state.get().tab);
      const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ids.length - 1 }[e.key];
      if (n == null) return;
      e.preventDefault();
      ctx.state.set({ tab: ids[(n + ids.length) % ids.length] });
      requestAnimationFrame(() => D.$('#tabs [aria-selected=true]').focus());
    });

    // tab router: mount one view at a time
    let unmount = null;
    ctx.state.select(s => s.tab, tab => {
      if (unmount) unmount();
      const t = TABS.find(x => x.id === tab) || TABS[0];
      D.$('#view').innerHTML = '';
      unmount = t.view.mount(D.$('#view'), ctx);
    });
  },
};
