/* ui/views/dialogs · modal flows (add lead, lost/won, settings, data) */

import D from '../dom.js';
import W from '../../core/when.js';
import F from '../../core/format.js';
import C from '../../core/config.js';
import P from '../../core/permissions.js';

const { esc, icon } = D;
const val = (form, name) => (form.elements[name] ? form.elements[name].value : '').trim();
const errBox = (form, errors) => {
  let box = form.querySelector('.errs');
  if (!box) { box = document.createElement('div'); box.className = 'errs'; box.setAttribute('role', 'alert'); form.querySelector('.dlg-b').prepend(box); }
  box.innerHTML = errors.length > 1 ? `Please fix:<ul>${errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : esc(errors[0]);
  box.scrollIntoView({ block: 'nearest' });
};
const fieldError = (form, name, msg) => D.markInvalid(form.elements[name], msg);
const clearErrors = form => { D.clearAllInvalid(form); const box = form.querySelector('.errs'); box && box.remove(); };
/** Show an error on its field when we know which one; otherwise in the banner. */
const showError = (form, err, field) => {
  const f = field || (err && err.details && err.details.field);
  if (!fieldError(form, f, err.message || String(err))) errBox(form, [err.message || String(err)]);
};

function addLead(ctx) {
  const cfg = ctx.state.get().config;
  return D.dialog({
    title: 'Add lead',
    body: `<div class="grid2"><label class="f"><span>Name</span><input name="name" required autofocus autocomplete="off" placeholder="Priya Nair"></label>
      <label class="f"><span>WhatsApp number</span><input name="phone" inputmode="tel" autocomplete="off" placeholder="99000 12345"></label>
      <label class="f"><span>Deal value</span><input name="value" inputmode="decimal" placeholder="12k or 12000"></label>
      <label class="f"><span>Stage</span><select name="stage">${cfg.stages.filter(s => s.type === 'open').map(s => `<option value="${esc(s.id)}">${esc(s.label)}</option>`).join('')}</select></label></div>
      <label class="f"><span>Note (optional)</span><textarea name="note" rows="2" placeholder="What are they looking for?"></textarea></label>`,
    actions: [{ label: 'Cancel', value: 'cancel' }, { label: 'Add lead', value: 'ok', primary: true }],
    onSubmit: async form => {
      clearErrors(form);
      const value = val(form, 'value');
      if (value && F.parseAmount(value) == null) { fieldError(form, 'value', 'Enter an amount like 12k or 12000.'); return false; }
      try {
        const res = await ctx.api.call('addLead', { actorId: ctx.actorId(), name: val(form, 'name'), phone: val(form, 'phone') || null, value: value ? F.parseAmount(value) : null, stage: val(form, 'stage'), note: val(form, 'note'), source: 'Manual' });
        D.toast(`Added ${res.contact.name}`, { action: 'Undo', onAction: () => ctx.undo(res.undoId) });
        return res;
      } catch (e) { showError(form, e); return false; }
    },
  });
}
function lostReason(ctx, contact) {
  const reasons = ctx.state.get().config.lostReasons;
  return D.dialog({
    title: `Why was ${contact.name} lost?`,
    body: `<div class="radios" role="radiogroup" aria-label="Lost reason">${reasons.map((r, i) => `<label><input type="radio" name="reason" value="${esc(r)}" ${i === 0 ? 'checked' : ''}>${esc(r)}</label>`).join('')}</div>
      <label class="f"><span>Or describe it</span><input name="other" placeholder="Optional"></label>`,
    actions: [{ label: 'Cancel', value: 'cancel' }, { label: 'Mark as lost', value: 'ok', primary: true }],
    onSubmit: form => val(form, 'other') || form.elements.reason.value,
  });
}
function wonValue(ctx, contact) {
  return D.dialog({
    title: `Close ${contact.name} as won`,
    body: `<label class="f"><span>Final deal value</span><input name="value" inputmode="decimal" autofocus value="${contact.value || ''}"></label><p class="muted" style="font-size:13px">Open follow-ups for this lead will be closed.</p>`,
    actions: [{ label: 'Cancel', value: 'cancel' }, { label: 'Mark as won', value: 'ok', primary: true }],
    onSubmit: form => { const v = val(form, 'value'); const n = v ? F.parseAmount(v) : 0; if (n == null) { errBox(form, ['Enter an amount like 22k or 22000.']); return false; } return { value: n }; },
  });
}
function confirm({ title, body, ok = 'Confirm', danger = false }) {
  return D.dialog({ title, body: `<p>${body}</p>`, actions: [{ label: 'Cancel', value: 'cancel' }, { label: ok, value: 'ok', primary: !danger, danger }] }).then(v => v === 'ok');
}
function reschedule(ctx, rem) {
  const now = ctx.api.now(), cfg = ctx.state.get().config;
  const two = n => String(n).padStart(2, '0'), local = t => { const p = W.parts(t); return `${p.y}-${two(p.mo + 1)}-${two(p.d)}T${two(p.h)}:${two(p.mi)}`; };
  const exact = v => { const m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(v); return m ? W.make(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : NaN; };
  return D.dialog({
    title: 'Reschedule follow-up',
    body: `<p class="muted" style="font-size:13px">${esc(rem.text)}</p>
      <label class="f"><span>When — type naturally</span><input name="nl" autofocus placeholder="fri 11am, in 3 hours, 25 dec"></label><p class="hint" id="rsHint"></p>
      <label class="f"><span>Or pick exactly</span><input type="datetime-local" name="exact" value="${local(Math.max(rem.at, now + 36e5))}"></label>`,
    actions: [{ label: 'Cancel', value: 'cancel' }, { label: 'Reschedule', value: 'ok', primary: true }],
    onOpen: dlg => {
      const nl = dlg.querySelector('[name=nl]'), hint = dlg.querySelector('#rsHint');
      nl.addEventListener('input', () => { const p = W.parseWhen(nl.value, ctx.api.now(), { defaultHour: cfg.reminders.defaultHour }); hint.className = 'hint ' + (p ? 'ok' : nl.value ? 'bad' : ''); hint.textContent = p ? '→ ' + W.formatWhen(p.at, ctx.api.now()) : nl.value ? 'Not sure when that is — try “tomorrow 5pm”.' : ''; });
    },
    onSubmit: form => {
      const p = val(form, 'nl') ? W.parseWhen(val(form, 'nl'), ctx.api.now(), { defaultHour: cfg.reminders.defaultHour }) : null;
      const at = p ? p.at : exact(val(form, 'exact'));
      if (!Number.isFinite(at)) { errBox(form, ['Pick a time.']); return false; }
      return { at };
    },
  });
}

/** <option>s for every time zone the browser knows. */
function zoneOptions(current, allowDevice) {
  const all = [...new Set([...(Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : []), 'Asia/Kolkata', 'UTC', ...(current ? [current] : [])])].sort();
  return (allowDevice ? `<option value="" ${current ? '' : 'selected'}>This device</option>` : '') + all.map(z => `<option value="${esc(z)}" ${z === current ? 'selected' : ''}>${esc(z.replace(/_/g, ' '))}</option>`).join('');
}

/* — Settings: every business rule in DEFAULT_CONFIG, validated by validateConfig — */
function settings(ctx) {
  const s = ctx.state.get(), cfg = s.config, editable = !!s.perms['config.update'];
  const stageRow = (st, i) => `<div class="stg" data-id="${esc(st.id)}"><input name="stLabel" value="${esc(st.label)}" aria-label="Stage ${i + 1} label" maxlength="24">
    <select name="stType" aria-label="Stage ${i + 1} type">${['open', 'won', 'lost'].map(t => `<option value="${t}" ${st.type === t ? 'selected' : ''}>${t === 'open' ? 'Open' : t === 'won' ? 'Won (closed)' : 'Lost (closed)'}</option>`).join('')}</select>
    <button type="button" class="btn icon ghost" data-rm aria-label="Remove stage ${esc(st.label)}">${icon('x')}</button></div>`;
  const num = (name, label, v, min, max, step = 1) => `<label class="f"><span>${label}</span><input type="number" name="${name}" value="${v}" min="${min}" max="${max}" step="${step}" required></label>`;
  const roles = ['member', 'customer'];
  const body = `${editable ? '' : `<div class="note">You're viewing settings as a ${esc(ctx.actor().role)}. Only owners can change them.</div>`}
  <fieldset ${editable ? '' : 'disabled'}>
    <div class="fs"><h3>Workspace</h3><div class="g3"><label class="f" style="grid-column:span 2"><span>Business name</span><input name="workspaceName" value="${esc(cfg.workspaceName)}" maxlength="60" required></label>
      <label class="f"><span>Currency</span><select name="currency">${['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD'].map(c => `<option ${c === cfg.currency ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="f" style="grid-column:span 2"><span>Time zone</span><select name="timezone">${zoneOptions(cfg.timezone, ctx.api.kind !== 'remote')}</select></label>
        <label class="f"><span>Country code</span><input name="countryCode" inputmode="numeric" value="${esc(cfg.countryCode)}" maxlength="4" required></label></div></div>
    <div class="fs"><h3>Pipeline stages</h3><p>Exactly one Won and one Lost stage. Stages that still hold leads can't be removed.</p><div id="stages" style="display:grid;gap:6px">${cfg.stages.map(stageRow).join('')}</div>
      <div><button type="button" class="btn sm" id="addStage">${icon('plus')}Add stage</button></div></div>
    <div class="fs"><h3>Lost reasons</h3><label class="f"><span>One per line</span><textarea name="lostReasons" rows="4">${esc(cfg.lostReasons.join('\n'))}</textarea></label></div>
    <div class="fs"><h3>Follow-ups &amp; digest</h3><div class="g3">
      ${num('defaultHour', 'Default reminder hour (0–23)', cfg.reminders.defaultHour, 0, 23)}
      ${num('defaultOffsetDays', 'No date given → days ahead', cfg.reminders.defaultOffsetDays, 0, 14)}
      ${num('snoozeMinutes', 'Snooze length (minutes)', cfg.reminders.snoozeMinutes, 5, 10080, 5)}
      ${num('digestHour', 'Morning digest hour', cfg.digestHour, 0, 23)}
      ${num('coldDays', 'Lead goes cold after (days)', cfg.coldDays, 1, 90)}</div></div>
    <div class="fs"><h3>Lead scoring weights</h3><p>Priority = weighted mix of deal value, recency, stage progress and follow-up urgency.</p><div class="g4">
      ${num('wValue', 'Value', cfg.scoring.value, 0, 100)}${num('wRecency', 'Recency', cfg.scoring.recency, 0, 100)}${num('wStage', 'Stage', cfg.scoring.stage, 0, 100)}${num('wUrgency', 'Urgency', cfg.scoring.urgency, 0, 100)}</div>
      <div class="g3">${num('valueCap', 'Value that scores 100%', cfg.scoring.valueCap, 1, 1e9, 1000)}</div></div>
    <div class="fs"><h3>WhatsApp auto-reply</h3><p>Sent to new customers. Use {name} and {workspace}. Leave empty to turn off.</p><textarea name="autoReply" rows="3" maxlength="500" aria-label="Auto-reply message">${esc(cfg.autoReply)}</textarea></div>
    <div class="fs"><h3>Role permissions</h3><p>Owners always have every permission. Services enforce these on every action.</p>
      <table class="pgrid"><thead><tr><th>Permission</th><th>Owner</th><th>Member</th><th>Customer</th></tr></thead><tbody>
      ${Object.entries(P.CATALOG).filter(([p]) => p !== 'clock.control' || ctx.api.kind !== 'remote').map(([p, d]) => `<tr><td>${esc(d[0].toUpperCase() + d.slice(1))} <code>${p}</code></td><td>✓</td>${roles.map(r => `<td><input type="checkbox" name="perm" value="${r}:${p}" aria-label="${r} can ${esc(d)}" ${(cfg.permissions[r] || []).includes(p) || (cfg.permissions[r] || []).includes('*') ? 'checked' : ''}></td>`).join('')}</tr>`).join('')}
      </tbody></table></div>
    <div class="fs"><h3>Limits</h3><div class="g3">${num('boardPageSize', 'Cards per column', cfg.boardPageSize, 2, 50)}${num('activityPageSize', 'Activity page size', cfg.activityPageSize, 5, 100)}${num('undoDepth', 'Undo history per person', cfg.undoDepth, 1, 100)}</div></div>
  </fieldset>`;
  return D.dialog({
    title: 'Settings', wide: true, body,
    actions: editable ? [{ label: 'Restore defaults', value: 'defaults', left: true }, { label: 'Cancel', value: 'cancel' }, { label: 'Save settings', value: 'ok', primary: true }] : [{ label: 'Close', value: 'cancel' }],
    onOpen: dlg => {
      const box = dlg.querySelector('#stages');
      const rows = () => [...box.querySelectorAll('.stg')];   // the box also holds error notes
      D.on(box, 'click', '[data-rm]', (e, b) => {
        if (rows().length <= 3) return D.toast('Keep at least 3 stages.');
        const row = b.closest('.stg');
        row.querySelectorAll('[aria-invalid=true]').forEach(D.clearInvalid);
        row.remove();
      });
      const add = dlg.querySelector('#addStage');
      add && add.addEventListener('click', () => {
        const all = rows(), won = all.find(r => r.querySelector('[name=stType]').value !== 'open');
        const tmp = document.createElement('div'); tmp.innerHTML = stageRow({ id: '', label: 'New stage', type: 'open' }, all.length);
        const row = box.insertBefore(tmp.firstElementChild, won || null);
        const inp = row.querySelector('input'); inp.focus(); inp.select();
      });
    },
    onSubmit: async (form, value) => {
      clearErrors(form);
      const f = n => form.elements[n].value, n = k => Number(f(k));
      let config;
      if (value === 'defaults') config = { ...C.clone(C.DEFAULT_CONFIG), workspaceName: cfg.workspaceName, timezone: cfg.timezone, countryCode: cfg.countryCode, currency: cfg.currency, locale: cfg.locale };
      else {
        const used = new Set();
        const stages = [...form.querySelectorAll('#stages .stg')].map(row => {
          const label = row.querySelector('[name=stLabel]').value.trim();
          let id = row.dataset.id || C.slugify(label), base = id, i = 2;
          while (used.has(id)) id = `${base}-${i++}`;
          used.add(id);
          return { id, label, type: row.querySelector('[name=stType]').value };
        });
        const grants = { member: [], customer: [] };
        form.querySelectorAll('[name=perm]:checked').forEach(cb => { const [r, p] = cb.value.split(':'); grants[r].push(p); });
        config = {
          workspaceName: f('workspaceName').trim(), currency: f('currency'), locale: f('currency') === 'INR' ? 'en-IN' : 'en', timezone: f('timezone'), countryCode: f('countryCode').trim(), stages,
          lostReasons: f('lostReasons').split('\n').map(x => x.trim()).filter(Boolean),
          reminders: { defaultHour: n('defaultHour'), defaultOffsetDays: n('defaultOffsetDays'), snoozeMinutes: n('snoozeMinutes') },
          digestHour: n('digestHour'), coldDays: n('coldDays'),
          scoring: { value: n('wValue'), recency: n('wRecency'), stage: n('wStage'), urgency: n('wUrgency'), valueCap: n('valueCap') },
          autoReply: f('autoReply'), permissions: { owner: ['*'], ...grants },
          boardPageSize: n('boardPageSize'), activityPageSize: n('activityPageSize'), undoDepth: n('undoDepth'),
        };
      }
      try { await ctx.api.call('updateConfig', { actorId: ctx.actorId(), config }); D.toast(value === 'defaults' ? 'Settings restored to defaults' : 'Settings saved'); return true; }
      catch (e) { showConfigErrors(form, e); return false; }
    },
  });
}
/** Put each validateConfig issue on its field(s); whatever has no field goes in the banner. */
function showConfigErrors(form, e) {
  const issues = (e.details && e.details.issues) || [{ path: '', message: e.message }];
  const el = name => form.elements[name];
  const rows = [...form.querySelectorAll('#stages .stg')], box = form.querySelector('#stages');
  const SIMPLE = { workspaceName: 'workspaceName', currency: 'currency', timezone: 'timezone', countryCode: 'countryCode', lostReasons: 'lostReasons', 'reminders.defaultHour': 'defaultHour',
    'reminders.defaultOffsetDays': 'defaultOffsetDays', 'reminders.snoozeMinutes': 'snoozeMinutes', digestHour: 'digestHour', coldDays: 'coldDays',
    'scoring.valueCap': 'valueCap', autoReply: 'autoReply', boardPageSize: 'boardPageSize', activityPageSize: 'activityPageSize', undoDepth: 'undoDepth' };
  const target = path => {
    if (SIMPLE[path]) return { els: el(SIMPLE[path]) };
    if (path === 'scoring.weights') { const ws = ['wValue', 'wRecency', 'wStage', 'wUrgency'].map(el); return { els: ws, after: ws[0].closest('.g4') }; }
    if (path === 'stages') return { els: rows.map(r => r.querySelector('[name=stLabel]')), after: box };
    const ty = /^stages\.type\.(open|won|lost)$/.exec(path);
    if (ty) {   // mark the stages causing it (two Won stages → both); if none has that type, all of them
      const sel = rows.map(r => r.querySelector('[name=stType]')), hit = ty[1] === 'open' ? [] : sel.filter(x => x.value === ty[1]);
      return { els: hit.length > 1 ? hit : sel, after: box };
    }
    const m = /^stages\.(\d+)\.(label|type)$/.exec(path), row = m && rows[+m[1]];
    if (row) return { els: row.querySelector(m[2] === 'label' ? '[name=stLabel]' : '[name=stType]'), after: row };
    return null;
  };
  const banner = [], seen = new Set();
  issues.forEach(({ path, message }) => {
    const t = target(path);
    if (!t) return banner.push(message);
    const key = [].concat(t.els)[0];
    if (seen.has(key)) return;   // one message per field: the first is the one to fix
    seen.add(key);
    D.markInvalid(t.els, message, { after: t.after, focus: false });
  });
  if (banner.length) errBox(form, banner);
  const first = form.querySelector('[aria-invalid=true]');
  if (first) first.focus();
}

/* — Data & diagnostics, including the in-browser test runner — */
async function data(ctx) {
  const s = ctx.state.get(), can = p => !!s.perms[p];
  let stats = null;
  try { stats = await ctx.api.call('stats', { actorId: ctx.actorId() }); } catch { /* remote may not expose diagnostics */ }
  const kb = n => n > 1024 ? (n / 1024).toFixed(1) + ' KB' : n + ' B';
  const body = `<div class="fs"><h3>Export &amp; backup</h3><div class="datagrid">
      <button type="button" class="btn" data-d="csv" ${can('data.export') ? '' : 'disabled'}><b>Export leads</b><small>CSV for spreadsheets</small></button>
      <button type="button" class="btn" data-d="backup" ${can('data.export') ? '' : 'disabled'}><b>Download backup</b><small>Everything, as JSON</small></button>
      <button type="button" class="btn" data-d="restore" ${can('data.restore') ? '' : 'disabled'}><b>Restore backup</b><small>Replace data from a JSON file</small></button>
      <button type="button" class="btn" data-d="reset" ${can('data.reset') ? '' : 'disabled'}><b>${ctx.api.kind === 'remote' ? 'Load sample data' : 'Reset demo'}</b><small>Replaces everything with a sample week</small></button>
      <button type="button" class="btn" data-d="empty" ${can('data.reset') ? '' : 'disabled'}><b>${ctx.api.kind === 'remote' ? 'Delete all leads' : 'Start empty'}</b><small>Keep the team, clear the leads</small></button>
    </div>${can('data.restore') ? '' : '<p class="muted" style="font-size:12.5px;margin-top:6px">Restore and reset need the owner role.</p>'}</div>
    ${stats ? `<div class="fs"><h3>Diagnostics</h3><dl class="kv">
      <dt>Backend</dt><dd>${esc(stats.adapter)} ${stats.adapter === 'local' ? 'adapter' : ''}</dd>
      <dt>Store</dt><dd class="num">v${stats.version} · ${stats.contacts} leads · ${stats.reminders} follow-ups · ${stats.events} events · ${stats.outbox} sent</dd>
      <dt>Indexes</dt><dd class="num">byPhone ${stats.indexes.byPhone} · remindersByContact ${stats.indexes.remindersByContact} · eventsByContact ${stats.indexes.eventsByContact}</dd>
      <dt>Query cache</dt><dd class="num">${stats.cache.entries} entries · ${stats.cache.hits} hits / ${stats.cache.misses} misses</dd>
      ${stats.storageKey ? `<dt>Saved</dt><dd class="num">${kb(stats.bytes)} in localStorage “${esc(stats.storageKey)}”${stats.lastSaveError ? ` · <span style="color:var(--red)">${esc(stats.lastSaveError)}</span>` : ''}</dd>` : ''}
      <dt>Clock</dt><dd class="num">${stats.clockOffset ? 'simulated, ' + W.relative(Date.now() + stats.clockOffset, Date.now()).replace('in ', '') + ' ahead' : 'real time'}</dd></dl></div>` : ''}
    <div class="fs"><h3>Automated tests</h3><p>Runs the built-in suite against fresh in-memory stores. Your data is not touched.</p>
      <div><button type="button" class="btn" id="runTests">${icon('play')}Run tests</button> <span id="testSum" class="muted" style="font-size:13px;margin-left:8px"></span></div>
      <div class="tests" id="testOut" hidden></div></div>`;
  return D.dialog({
    title: 'Data & diagnostics', wide: true, body, actions: [{ label: 'Close', value: 'cancel' }],
    onOpen: (dlg, finish) => {
      D.on(dlg, 'click', '[data-d]', async (e, b) => {
        const k = b.dataset.d;
        if (k === 'restore') { finish(null); ctx.pickRestore(); return; }
        finish(null);
        await ctx.dataAction(k);
      });
      dlg.querySelector('#runTests').addEventListener('click', async ev => {
        const btn = ev.currentTarget, out = dlg.querySelector('#testOut'), sum = dlg.querySelector('#testSum');
        btn.disabled = true; sum.textContent = 'Running…';
        const t0 = performance.now();
        const results = await (await import('../../diagnostics/suite.js')).default.run();
        const failed = results.filter(r => !r.ok), ms = Math.round(performance.now() - t0);
        sum.innerHTML = `<b style="color:${failed.length ? 'var(--red)' : 'var(--acc-text)'}">${results.length - failed.length} passed</b> · ${failed.length} failed · ${ms} ms`;
        out.hidden = false;
        out.innerHTML = [...failed, ...results.filter(r => r.ok)].map(r => `<div><span class="${r.ok ? 'ok' : 'bad'}">${icon(r.ok ? 'check' : 'x')}<span class="sr">${r.ok ? 'Passed' : 'Failed'}</span></span><span><b style="font-weight:500">${esc(r.group)}</b> · ${esc(r.name)}${r.ok ? '' : `<small>${esc(r.error)}</small>`}</span></div>`).join('');
        btn.disabled = false;
      });
    },
  });
}
export default { zoneOptions, addLead, lostReason, wonValue, confirm, reschedule, settings, data };
