/* ui/views/drawer · lead detail slide-over */

import D from '../dom.js';
import W from '../../core/when.js';
import F from '../../core/format.js';
import Act from './activity.js';
import Dlg from './dialogs.js';

export default {
  mount(ctx) {
    const dr = D.$('#drawer'), scrim = D.$('#scrim'), { esc, icon } = D;
    let lastFocus = null, isOpen = false;
    function show(open) {
      if (open === isOpen) return;
      isOpen = open;
      if (open) { lastFocus = document.activeElement; scrim.hidden = false; requestAnimationFrame(() => { scrim.classList.add('on'); dr.classList.add('open'); }); dr.setAttribute('aria-hidden', 'false'); dr.focus({ preventScroll: true }); }
      else { scrim.classList.remove('on'); dr.classList.remove('open'); dr.setAttribute('aria-hidden', 'true'); setTimeout(() => { if (!isOpen) { scrim.hidden = true; dr.innerHTML = ''; } }, 280); if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); }
    }
    ctx.bind(s => ({ id: s.drawer, v: s.version, m: s.minute, a: s.actorId }), ({ id, a }) => id ? ctx.api.call('leadDetail', { actorId: a, id }) : Promise.resolve(null), (d, { id }, err) => {
      if (!id) return show(false);
      if (err || !d) { ctx.state.set({ drawer: null }); if (err && err.code === 'NOT_FOUND') D.toast('That lead no longer exists.'); return; }
      const keep = {}; D.$$('[data-keep]', dr).forEach(n => { keep[n.id] = n.value; });
      const hadFocus = document.activeElement && dr.contains(document.activeElement) ? document.activeElement.id : null;
      render(d);
      if (bad && bad.lead !== id) bad = null;
      if (bad) markField(bad.elId, bad.msg, bad.typed, hadFocus === bad.elId);
      Object.entries(keep).forEach(([k, v]) => { const n = D.$('#' + k, dr); if (n) { n.value = v; n.dispatchEvent(new Event('input')); } });
      show(true);
      const want = ctx.consumeFocus() || (hadFocus && '#' + hadFocus);
      if (want) { const n = D.$(want, dr); n && n.focus(); }
    });
    function render({ contact: c, reminders, events, can }) {
      const s = ctx.state.get(), cfg = s.config, now = ctx.api.now(), f = ctx.fmt;
      const open = reminders.filter(r => r.status === 'open'), done = reminders.filter(r => r.status !== 'open').slice(-3);
      const closed = c.stageType !== 'open';
      const remRow = r => {
        const tone = r.status !== 'open' ? '' : r.at <= now ? 'red' : W.daysBetween(now, r.at) === 0 ? 'amber' : '';
        return `<div class="rem ${r.status !== 'open' ? 'done' : ''}"><b>${esc(r.text)}</b>${r.status === 'open' ? `<div class="acts"><button type="button" class="btn sm" data-rdone="${esc(r.id)}" ${can['reminder.manage'] ? '' : 'disabled'} aria-label="Mark done: ${esc(r.text)}">${icon('check')}Done</button><button type="button" class="btn sm ghost" data-rsnooze="${esc(r.id)}" ${can['reminder.manage'] ? '' : 'disabled'}>Snooze</button><button type="button" class="btn sm ghost" data-rmove="${esc(r.id)}" ${can['reminder.manage'] ? '' : 'disabled'}>Move</button></div>` : '<span></span>'}
          <span class="w ${tone}">${r.status === 'open' ? (tone === 'red' ? 'Overdue · ' : '') + esc(W.formatWhen(r.at, now)) : 'Done ' + esc(W.relative(r.doneAt || r.at, now))}</span></div>`;
      };
      dr.innerHTML = `<div class="dr-h"><div><h2 id="drTitle">${esc(c.name)}</h2><p>${c.phone ? `<a href="https://wa.me/${esc(c.phone.replace(/\D/g, ''))}" target="_blank" rel="noopener">${esc(F.fmtPhone(c.phone))}</a> · ` : ''}${esc(c.source)} · added ${esc(W.formatDate(c.createdAt, now))}</p></div>
          <button type="button" class="btn ghost icon" data-close aria-label="Close lead details">${icon('x')}</button></div>
        <div class="dr-b">
          <section class="dsec"><h3>Deal</h3><div class="grid2">
            <label class="f"><span>Stage</span><select id="dStage" ${can['lead.move'] ? '' : 'disabled'}>${cfg.stages.map(st => `<option value="${esc(st.id)}" ${st.id === c.stage ? 'selected' : ''}>${esc(st.label)}</option>`).join('')}</select></label>
            <label class="f"><span>Deal value</span><input id="dValue" inputmode="decimal" value="${c.value || ''}" placeholder="—" ${can['lead.update'] ? '' : 'disabled'}></label>
            <label class="f"><span>Owner</span><select id="dOwner" ${can['lead.update'] ? '' : 'disabled'}>${s.team.map(t => `<option value="${esc(t.id)}" ${t.id === c.ownerId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
            <label class="f"><span>Phone</span><input id="dPhone" inputmode="tel" value="${esc(c.phone ? F.fmtPhone(c.phone) : '')}" placeholder="Add number" ${can['lead.update'] ? '' : 'disabled'}></label></div>
            ${c.lostReason ? `<p class="hint">Lost reason: ${esc(c.lostReason)}</p>` : ''}</section>
          ${closed ? '' : `<section class="dsec"><h3>Priority <span class="tag ${c.tier === 'hot' ? 'acc' : c.tier === 'warm' ? 'amber' : ''}">${c.tier[0].toUpperCase() + c.tier.slice(1)} · ${c.score}</span></h3>
            <div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${c.score}" aria-label="Priority score"><i style="width:${c.score}%"></i></div>
            <div class="reasons">${c.reasons.map(r => `<span class="tag">${esc(r)}</span>`).join('') || '<span class="faint" style="font-size:12.5px">Steady — nothing urgent.</span>'}</div></section>`}
          <section class="dsec"><h3>Follow-ups <span class="tag">${open.length} open</span></h3>
            ${open.map(remRow).join('') || `<p class="muted" style="font-size:13px">${closed ? 'Lead is closed.' : 'No follow-up planned.'}</p>`}${done.length ? `<details style="margin-top:6px"><summary class="faint" style="font-size:12.5px;cursor:pointer">Recently done (${done.length})</summary>${done.map(remRow).join('')}</details>` : ''}
            ${!closed && can['reminder.manage'] ? `<form class="inline" id="remF"><label class="sr" for="remIn">New follow-up</label><input id="remIn" data-keep placeholder="tomorrow 4pm call back" autocomplete="off"><button class="btn primary sm" style="height:36px">Add</button></form><p class="hint" id="remHint">Type when and what — e.g. “fri 11am send samples”.</p>` : ''}</section>
          ${can['note.create'] ? `<section class="dsec"><h3>Add note</h3><form id="noteF"><label class="sr" for="noteIn">Note</label><textarea id="noteIn" data-keep rows="2" style="width:100%" placeholder="What did you learn?"></textarea><div style="display:flex;justify-content:flex-end;margin-top:6px"><button class="btn sm">Save note</button></div></form></section>` : ''}
          <section class="dsec"><h3>Timeline</h3><ul class="tl">${events.map(e => `<li>${Act.evIcon(e.type)}<div><div class="t1">${esc(e.text)}</div><div class="t2">${esc(e.actorName || '')} · ${esc(W.formatWhen(e.at, now))}</div></div></li>`).join('') || '<li class="muted">Nothing yet.</li>'}</ul></section>
          ${can['lead.delete'] ? `<section class="dsec"><button type="button" class="btn danger sm" data-del>${icon('trash')}Delete lead</button></section>` : ''}
        </div>`;
      dr.setAttribute('aria-labelledby', 'drTitle');
      dr.dataset.id = c.id; dr.dataset.stage = c.stage; dr.dataset.name = c.name; dr.dataset.value = c.value || 0;
    }
    const id = () => dr.dataset.id;
    const close = () => ctx.state.set({ drawer: null });
    /* Field errors in the Deal section. The drawer re-renders (minute tick, other edits), so the
       bad value and its message are remembered and put back until the user edits that field. */
    const FIELD_EL = { value: 'dValue', phone: 'dPhone', ownerId: 'dOwner' };
    let bad = null;   // { lead, elId, msg, typed }
    const markField = (elId, msg, typed, focus = true) => {
      const el = D.$('#' + elId, dr); if (!el) return;
      bad = { lead: id(), elId, msg, typed };
      if (typed != null) el.value = typed;
      D.markInvalid(el, msg, { focus });
      el.addEventListener('input', () => { if (bad && bad.elId === elId) bad = null; }, { once: true });
    };
    const fieldErr = (e, field) => {
      const f = (e.details && e.details.field) || field, elId = FIELD_EL[f];
      if (!elId || !e.code) return false;   // not a field problem: let run() toast it
      const el = D.$('#' + elId, dr);
      markField(elId, e.message, el && el.tagName === 'INPUT' ? el.value : null);
      return true;
    };
    scrim.addEventListener('click', close);
    D.on(dr, 'click', '[data-close]', close);
    dr.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !D.$('#dlg').open) { e.stopPropagation(); close(); }
      if (e.key === 'Tab') {   // keep focus inside the open drawer
        const f = D.$$('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],summary,[tabindex]:not([tabindex="-1"])', dr).filter(n => n.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    dr.addEventListener('change', async e => {
      const t = e.target;
      if (t.id === 'dStage') { const ok = await ctx.moveLead(id(), t.value); if (!ok) t.value = dr.dataset.stage; }
      if (t.id === 'dOwner') ctx.run('updateLead', { id: id(), ownerId: t.value }, { success: r => `Owner: ${t.options[t.selectedIndex].text}`, onError: e => fieldErr(e, 'ownerId') });
      if (t.id === 'dPhone') ctx.run('updateLead', { id: id(), phone: t.value.trim() || null }, { success: 'Phone updated', onError: e => fieldErr(e, 'phone') });
      if (t.id === 'dValue') {
        const v = t.value.trim() ? F.parseAmount(t.value) : 0;
        if (v == null) return markField('dValue', 'Enter an amount like 25k or 25000.', t.value);
        ctx.run('updateLead', { id: id(), value: v }, { success: r => `Value: ${ctx.fmt.money(r.contact.value)}`, onError: e => fieldErr(e, 'value') });
      }
    });
    dr.addEventListener('input', e => {
      if (e.target.id !== 'remIn') return;
      const v = e.target.value, hint = D.$('#remHint', dr), cfg = ctx.state.get().config;
      const p = W.parseWhen(v, ctx.api.now(), { defaultHour: cfg.reminders.defaultHour });
      if (!v.trim()) { hint.className = 'hint'; hint.textContent = 'Type when and what — e.g. “fri 11am send samples”.'; return; }
      hint.className = 'hint ' + (p ? 'ok' : '');
      hint.textContent = p ? `→ ${W.formatWhen(p.at, ctx.api.now())}${p.rest ? ` · “${p.rest}”` : ''}` : `No time found — will default to ${W.formatWhen(W.atTime(W.addDays(ctx.api.now(), cfg.reminders.defaultOffsetDays), cfg.reminders.defaultHour), ctx.api.now())}.`;
    });
    dr.addEventListener('submit', async e => {
      e.preventDefault();
      if (e.target.id === 'remF') {
        const inp = D.$('#remIn', dr), cfg = ctx.state.get().config, now = ctx.api.now();
        const p = W.parseWhen(inp.value, now, { defaultHour: cfg.reminders.defaultHour }) || { at: W.atTime(W.addDays(now, cfg.reminders.defaultOffsetDays), cfg.reminders.defaultHour), rest: inp.value.trim() };
        const typed = inp.value; inp.value = ''; ctx.focusNext('#remIn');
        const r = await ctx.run('scheduleReminder', { id: id(), at: p.at, text: p.rest }, { success: r => `Follow-up set for ${W.formatWhen(r.reminder.at, ctx.api.now())}` });
        if (!r) { const n = D.$('#remIn', dr); if (n) { n.value = typed; n.dispatchEvent(new Event('input')); } }
      }
      if (e.target.id === 'noteF') {
        const t = D.$('#noteIn', dr);
        const typed = t.value; t.value = ''; ctx.focusNext('#noteIn');
        const r = await ctx.run('addNote', { id: id(), text: typed }, { success: 'Note saved' });
        if (!r) { const n = D.$('#noteIn', dr); if (n) n.value = typed; }
      }
    });
    D.on(dr, 'click', '[data-rdone]', (e, b) => ctx.run('completeReminder', { rid: b.dataset.rdone }, { success: 'Follow-up done' }));
    D.on(dr, 'click', '[data-rsnooze]', (e, b) => ctx.run('snoozeReminder', { rid: b.dataset.rsnooze }, { success: r => `Snoozed to ${W.formatWhen(r.reminder.at, ctx.api.now())}` }));
    D.on(dr, 'click', '[data-rmove]', (e, b) => ctx.rescheduleReminder(b.dataset.rmove));
    D.on(dr, 'click', '[data-del]', async () => {
      const name = dr.dataset.name;
      if (!(await Dlg.confirm({ title: `Delete ${name}?`, body: 'Their notes, follow-ups and timeline are removed too. You can undo right after.', ok: 'Delete lead', danger: true }))) return;
      const r = await ctx.run('deleteLead', { id: id() }, { success: `Deleted ${name}` });
      if (r) close();
    });
  },
};
