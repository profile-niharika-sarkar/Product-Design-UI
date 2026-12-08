import { $, esc, on, morph } from '../lib/dom.js';

const VERB = { created: 'created', note: 'noted', inbound: 'messaged', stage: 'moved', reminder: 'scheduled' };

export function mountActivity(ctx) {
  const { st, f, actions } = ctx;
  const view = $('#view'), active = () => st.get().tab === 'activity';
  st.select((s) => ({ tab: s.tab, data: s.data.activity, ui: s.act, team: s.settings?.team }), ({ data, ui, team }) => {
    if (!active() || !data) return;
    const who = [['all', 'Everyone'], ...team.map((t) => [t.phone, t.name]), ['system', 'Customers & system']];
    morph(view, `<div class="pills" role="group" aria-label="Person">${who.map(([k, l]) => `<button class="btn sm" data-who2="${esc(k)}" aria-pressed="${ui.by === k}">${esc(l)}</button>`).join('')}</div>
      <div class="panel">${data.items.map((e) => `<div class="row"><div class="g"><b>${e.by ? esc(f.nameOf(e.by)) : e.kind === 'inbound' ? esc(e.cname || 'Customer') : 'Nudge'}</b> <span class="muted">${VERB[e.kind] || esc(e.kind)}</span> ${e.cname ? `<button class="btn sm" data-open="${e.contact_id}">${esc(e.cname)}</button>` : ''}<small>${esc(e.text)} · ${esc(f.full(e.ts))}</small></div></div>`).join('') || '<div class="empty">No activity yet.</div>'}
      ${data.more ? '<button class="btn more" data-actmore="1">Show older activity</button>' : ''}</div>`);
  });
  on(view, 'click', '[data-who2]', (b) => active() && actions.setFilter('act', { by: b.dataset.who2, limit: 50 }));
  on(view, 'click', '[data-actmore]', () => active() && actions.setFilter('act', { limit: st.get().act.limit + 50 }));
  on(view, 'click', '[data-open]', (b) => active() && actions.openLead(+b.dataset.open));
}
