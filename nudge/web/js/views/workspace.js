// Workspace frame: who you are, KPI tiles and tabs. Each tab view renders itself into #view when active.
import { $, esc, on } from '../lib/dom.js';

export const TABS = [
  ['board', 'Pipeline', 'Every lead by stage. Drag a card, or use its ⋯ menu, to move, assign, edit or delete it.'],
  ['follow', 'Follow-ups', 'Reminders the team set in chat or here. Nudge messages the owner at the due time; overdue ones also appear in the morning digest.'],
  ['outbox', 'Sent by Nudge', 'Every WhatsApp message Nudge sent: replies, reminders, team alerts and morning digests, with delivery status.'],
  ['insights', 'Insights', 'How leads convert, where they come from and who is closing them.'],
  ['activity', 'Activity', 'Who changed what, across all leads, newest first.'],
];

export function mountWorkspace(ctx) {
  const { st, f, actions } = ctx;

  st.select((s) => s.settings?.me, (me) => {
    $('#actor').innerHTML = me ? `<span class="muted">Working as</span> <b>${esc(me.name)}</b> <span class="role ${me.role === 'owner' ? '' : 'mem'}">${me.role === 'owner' ? 'Owner' : 'Member'}</span>` : '';
  });

  st.select((s) => ({ k: s.data.kpis, cfg: s.settings?.config }), ({ k, cfg }) => {
    if (!k) return;
    const open = cfg.stages.filter((x) => x.open).map((x) => x.label).join(', ');
    $('#kpis').innerHTML = [
      ['', k.openLeads, 'Open leads', open, 'kpi-open'],
      [k.overdue ? 'r' : '', k.overdue, 'Overdue', 'Past their due time', 'kpi-over'],
      [k.dueToday ? 'a' : '', k.dueToday, 'Due later today', 'Still to happen today', 'kpi-today'],
      ['g', f.money(k.wonValue), 'Won', `${k.won} deal${k.won === 1 ? '' : 's'} closed`, 'kpi-won'],
      ['', k.cold, 'Going cold', `Quiet for ${cfg.digest.staleDays}+ days`, 'kpi-cold'],
    ].map(([c, v, l, sub, id]) => `<button class="kpi ${c}" id="${id}"><b>${esc(v)}</b><span>${l}</span><small>${esc(sub)}</small></button>`).join('');
  });

  st.select((s) => ({ tab: s.tab, k: s.data.kpis }), ({ tab, k }) => {
    const cnt = k ? { board: k.openLeads, follow: k.openFollowUps, outbox: k.sent } : {};
    $('#tabs').innerHTML = TABS.map(([id, l]) => `<button class="tab" role="tab" id="tab-${id}" aria-selected="${tab === id}" aria-controls="view" tabindex="${tab === id ? 0 : -1}" data-tab="${id}">${l}${cnt[id] != null ? `<i>${cnt[id]}</i>` : ''}</button>`).join('');
    $('#desc').textContent = TABS.find((t) => t[0] === tab)[2];
    $('#view').setAttribute('aria-labelledby', 'tab-' + tab);
  });

  on($('#kpis'), 'click', '.kpi', async (b) => {
    const go = {
      'kpi-open': ['board', { board: { filter: 'all', q: '', owner: 'all' } }], 'kpi-over': ['follow', { fu: { group: 'overdue' } }],
      'kpi-today': ['follow', { fu: { group: 'today' } }], 'kpi-won': ['insights', {}], 'kpi-cold': ['board', { board: { filter: 'cold' } }],
    }[b.id];
    await actions.setTab(...go);
    $('#tab-' + st.get().tab)?.focus();
  });
  on($('#tabs'), 'click', '[data-tab]', (b) => actions.setTab(b.dataset.tab));
  $('#tabs').addEventListener('keydown', async (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = TABS.findIndex((t) => t[0] === st.get().tab), n = (i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
    await actions.setTab(TABS[n][0]);
    $('#tab-' + TABS[n][0])?.focus();
  });
}
