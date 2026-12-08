// Lead detail drawer: details, priority reasons, stage (won/lost forms), follow-ups, notes, timeline, delete.
import { $, esc, on } from '../lib/dom.js';
import { reminderRow, wireReminders } from './reminders.js';

export function mountDrawer(ctx) {
  const { st, f, actions } = ctx;
  const el = $('#drawer');
  const open = () => st.get().lead.id != null;

  st.select((s) => ({ lead: s.lead, resch: s.resch, settings: s.settings, clock: s.clock }), ({ lead, resch, settings }) => {
    el.classList.toggle('open', lead.id != null);
    if (lead.id == null) { el.innerHTML = ''; return; }
    const c = lead.detail, P = lead.pane || {};
    if (!c) { el.innerHTML = '<p class="muted">Loading…</p>'; return; }
    const cfg = settings.config, team = settings.team, s = c.score;
    const ownerOpts = (sel) => team.map((t) => `<option value="${esc(t.phone)}" ${t.phone === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
    const canDel = ctx.can('lead.delete');
    const focusId = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : null;
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:start"><h2 id="dTitle">${esc(c.name)}</h2><button class="btn" id="closeD">Close</button></div>
      <div class="meta">${c.phone ? esc(f.phone(c.phone)) : 'No number yet'} · ${c.source === 'whatsapp' ? 'Messaged on WhatsApp' : 'Added by team'} · Owner: ${c.owner ? esc(f.nameOf(c.owner)) : 'unassigned'}<br>Created ${esc(f.full(c.created))} · last activity ${esc(f.rel(c.last_touch))}</div>
      <div class="acts">${c.phone ? `<a class="btn p" style="text-decoration:none" href="https://wa.me/${esc(c.phone)}" target="_blank" rel="noopener">Open chat in WhatsApp</a>` : ''}${ctx.can('lead.update') ? `<button class="btn" id="editT" aria-expanded="${!!P.edit}">Edit details</button>` : ''}</div>
      ${P.edit ? `<form class="fm" id="editF"><label class="f grow">Name<input name="name" value="${esc(c.name)}" required maxlength="80"></label><label class="f grow">WhatsApp number<input name="phone" inputmode="tel" value="${esc(c.phone || '')}"></label><label class="f">Owner<select name="owner" ${ctx.can('lead.assign') ? '' : 'disabled'}><option value="">Unassigned</option>${ownerOpts(c.owner)}</select></label><div class="acts" style="width:100%"><button class="btn p">Save changes</button><button class="btn" type="button" id="editT2">Cancel</button></div><div id="editE" class="dupe block ${P.error ? '' : 'hide'}" role="alert" style="width:100%">${esc(P.error || '')}</div></form>` : ''}
      ${s ? `<div class="why"><span class="tag ${s.label.toLowerCase()}">${s.label} · priority ${s.n}</span> ${esc(s.why.join(' · '))}</div>` : ''}
      <div class="sec">Stage</div>
      <div class="stg" role="group" aria-label="Stage">${cfg.stages.map((x) => `<button class="btn" data-stage="${esc(x.id)}" aria-pressed="${c.stage === x.id}">${esc(x.label)}</button>`).join('')}</div>
      ${P.won ? `<form class="fm" id="wonF"><input id="wonV" name="value" inputmode="numeric" placeholder="Deal value in ${esc(cfg.business.currency)}" value="${c.value || ''}" class="grow" aria-label="Deal value"><button class="btn p">Mark won</button><button class="btn" type="button" data-cancel="1">Cancel</button></form>` : ''}
      ${P.lost != null ? `<form class="fm" id="lostF"><div class="pills" style="width:100%;margin:0" role="group" aria-label="Reason">${cfg.lostReasons.map((r) => `<button type="button" class="btn sm" data-reason="${esc(r)}" aria-pressed="${P.lost === r}">${esc(r)}</button>`).join('')}</div><input name="text" id="lostT" placeholder="Details (optional)" aria-label="Details"><button class="btn p">Mark lost</button><button class="btn" type="button" data-cancel="1">Cancel</button></form>` : ''}
      ${c.stage === 'lost' && c.lost_reason ? `<div class="why">Lost because: ${esc(c.lost_reason)}</div>` : ''}
      <div class="sec">Follow-ups</div>
      ${c.reminders.map((r) => reminderRow(ctx, { ...r, cname: c.name }, { inDrawer: true, editing: resch === r.id })).join('') || '<div class="empty" style="padding:0 0 6px">None scheduled.</div>'}
      ${ctx.can('reminder.manage') ? `<form class="fm" id="remF"><input id="rDue" type="datetime-local" name="due" value="${f.toInput(f.atHour(1, cfg.reminders.defaultHour))}" required aria-label="When"><input id="rText" name="text" placeholder="What to do" aria-label="What to do"><select id="rOwner" name="owner" aria-label="Nudge to">${ownerOpts(c.owner || settings.me.phone)}</select><button class="btn p">Set reminder</button></form>` : ''}
      <div class="sec">Timeline</div>
      ${ctx.can('lead.note') ? '<form class="fm" id="noteF"><input id="nText" name="text" placeholder="Add a note" required aria-label="Note" maxlength="2000"><button class="btn p">Save note</button></form>' : ''}
      <ul class="tl">${c.events.map((e) => `<li class="${esc(e.kind)}">${e.kind === 'inbound' ? '“' + esc(e.text) + '”' : esc(e.text)}<small>${esc(f.full(e.ts))}${e.by ? ' · ' + esc(f.nameOf(e.by)) : e.kind === 'inbound' ? ' · on WhatsApp' : ''}</small></li>`).join('')}</ul>
      <div class="sec">Danger zone</div>
      <button class="btn warn" id="delC" ${canDel ? '' : 'disabled'}>Delete lead</button>${canDel ? '' : '<p class="why">Only the owner can delete leads.</p>'}`;
    const want = focusId && document.getElementById(focusId);
    if (want) want.focus({ preventScroll: true });
    else if (P.won) $('#wonV')?.focus(); else if (P.lost != null) $('#lostT')?.focus(); else if (P.edit) el.querySelector('#editF input')?.focus();
    else if (!el.contains(document.activeElement)) $('#closeD').focus();
  });

  const id = () => st.get().lead.id, pane = () => st.get().lead.pane || {};
  on(el, 'click', 'button', (b) => {
    if (b.id === 'closeD') return actions.closeLead();
    if (b.id === 'editT' || b.id === 'editT2') return actions.leadPane(pane().edit ? null : { edit: true });
    if (b.dataset.cancel) return actions.leadPane(null);
    if (b.dataset.reason) return actions.leadPane({ lost: b.dataset.reason });
    if (b.dataset.stage) {
      const stg = b.dataset.stage, c = st.get().lead.detail;
      if (stg === 'won') return actions.leadPane({ won: true });
      if (stg === 'lost') return actions.leadPane({ lost: st.get().settings.config.lostReasons[0] || '' });
      if (c.stage !== stg) { actions.leadPane(null); actions.run('moveStage', { id: id(), stage: stg }); }
      return;
    }
    if (b.id === 'delC') return ctx.deleteLead(id());
  });
  on(el, 'submit', 'form', async (fm, e) => {
    e.preventDefault();
    if (fm.classList.contains('resch')) return; // handled by wireReminders
    const v = Object.fromEntries(new FormData(fm));
    if (fm.id === 'editF') {
      try {
        await ctx.be.call('updateLead', { id: id(), name: v.name, phone: v.phone, ...(v.owner !== undefined ? { owner: v.owner || null } : {}) })
          .then((r) => { actions.leadPane(null); ctx.toast(r.label, r.undoLabel ? 'Undo' : null, () => actions.undo()); });
        await ctx.refresh();
      } catch (err) { actions.leadPane({ edit: true, error: err.message }); }
      return;
    }
    if (fm.id === 'wonF') { const n = Number(String(v.value).replace(/[^\d.]/g, '')); actions.leadPane(null); return actions.run('moveStage', { id: id(), stage: 'won', value: n || null }); }
    if (fm.id === 'lostF') { const reason = [pane().lost, v.text.trim()].filter(Boolean).join(', '); actions.leadPane(null); return actions.run('moveStage', { id: id(), stage: 'lost', reason }); }
    if (fm.id === 'noteF') return actions.run('addNote', { id: id(), text: v.text });
    if (fm.id === 'remF') {
      const due = f.fromInput(v.due);
      if (!Number.isFinite(due)) return ctx.toast('Pick a valid date and time.');
      await actions.run('scheduleReminder', { id: id(), due, text: v.text, owner: v.owner });
      return actions.tick();
    }
  });
  wireReminders(ctx, el, open);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open() && !$('#dlg').open) actions.closeLead(); });
}
