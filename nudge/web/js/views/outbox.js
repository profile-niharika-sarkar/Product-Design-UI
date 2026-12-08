import { $, esc, wa, on, morph } from '../lib/dom.js';

const KINDS = [['all', 'All'], ['nudge', 'Reminders'], ['digest', 'Digests'], ['alert', 'Team alerts'], ['reply', 'Replies']];
const LABEL = { reply: 'Reply', nudge: 'Reminder', digest: 'Morning digest', alert: 'Team alert' };
const STATUS = (s) => (s === 'sent' ? ['ok', 'Delivered'] : s === 'dry' ? ['cool', 'Dry run (not sent)'] : s === 'demo' ? ['ok', 'Delivered (demo)'] : ['late', s.replace(/^error:/, 'Failed: ')]);

export function mountOutbox(ctx) {
  const { st, f, actions } = ctx;
  const view = $('#view'), active = () => st.get().tab === 'outbox';
  st.select((s) => ({ tab: s.tab, data: s.data.outbox, ui: s.ob }), ({ data, ui }) => {
    if (!active() || !data) return;
    const total = Object.values(data.counts).reduce((a, n) => a + n, 0);
    morph(view, `<div class="pills" role="group" aria-label="Type">${KINDS.map(([k, l]) => `<button class="btn sm" data-ob="${k}" aria-pressed="${ui.kind === k}">${l} ${k === 'all' ? total : data.counts[k] || 0}</button>`).join('')}</div>
      <div class="panel">${data.items.map((o) => { const [cls, txt] = STATUS(o.status); return `<div class="row" style="align-items:flex-start"><div class="g"><span class="kind ${esc(o.kind)}">${LABEL[o.kind] || esc(o.kind)}</span> to <b>${esc(f.nameOf(o.to_phone, ctx.be.customerName(o.to_phone)))}</b> <span class="muted" style="font-size:var(--t-xs)">· ${esc(f.full(o.ts))} · <span class="tag ${cls}">${esc(txt)}</span></span><div class="ob">${wa(o.text)}</div></div></div>`; }).join('')
        || `<div class="empty">Nothing of this type sent yet.${ctx.be.clock ? ' Use “Next reminder” to fast-forward to one.' : ''}</div>`}</div>`);
  });
  on(view, 'click', '[data-ob]', (b) => active() && actions.setFilter('ob', { kind: b.dataset.ob }));
}
