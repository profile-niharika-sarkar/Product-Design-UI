/* ui/views/pipeline · Kanban board */

import D from '../dom.js';
import W from '../../core/when.js';

export default {
  mount(el, ctx) {
    const { esc, icon } = D, f0 = ctx.state.get().filters, team = ctx.state.get().team;
    el.innerHTML = `<div class="toolbar">
      <div class="search">${icon('search')}<input type="search" id="q" placeholder="Search name or number" aria-label="Search leads" value="${esc(f0.q)}"></div>
      <select id="fOwner" aria-label="Owner"><option value="all">Everyone's leads</option><option value="me">My leads</option>${team.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}</select>
      <select id="fTier" aria-label="Priority"><option value="all">Any priority</option><option value="hot">Hot</option><option value="warm">Warm</option><option value="cold">Cold / quiet</option><option value="overdue">Overdue follow-up</option></select>
      <select id="fSort" aria-label="Sort cards"><option value="priority">Sort: priority</option><option value="value">Sort: value</option><option value="next">Sort: next follow-up</option><option value="recent">Sort: recently updated</option><option value="name">Sort: name</option></select>
    </div><div class="stagepick" id="stagepick" role="tablist" aria-label="Stage"></div><div class="board" id="board" aria-label="Pipeline board"></div>`;
    D.$('#fOwner', el).value = f0.owner; D.$('#fTier', el).value = f0.tier; D.$('#fSort', el).value = f0.sort;
    const board = D.$('#board', el);
    let qt = null;
    el.addEventListener('input', e => { if (e.target.id === 'q') { clearTimeout(qt); qt = setTimeout(() => ctx.state.setIn('filters.q', e.target.value), 140); } });
    el.addEventListener('change', e => { const k = { fOwner: 'owner', fTier: 'tier', fSort: 'sort' }[e.target.id]; if (k) ctx.state.batch(() => { ctx.state.setIn('filters.' + k, e.target.value); ctx.state.set({ limits: {} }); }); });

    const off = ctx.bind(s => ({ v: s.version, m: s.minute, a: s.actorId, f: s.filters, l: s.limits, ms: s.mobileStage, cfg: s.config, can: s.perms['lead.move'] }),
      ({ a, f, l }) => ctx.api.call('board', { actorId: a, ...f, limits: l }), (b, { ms, can }) => {
        if (!b) return;
        const now = ctx.api.now(), fmt = ctx.fmt;
        const mobile = ms && b.columns.some(c => c.stage.id === ms) ? ms : b.columns[0].stage.id;
        D.$('#stagepick', el).innerHTML = b.columns.map(c => `<button type="button" class="btn sm ${c.stage.id === mobile ? 'primary' : ''}" role="tab" aria-selected="${c.stage.id === mobile}" data-mstage="${esc(c.stage.id)}">${esc(c.stage.label)} · ${c.total}</button>`).join('');
        const focusId = document.activeElement && document.activeElement.closest && document.activeElement.closest('.card') ? document.activeElement.dataset.id : null;
        board.innerHTML = b.columns.map(c => `<section class="col ${c.stage.type !== 'open' ? 'term' : ''} ${c.stage.id === mobile ? 'on' : ''}" data-stage="${esc(c.stage.id)}" aria-label="${esc(c.stage.label)}, ${c.total} leads">
          <header class="col-h"><h3>${esc(c.stage.label)}</h3><span class="c num">${c.total}</span><span class="s num">${c.sum ? fmt.moneyShort(c.sum) : ''}</span></header>
          <div class="col-b">${c.items.map(x => card(x, now, fmt, can)).join('') || `<div class="col-empty">${f0 && (ctx.state.get().filters.q || ctx.state.get().filters.tier !== 'all') ? 'No matches' : can ? 'Drop a lead here' : 'Empty'}</div>`}</div>
          ${c.hasMore ? `<button type="button" class="more" data-more="${esc(c.stage.id)}">Show ${Math.min(c.remaining, ctx.state.get().config.boardPageSize)} more of ${c.remaining}</button>` : ''}</section>`).join('');
        if (focusId) { const n = board.querySelector(`.card[data-id="${CSS.escape(focusId)}"]`); n && n.focus(); }
      });
    function card(c, now, fmt, can) {
      const closed = c.stageType !== 'open';
      const meta = closed
        ? (c.stageType === 'won' ? `<span>Won ${esc(W.formatDate(c.wonAt || c.closedAt, now))}</span>` : `<span>${esc(c.lostReason || 'Lost')}</span>`) + `<span>· ${esc(c.ownerName.split(' ')[0])}</span>`
        : `<span class="score" title="Priority score · ${esc(c.tier)}"><i class="dot ${c.tier}" aria-hidden="true"></i>${c.score}</span><span>· ${esc(c.ownerName.split(' ')[0])}</span><span title="Last activity">· ${esc(W.relative(c.lastTouchAt, now).replace(' ago', ''))}</span>${c.source === 'WhatsApp' ? `<span title="Came in on WhatsApp">· WA</span>` : ''}`;
      const next = !closed && c.next ? `<div class="card-n ${c.overdue ? 'over' : c.dueToday ? 'due' : ''}">${icon('clock')}${c.overdue ? 'Overdue · ' : ''}${esc(W.formatWhen(c.next.at, now))}</div>` : (!closed && c.cold ? `<div class="card-n">${icon('clock')}Quiet ${Math.floor(c.quietDays)}d — no follow-up</div>` : '');
      const label = `${c.name}, ${c.value ? fmt.money(c.value) : 'no value'}${closed ? '' : `, priority ${c.score} (${c.tier})`}${c.overdue ? ', follow-up overdue' : ''}`;
      return `<article class="card" draggable="${can ? 'true' : 'false'}" tabindex="0" role="button" data-id="${esc(c.id)}" aria-label="${esc(label)}">
        <div class="card-t"><b>${esc(c.name)}</b><span class="val num">${c.value ? fmt.moneyShort(c.value) : ''}</span></div><div class="card-m">${meta}</div>${next}</article>`;
    }

    // interactions
    D.on(el, 'click', '[data-mstage]', (e, b) => ctx.state.set({ mobileStage: b.dataset.mstage }));
    D.on(el, 'click', '[data-more]', (e, b) => { const id = b.dataset.more, cur = ctx.state.get().limits[id] || ctx.state.get().config.boardPageSize; ctx.state.setIn(['limits', id], cur + ctx.state.get().config.boardPageSize); });
    D.on(board, 'click', '.card', (e, c) => ctx.openLead(c.dataset.id));
    D.on(board, 'keydown', '.card', (e, c) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ctx.openLead(c.dataset.id); return; }
      if (e.shiftKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        const stages = ctx.state.get().config.stages, cur = c.closest('.col').dataset.stage, i = stages.findIndex(s => s.id === cur);
        const next = stages[i + (e.key === 'ArrowRight' ? 1 : -1)];
        if (next) ctx.moveLead(c.dataset.id, next.id);
      }
    });
    let dragId = null;
    board.addEventListener('dragstart', e => { const c = e.target.closest('.card'); if (!c) return; dragId = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); requestAnimationFrame(() => c.classList.add('dragging')); });
    board.addEventListener('dragend', () => { dragId = null; D.$$('.dragging,.over', board).forEach(n => n.classList.remove('dragging', 'over')); });
    board.addEventListener('dragover', e => { const col = e.target.closest('.col'); if (!col || !dragId) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; D.$$('.col.over', board).forEach(n => n !== col && n.classList.remove('over')); col.classList.add('over'); });
    board.addEventListener('dragleave', e => { const col = e.target.closest('.col'); if (col && !col.contains(e.relatedTarget)) col.classList.remove('over'); });
    board.addEventListener('drop', e => { const col = e.target.closest('.col'); if (!col) return; e.preventDefault(); const id = e.dataTransfer.getData('text/plain') || dragId; col.classList.remove('over'); if (id) ctx.moveLead(id, col.dataset.stage); });
    return () => { off(); clearTimeout(qt); };
  },
};
