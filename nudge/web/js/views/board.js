// Pipeline board: server-side filtering/sorting, per-column paging ("Show more"), drag and drop, add-lead form.
import { $, $$, esc, on, morph } from '../lib/dom.js';

export function mountBoard(ctx) {
  const { st, be, f, actions } = ctx;
  const view = $('#view');
  const active = () => st.get().tab === 'board';
  let qTimer = 0;

  const ownerOpts = (team, sel) => team.map((t) => `<option value="${esc(t.phone)}" ${t.phone === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('');

  function card(c) {
    const late = c.next_due != null && c.next_due < be.now(), s = c.score;
    return `<div class="card" draggable="true" data-id="${c.id}">
      <div class="top"><button class="nm" data-cardopen="${c.id}" aria-label="${esc(c.name)}, ${esc(f.stage(c.stage))}${c.next_due ? ', follow-up ' + esc(f.when(c.next_due)) : ''}">${esc(c.name)}</button><button class="kebab" data-menu="${c.id}" aria-label="Actions for ${esc(c.name)}" aria-haspopup="menu">···</button></div>
      <div class="sub">${c.phone ? esc(f.phone(c.phone)) : 'No number'} · ${c.source === 'whatsapp' ? 'via WhatsApp' : 'added by team'}</div>
      <div class="foot">${c.owner ? `<span class="ownr" title="Owner: ${esc(f.nameOf(c.owner))}" aria-label="Owner ${esc(f.nameOf(c.owner))}">${esc(f.nameOf(c.owner)[0])}</span>` : '<span class="ownr" title="Unassigned" aria-label="Unassigned">?</span>'}${s ? `<span class="tag ${s.label.toLowerCase()}" title="Priority ${s.n}: ${esc(s.why.join(', '))}">${s.label}</span>` : ''}
        ${c.next_due ? `<span class="tag ${late ? 'late' : 'due'}">${late ? 'Overdue · ' : 'Next: '}${esc(f.when(c.next_due))}</span>` : ''}
        ${c.value ? `<span class="tag val">${esc(f.money(c.value))}</span>` : ''}${c.cold ? '<span class="tag cold">Going cold</span>' : ''}${c.lost_reason ? `<span class="tag cool">${esc(c.lost_reason)}</span>` : ''}</div></div>`;
  }

  st.select((s) => ({ tab: s.tab, data: s.data.board, ui: s.board, add: s.addPane, team: s.settings?.team, me: s.settings?.me, clock: s.clock }), ({ data, ui, add, team, me }) => {
    if (!active() || !data) return;
    const cols = data.columns, cur = ui.stage || cols[0].stage;
    morph(view, `
      <div class="bar2">
        <input type="search" id="q" placeholder="Search name or number" value="${esc(ui.q)}" aria-label="Search leads">
        <select id="fOwner" aria-label="Owner"><option value="all">Everyone’s leads</option>${ownerOpts(team, ui.owner)}<option value="none" ${ui.owner === 'none' ? 'selected' : ''}>Unassigned</option></select>
        <select id="fFilter" aria-label="Show">${[['all', 'All leads'], ['hot', 'Hot priority'], ['overdue', 'Follow-up overdue'], ['cold', 'Going cold']].map(([k, l]) => `<option value="${k}" ${ui.filter === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select id="fSort" aria-label="Sort by">${[['priority', 'Sort: priority'], ['due', 'Sort: next follow-up'], ['recent', 'Sort: recent activity'], ['value', 'Sort: deal value'], ['name', 'Sort: name']].map(([k, l]) => `<option value="${k}" ${ui.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        ${data.filtered ? '<button class="btn" id="clearF">Clear filters</button>' : ''}
        ${ctx.can('lead.create') ? `<button class="btn p" id="addT" aria-expanded="${!!add}">${add ? 'Close' : 'Add lead'}</button>` : ''}
      </div>
      ${add ? `<form class="addl" id="addF">
        <label class="f">Name<input id="aName" name="name" required maxlength="80" value="${esc(add.name)}"></label>
        <label class="f">WhatsApp number<input id="aPhone" name="phone" inputmode="tel" value="${esc(add.phone)}"></label>
        <label class="f">Owner<select name="owner" ${ctx.can('lead.assign') ? '' : 'disabled'}>${ownerOpts(team, me.phone)}</select></label>
        <label class="f">Note<input id="aNote" name="note" value="${esc(add.note)}"></label>
        <button class="btn p">Save lead</button>
        <div id="dupe" class="dupe ${add.dupe ? (add.dupe.block ? 'block' : '') : 'hide'}" role="alert">${add.dupe?.html || ''}</div></form>` : ''}
      <div class="stagebar" role="group" aria-label="Stage">${cols.map((c) => `<button class="btn sm" data-stagebar="${esc(c.stage)}" aria-pressed="${cur === c.stage}">${esc(c.label)} ${c.total}</button>`).join('')}</div>
      <div class="board" style="--cols:${cols.length}">${cols.map((c) => `<div class="col ${cur === c.stage ? 'cur' : ''}" data-col="${esc(c.stage)}" aria-label="${esc(c.label)}"><h3>${esc(c.label)}<span>${c.total}${data.filtered ? ' shown' : ''}</span></h3><div class="drop">Drop to move to ${esc(c.label)}</div>
        ${c.leads.map(card).join('') || `<div class="empty">${data.filtered ? 'No leads match' : 'Nobody here yet'}</div>`}
        ${c.total > c.leads.length ? `<button class="btn sm more" data-more="1">Show ${Math.min(30, c.total - c.leads.length)} more of ${c.total}</button>` : ''}</div>`).join('')}</div>`);
  });

  // Duplicate check while typing, against the server's indexed search (not a full client-side scan).
  async function checkDupe() {
    const add = st.get().addPane; if (!add) return null;
    const name = add.name.trim(), phone = f.normPhone(add.phone);
    let dupe = null;
    if (phone && phone.length >= 10) {
      const hit = (await be.call('board', { q: phone.slice(-10), limit: 1 })).columns.flatMap((c) => c.leads).find((c) => c.phone === phone);
      if (hit) dupe = { block: true, id: hit.id, html: `<b>${esc(hit.name)}</b> already has this number. <button class="btn sm" type="button" data-open="${hit.id}">Open ${esc(hit.name)}</button>` };
    }
    const first = name.split(/\s+/)[0];
    if (!dupe && first.length >= 3) {
      const hits = (await be.call('board', { q: first, limit: 3 })).columns.flatMap((c) => c.leads).filter((c) => c.name.toLowerCase().split(/\s+/)[0] === first.toLowerCase());
      if (hits.length) dupe = { block: false, html: `Possible duplicate: ${hits.slice(0, 3).map((c) => `<button class="btn sm" type="button" data-open="${c.id}">${esc(c.name)} ${c.phone ? '· ' + esc(f.phone(c.phone).slice(-5)) : ''}</button>`).join(' ')} You can still save a new lead.` };
    }
    if (st.get().addPane) st.patch('addPane', { dupe });
    return dupe;
  }
  let dupeTimer = 0;

  on(view, 'input', '#q', (el) => { if (!active()) return; st.patch('board', { q: el.value }); clearTimeout(qTimer); qTimer = setTimeout(() => ctx.refresh({ lead: false }), 200); });
  on(view, 'input', '#addF input', () => {
    const fm = $('#addF'); st.patch('addPane', { name: fm.name.value, phone: fm.phone.value, note: fm.note.value });
    clearTimeout(dupeTimer); dupeTimer = setTimeout(checkDupe, 250);
  });
  on(view, 'change', '#fOwner,#fFilter,#fSort', (el) => {
    if (!active()) return;
    actions.setFilter('board', { [{ fOwner: 'owner', fFilter: 'filter', fSort: 'sort' }[el.id]]: el.value, limit: 30 });
  });
  on(view, 'click', 'button', (b, e) => {
    if (!active()) return;
    if (b.id === 'clearF') return actions.setFilter('board', { q: '', owner: 'all', filter: 'all', limit: 30 });
    if (b.id === 'addT') { st.set({ addPane: st.get().addPane ? null : { name: '', phone: '', note: '', dupe: null } }); if (st.get().lead.id) actions.closeLead(); $('#aName')?.focus(); return; }
    if (b.dataset.stagebar) return st.patch('board', { stage: b.dataset.stagebar });
    if (b.dataset.more) return actions.setFilter('board', { limit: st.get().board.limit + 30 });
    if (b.dataset.menu) { e.stopPropagation(); const id = +b.dataset.menu; const lead = st.get().data.board.columns.flatMap((c) => c.leads).find((c) => c.id === id); return ctx.openMenu(lead, b); }
    if (b.dataset.cardopen) return actions.openLead(+b.dataset.cardopen);
    if (b.dataset.open) return actions.openLead(+b.dataset.open);
  });
  on(view, 'click', '.card', (c, e) => { if (active() && !e.target.closest('button')) actions.openLead(+c.dataset.id); });
  on(view, 'submit', '#addF', async (fm, e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(fm));
    if (!v.name.trim()) return;
    if ((await checkDupe())?.block) return $('#dupe button')?.focus();
    const r = await actions.run('addLead', { name: v.name, phone: v.phone, owner: v.owner || undefined, note: v.note }, { then: () => st.set({ addPane: null }) });
    if (r?.contact) actions.openLead(r.contact.id);
  });

  // Drag a card between columns.
  view.addEventListener('dragstart', (e) => { const c = e.target.closest?.('.card'); if (c) { e.dataTransfer.setData('text/plain', c.dataset.id); e.dataTransfer.effectAllowed = 'move'; c.classList.add('dragging'); } });
  view.addEventListener('dragend', () => $$('.dragging,.over').forEach((x) => x.classList.remove('dragging', 'over')));
  view.addEventListener('dragover', (e) => { const col = e.target.closest?.('.col'); if (col) { e.preventDefault(); $$('.col.over').forEach((x) => x !== col && x.classList.remove('over')); col.classList.add('over'); } });
  view.addEventListener('dragleave', (e) => { const col = e.target.closest?.('.col'); if (col && !col.contains(e.relatedTarget)) col.classList.remove('over'); });
  view.addEventListener('drop', (e) => {
    const col = e.target.closest?.('.col'); if (!col) return;
    e.preventDefault(); col.classList.remove('over');
    const id = +e.dataTransfer.getData('text/plain');
    if (!st.get().data.board.columns.some((c) => c.leads.some((l) => l.id === id))) return ctx.toast('That lead no longer exists. Nothing was changed.');
    ctx.moveTo(id, col.dataset.col);
  });
}
