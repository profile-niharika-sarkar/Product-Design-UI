/* ui/views/outbox · Sent by Nudge */

import D from '../dom.js';
import W from '../../core/when.js';

export default {
  mount(el, ctx) {
    const { esc } = D;
    const KINDS = [['all', 'All'], ['auto-reply', 'Auto-replies'], ['reminder', 'Follow-up nudges'], ['digest', 'Morning digests']];
    const TAG = { 'auto-reply': ['acc', 'Auto-reply'], reminder: ['amber', 'Nudge'], digest: ['', 'Digest'] };
    // Signed in, say plainly whether each message really went out on WhatsApp.
    const STATUS = { sent: ['acc', 'Sent'], queued: ['', 'Sending'], failed: ['red', 'Failed'], simulated: ['', 'Simulated'], not_connected: ['', 'Not sent · WhatsApp not connected'], no_phone: ['amber', 'Not sent · no number'] };
    const status = m => STATUS[m.status] ? ` <span class="tag ${STATUS[m.status][0]}" title="${esc(m.error || '')}">${STATUS[m.status][1]}</span>${m.error ? ` <small class="faint">${esc(m.error)}</small>` : ''}` : '';
    const openTxt = new Set();   // messages expanded by the reader survive re-renders
    el.innerHTML = `<div class="toolbar"><div class="seg" role="group" aria-label="Message type" id="obSeg"></div></div><div id="obBody"></div>`;
    const off = ctx.bind(s => ({ v: s.version, a: s.actorId, o: s.outbox }), ({ a, o }) => ctx.api.call('outbox', { actorId: a, ...o }), (r, { o }) => {
      D.$('#obSeg', el).innerHTML = KINDS.map(([k, l]) => `<button type="button" aria-pressed="${o.kind === k}" data-kind="${k}">${l}</button>`).join('');
      if (!r) return;
      const now = ctx.api.now();
      D.$('#obBody', el).innerHTML = `<div class="list">${r.items.length ? r.items.map(m => `<div class="row"><span class="tag ${TAG[m.kind][0]}">${TAG[m.kind][1]}</span>
        <div class="main"><b>To ${esc(m.toName || m.to)}${m.kind === 'auto-reply' ? ` <span class="faint" style="font-weight:400">· ${esc(m.to)}</span>` : ''}${status(m)}</b><span class="out-txt" role="button" tabindex="0" data-ob-id="${esc(m.id)}" aria-expanded="${openTxt.has(m.id)}" title="${openTxt.has(m.id) ? 'Show less' : 'Show full message'}">${esc(m.text)}</span></div>
        <span class="when" title="${esc(W.fullText(m.at))}">${esc(W.formatWhen(m.at, now))}</span>${m.contactId ? `<div class="acts"><button type="button" class="btn sm ghost" data-open="${esc(m.contactId)}">Lead</button></div>` : ''}</div>`).join('') : `<div class="empty">Nothing sent yet. ${ctx.api.kind === 'remote' ? 'Auto-replies, follow-up nudges and morning digests show up here.' : 'Message the business as a new customer, or fast-forward the clock.'}</div>`}</div>
        ${r.hasMore ? `<div style="text-align:center;margin-top:10px"><button type="button" class="more" data-obmore>Show more (${r.total - r.items.length} left)</button></div>` : ''}`;
    });
    D.on(el, 'click', '[data-kind]', (e, b) => ctx.state.set({ outbox: { kind: b.dataset.kind, limit: 20 } }));
    D.on(el, 'click', '[data-obmore]', () => ctx.state.setIn('outbox.limit', n => n + 20));
    const toggleTxt = t => { const id = t.dataset.obId, open = !openTxt.has(id); if (open) openTxt.add(id); else openTxt.delete(id); t.setAttribute('aria-expanded', String(open)); t.title = open ? 'Show less' : 'Show full message'; };
    D.on(el, 'click', '.out-txt', (e, t) => toggleTxt(t));
    D.on(el, 'keydown', '.out-txt', (e, t) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleTxt(t); } });
    D.on(el, 'click', '[data-open]', (e, b) => ctx.openLead(b.dataset.open));
    return off;
  },
};
