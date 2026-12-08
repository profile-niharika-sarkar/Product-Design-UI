// Toast, confirm dialog, card action menu, data (export/backup/restore/reset) and settings dialogs.
import { $, $$, esc } from '../lib/dom.js';

export function mountOverlays(ctx) {
  const { st, be, f } = ctx;
  let toastFn = null, toastTimer = 0, menuFor = null;

  ctx.toast = (text, btn, fn) => {
    $('#toastT').textContent = text; toastFn = fn || null;
    $('#toastB').classList.toggle('hide', !btn); $('#toastB').textContent = btn || '';
    $('#toast').classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 6000);
  };
  $('#toastB').addEventListener('click', () => { $('#toast').classList.remove('show'); toastFn?.(); });

  const dlg = $('#dlg');
  ctx.ask = (title, bodyHtml, ok, danger) => new Promise((res) => {
    dlg.className = '';
    $('#dlgT').textContent = title; $('#dlgB').innerHTML = bodyHtml; $('#dlgB').onclick = null;
    $('#dlgA').innerHTML = `<button class="btn" value="0">Cancel</button><button class="btn ${danger ? 'warn' : 'p'}" value="1">${esc(ok)}</button>`;
    $$('#dlgA button').forEach((b) => { b.onclick = () => { dlg.close(); res(b.value === '1'); }; });
    dlg.onclose = () => res(false);
    dlg.showModal(); $('#dlgA .btn').focus();
  });

  // ---------- card menu ----------
  ctx.openMenu = (lead, btn) => {
    const s = st.get(), cfg = s.settings.config, m = $('#menu');
    menuFor = { id: lead.id, btn };
    const canDel = ctx.can('lead.delete'), canAssign = ctx.can('lead.assign');
    m.innerHTML = `<button role="menuitem" data-m="open">Open details</button><button role="menuitem" data-m="edit">Edit details</button><hr>
      ${canAssign ? `<div class="lbl">Assign to</div>${s.settings.team.map((t) => `<button role="menuitem" data-m="own" data-v="${esc(t.phone)}">${esc(t.name)}${lead.owner === t.phone ? ' (current)' : ''}</button>`).join('')}<hr>` : ''}
      <div class="lbl">Move to</div>${cfg.stages.filter((x) => x.id !== lead.stage).map((x) => `<button role="menuitem" data-m="stage" data-v="${esc(x.id)}">${esc(x.label)}</button>`).join('')}<hr>
      <button role="menuitem" data-m="del" class="${canDel ? '' : 'muted'}" style="color:${canDel ? 'var(--red)' : ''}">${canDel ? 'Delete lead…' : 'Delete (owner only)'}</button>`;
    m.classList.remove('hide');
    const r = btn.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
    m.style.top = (r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 4) : r.bottom + 4) + 'px';
    m.querySelector('button').focus();
  };
  const closeMenu = (refocus) => { if (!menuFor) return; $('#menu').classList.add('hide'); if (refocus) menuFor.btn?.focus(); menuFor = null; };
  ctx.closeMenu = closeMenu;
  $('#menu').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !menuFor) return;
    const { id } = menuFor, k = b.dataset.m, v = b.dataset.v; closeMenu();
    const lead = findLead(id);
    if (k === 'open') return ctx.actions.openLead(id);
    if (k === 'edit') return ctx.actions.openLead(id, { edit: true });
    if (k === 'own') { if (lead?.owner === v) return; return ctx.actions.run('updateLead', { id, owner: v }); }
    if (k === 'stage') return ctx.moveTo(id, v);
    if (k === 'del') return ctx.deleteLead(id);
  });
  document.addEventListener('click', (e) => { if (menuFor && !e.target.closest('#menu') && !e.target.closest('[data-menu]')) closeMenu(); });
  document.addEventListener('keydown', (e) => {
    if (menuFor && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      e.preventDefault(); const items = $$('#menu button'), i = items.indexOf(document.activeElement);
      const n = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items[n].focus(); return;
    }
    if (e.key === 'Escape' && menuFor) { e.stopImmediatePropagation(); closeMenu(true); }
    if (e.key === 'Tab' && menuFor) closeMenu();
  }, true);
  addEventListener('scroll', () => closeMenu(), true);

  const findLead = (id) => {
    const s = st.get();
    if (s.lead.detail?.id === id) return s.lead.detail;
    for (const c of s.data.board?.columns || []) { const l = c.leads.find((x) => x.id === id); if (l) return l; }
    return null;
  };

  // Shared lead actions used by the board, menu and drawer.
  ctx.moveTo = (id, stage) => {
    const lead = findLead(id); if (!lead || lead.stage === stage) return;
    if (stage === 'won') return ctx.actions.openLead(id, { won: true });
    if (stage === 'lost') return ctx.actions.openLead(id, { lost: st.get().settings.config.lostReasons[0] || '' });
    return ctx.actions.run('moveStage', { id, stage });
  };
  ctx.deleteLead = async (id) => {
    if (!ctx.can('lead.delete')) return ctx.toast('Only the owner can delete leads.');
    const lead = st.get().lead.detail?.id === id ? st.get().lead.detail : await be.call('lead', { id }).catch(() => null);
    if (!lead) return;
    if (!(await ctx.ask(`Delete ${lead.name}?`, `<p>This removes the lead, ${lead.events.length} timeline entries and ${lead.reminders.length} open follow-up(s). You can undo right after.</p>`, 'Delete lead', true))) return;
    if (st.get().lead.id === id) ctx.actions.closeLead();
    ctx.actions.run('deleteLead', { id });
  };

  // ---------- downloads (artifact viewer capability, else a normal browser download) ----------
  let dl = null;
  if (globalThis.claude?.use) globalThis.claude.use('downloads').then((d) => { dl = d; }).catch(() => {});
  async function download(name, text, type) {
    if (dl) {
      try { await dl.save({ filename: name, data: text }); ctx.toast(`Saved ${name}.`); }
      catch (err) { ctx.toast(err?.code === 'declined' ? 'Download cancelled.' : err?.code === 'rate_limited' ? 'A save is already in progress. Try again in a moment.' : 'Saving files is not available here. Use Copy instead.'); }
      return;
    }
    if (globalThis.claude?.use) return ctx.toast('Saving files is not available here. Use Copy instead.');
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); ctx.toast(`Downloaded ${name}.`); }
    catch { ctx.toast('Download blocked. Use Copy instead.'); }
  }
  async function copy(text, what) {
    try { await navigator.clipboard.writeText(text); ctx.toast(`${what} copied to the clipboard.`); }
    catch { ctx.toast('Copy was blocked by the browser. Use Download instead.'); }
  }

  ctx.dataDialog = () => {
    const s = st.get(), owner = ctx.can('data.backup'), local = be.kind === 'local';
    const stamp = new Date(be.now()).toISOString().slice(0, 10);
    dlg.className = '';
    $('#dlgT').textContent = 'Your data';
    $('#dlgB').innerHTML = `<p class="muted" style="margin-top:0">${s.data.kpis.openLeads} open leads. ${local ? 'Everything lives in this browser only.' : 'Stored on your Nudge server.'}</p>
      <div class="sec" style="margin-top:8px">Export leads (spreadsheet)</div><div class="acts"><button class="btn" data-x="csvc">Copy CSV</button><button class="btn" data-x="csvd">Download CSV</button></div>
      <div class="sec">Backup everything</div><div class="acts"><button class="btn" data-x="jsonc" ${owner ? '' : 'disabled'}>Copy backup</button><button class="btn" data-x="jsond" ${owner ? '' : 'disabled'}>Download backup</button><button class="btn" data-x="restore" ${ctx.can('data.restore') ? '' : 'disabled'}>Restore from file…</button></div>
      ${owner ? '' : '<p class="why">Only the owner can back up or restore data.</p>'}
      ${local ? `<div class="sec">Start over</div><div class="acts"><button class="btn warn" data-x="reset" ${owner ? '' : 'disabled'}>Reset demo data…</button></div>` : ''}`;
    $('#dlgA').innerHTML = '<button class="btn p" value="0">Done</button>';
    $('#dlgA button').onclick = () => dlg.close();
    dlg.onclose = null;
    $('#dlgB').onclick = async (e) => {
      const k = e.target.closest('[data-x]')?.dataset.x; if (!k) return;
      try {
        if (k === 'csvc') copy(await be.call('exportCsv'), 'CSV');
        if (k === 'csvd') download(`nudge-leads-${stamp}.csv`, await be.call('exportCsv'), 'text/csv');
        if (k === 'jsonc') copy(JSON.stringify(await be.call('backup')), 'Backup');
        if (k === 'jsond') download(`nudge-backup-${stamp}.json`, JSON.stringify(await be.call('backup')), 'application/json');
      } catch (err) { ctx.toast(err.message); }
      if (k === 'restore') { dlg.close(); $('#restoreF').click(); }
      if (k === 'reset') { dlg.close(); if (await ctx.ask('Reset the demo?', '<p>This replaces everything with the original sample shop. Make a backup first if you want to keep your changes.</p>', 'Reset', true)) { ctx.actions.closeLead(); ctx.actions.reset(); } }
    };
    dlg.showModal();
  };
  $('#restoreF').addEventListener('change', async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    let data;
    try { data = JSON.parse(await file.text()); } catch { return ctx.toast('Could not restore: that file is not valid JSON.'); }
    if (data?.format !== 'nudge-backup') return ctx.toast('Could not restore: that file is not a Nudge backup.');
    if (!(await ctx.ask('Restore this backup?', `<p>${data.data?.contacts?.length ?? 0} leads from <b>${esc(file.name)}</b> will replace what is here now.</p>`, 'Restore', true))) return;
    ctx.actions.closeLead();
    ctx.actions.run('restore', data);
  });

  // ---------- settings: business rules that used to be hard-coded ----------
  ctx.settingsDialog = () => {
    const c = st.get().settings.config, edit = ctx.can('config.update'), dis = edit ? '' : 'disabled';
    const num = (name, v, label, min, max) => `<label class="f">${label}<input type="number" name="${name}" value="${esc(v)}" min="${min}" max="${max}" ${dis}></label>`;
    dlg.className = 'wide';
    $('#dlgT').textContent = 'Settings';
    $('#dlgB').innerHTML = `<form class="set" id="setF">
      ${edit ? '' : '<p class="why" style="margin:0">Only the owner can change settings.</p>'}
      <fieldset><legend>Business</legend><label class="f">Name<input name="business.name" value="${esc(c.business.name)}" ${dis}></label>
        <p class="why" style="margin:0">Currency ${esc(c.business.currency)}, time zone ${esc(f.tzLabel())} and country code +${esc(c.business.countryCode)} are set by whoever runs the server.</p></fieldset>
      <fieldset><legend>Pipeline stages</legend><p class="why" style="margin:0">One per line as <code>id: Label</code>. Open stages first; the last two must be <code>won</code> and <code>lost</code>.</p>
        <textarea name="stages" rows="5" ${dis}>${esc(c.stages.map((x) => `${x.id}: ${x.label}`).join('\n'))}</textarea></fieldset>
      <fieldset><legend>Reasons a deal is lost</legend><textarea name="lostReasons" rows="3" ${dis}>${esc(c.lostReasons.join('\n'))}</textarea></fieldset>
      <fieldset><legend>Reminders &amp; digest</legend><div class="two">
        ${num('reminders.defaultHour', c.reminders.defaultHour, 'Default hour (“tomorrow”)', 0, 23)}${num('reminders.snoozeMinutes', c.reminders.snoozeMinutes, 'Snooze (minutes)', 5, 1440)}
        ${num('digest.hour', c.digest.hour, 'Morning digest hour (-1 = off)', -1, 23)}${num('digest.staleDays', c.digest.staleDays, '“Going cold” after (days)', 1, 60)}</div></fieldset>
      <fieldset><legend>Priority scoring</legend><div class="two">
        ${num('scoring.hot', c.scoring.hot, 'Hot at score ≥', 1, 100)}${num('scoring.warm', c.scoring.warm, 'Warm at score ≥', 0, 99)}
        ${num('scoring.overdue', c.scoring.overdue, 'Overdue follow-up adds', 0, 50)}${num('scoring.inbound', c.scoring.inbound, 'Customer reached out adds', 0, 50)}</div></fieldset>
      <fieldset><legend>Auto-reply to customers</legend><textarea name="autoReply" rows="2" ${dis}>${esc(c.autoReply)}</textarea></fieldset>
      <div id="setE" class="err hide" role="alert"></div></form>`;
    $('#dlgA').innerHTML = `<button class="btn" value="0">${edit ? 'Cancel' : 'Close'}</button>${edit ? '<button class="btn p" value="1">Save settings</button>' : ''}`;
    $$('#dlgA button').forEach((b) => { b.onclick = b.value === '1' ? save : () => dlg.close(); });
    dlg.onclose = null; $('#dlgB').onclick = null;
    dlg.showModal();
    async function save() {
      const fd = new FormData($('#setF')), n = (k) => Number(fd.get(k));
      const old = new Map(c.stages.map((x) => [x.id, x]));
      const stages = String(fd.get('stages')).split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
        const [id, ...rest] = l.split(':'); const sid = id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
        const label = rest.join(':').trim() || sid, prev = old.get(sid);
        return sid === 'won' || sid === 'lost' ? { id: sid, label } : { id: sid, label, open: true, score: prev?.score ?? 45 };
      });
      const patch = {
        business: { name: String(fd.get('business.name')).trim() }, stages,
        lostReasons: String(fd.get('lostReasons')).split('\n').map((x) => x.trim()).filter(Boolean),
        reminders: { defaultHour: n('reminders.defaultHour'), snoozeMinutes: n('reminders.snoozeMinutes') },
        digest: { hour: n('digest.hour'), staleDays: n('digest.staleDays') },
        scoring: { hot: n('scoring.hot'), warm: n('scoring.warm'), overdue: n('scoring.overdue'), inbound: n('scoring.inbound') },
        autoReply: String(fd.get('autoReply')),
      };
      try { await be.call('updateConfig', patch); dlg.close(); ctx.toast('Settings saved.'); await ctx.refresh(); }
      catch (err) { $('#setE').textContent = err.message; $('#setE').classList.remove('hide'); }
    }
  };
}
