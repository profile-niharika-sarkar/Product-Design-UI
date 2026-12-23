/* ui/views/activity */

import D from '../dom.js';
import W from '../../core/when.js';

const ICON = { created: ['user', 'acc'], inbound: ['msg', 'acc'], note: ['note', ''], stage: ['move', ''], won: ['star', 'acc'], lost: ['flag', 'red'], reminder: ['alarm', 'amber'], 'reminder.done': ['check', 'acc'], 'reminder.moved': ['clock', 'amber'], updated: ['edit', ''], deleted: ['trash', 'red'] };
const evIcon = t => { const [i, c] = ICON[t] || ['note', '']; return `<span class="ev-ic ${c}">${D.icon(i)}</span>`; };
export default {
  evIcon,
  mount(el, ctx) {
    const { esc } = D;
    const TYPES = [['all', 'All'], ['stages', 'Leads & stages'], ['followups', 'Follow-ups'], ['notes', 'Notes'], ['whatsapp', 'WhatsApp']];
    el.innerHTML = `<div class="toolbar"><div class="seg" role="group" aria-label="Activity type" id="acSeg"></div></div><div id="acBody"></div>`;
    const off = ctx.bind(s => ({ v: s.version, a: s.actorId, f: s.activity, size: s.config.activityPageSize }), ({ a, f, size }) => ctx.api.call('activity', { actorId: a, type: f.type, limit: f.limit || size }), (r, { f }) => {
      D.$('#acSeg', el).innerHTML = TYPES.map(([k, l]) => `<button type="button" aria-pressed="${f.type === k}" data-type="${k}">${l}</button>`).join('');
      if (!r) return;
      const now = ctx.api.now();
      D.$('#acBody', el).innerHTML = `<div class="list">${r.items.length ? r.items.map(e => `<div class="row">${evIcon(e.type)}<div class="main"><span style="color:var(--ink)">${e.contactId ? `<button type="button" class="linkish" data-open="${esc(e.contactId)}">${esc(e.contactName)}</button> · ` : e.contactName && e.type !== 'deleted' ? `${esc(e.contactName)} · ` : ''}${esc(e.text)}</span><span>${esc(e.actorName || '')}</span></div><span class="when" title="${esc(W.fullText(e.at))}">${esc(W.relative(e.at, now))}</span></div>`).join('') : '<div class="empty">No activity yet.</div>'}</div>
        ${r.hasMore ? `<div style="text-align:center;margin-top:10px"><button type="button" class="more" data-acmore>Show more · ${r.total - r.items.length} older</button></div>` : ''}`;
    });
    D.on(el, 'click', '[data-type]', (e, b) => ctx.state.set({ activity: { type: b.dataset.type, limit: null } }));
    D.on(el, 'click', '[data-acmore]', () => { const s = ctx.state.get(); ctx.state.setIn('activity.limit', (s.activity.limit || s.config.activityPageSize) + s.config.activityPageSize); });
    D.on(el, 'click', '[data-open]', (e, b) => ctx.openLead(b.dataset.open));
    return off;
  },
};
