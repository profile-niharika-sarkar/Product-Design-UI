/* ui/dom · escaping, delegation, icons, toast, menu, dialog */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const on = (root, type, sel, fn, opts) => root.addEventListener(type, e => { const t = e.target.closest && e.target.closest(sel); if (t && root.contains(t)) fn(e, t); }, opts);
const P = {
  send: '<path d="M3.4 20.4 21 12 3.4 3.6l-.01 6.53L15 12l-11.6 1.87z" fill="currentColor" stroke="none"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', chev: '<path d="m6 9 6 6 6-6"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  note: '<path d="M4 4h16v12l-4 4H4z"/><path d="M8 9h8M8 13h5"/>', move: '<path d="M5 12h14M13 6l6 6-6 6"/>', star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  msg: '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3 21l1.6-5.3A8.5 8.5 0 1 1 21 12z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/>', alarm: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3 2 6M19 3l3 3"/>',
  play: '<path d="M6 4l14 8-14 8z" fill="currentColor"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>', flask: '<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7 15h10"/>',
  gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 18 4-6"/>', chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
};
const icon = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
/** WhatsApp-style formatting: *bold*, _italic_, `code`, newlines. Input is escaped first. */
const rich = s => esc(s).replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(^|\s)_([^_\n]+)_(?=\s|$|[.,!?])/g, '$1<i>$2</i>').replace(/\n/g, '<br>');

let toastTimer = null;
function toast(msg, { action, onAction, tone, ms = 5200 } = {}) {
  const el = $('#toast');
  el.className = 'toast on' + (tone === 'error' ? ' error' : '');
  el.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  el.setAttribute('aria-live', tone === 'error' ? 'assertive' : 'polite');
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action)}</button>` : ''}`;
  if (action) el.querySelector('button').onclick = () => { hide(); onAction && onAction(); };
  clearTimeout(toastTimer);
  const hide = () => { el.classList.remove('on'); };
  toastTimer = setTimeout(hide, action ? ms + 2000 : ms);
}

let menuCleanup = null;
/** Accessible dropdown. items: [{label, hint, run, disabled, danger} | 'sep'] */
function menu(anchor, items) {
  closeMenu();
  const el = $('#menu');
  el.innerHTML = items.map((it, i) => it === 'sep' ? '<hr>' : `<button type="button" role="menuitem" data-i="${i}" ${it.disabled ? 'disabled' : ''} class="${it.danger ? 'danger' : ''}">${it.icon ? icon(it.icon) : ''}${esc(it.label)}${it.hint ? `<small>${esc(it.hint)}</small>` : ''}</button>`).join('');
  el.hidden = false;
  const r = anchor.getBoundingClientRect(), w = el.offsetWidth;
  el.style.top = Math.min(r.bottom + 6, innerHeight - el.offsetHeight - 8) + 'px';
  el.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
  anchor.setAttribute('aria-expanded', 'true');
  const btns = $$('button:not(:disabled)', el);
  btns[0] && btns[0].focus();
  const onKey = e => {
    const i = btns.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
    else if (e.key === 'Home') { e.preventDefault(); btns[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); btns[btns.length - 1].focus(); }
    else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); closeMenu(); anchor.focus(); }
  };
  const onClick = e => { const b = e.target.closest('button[data-i]'); if (b) { closeMenu(); items[+b.dataset.i].run(); } };
  const onAway = e => { if (!el.contains(e.target) && !anchor.contains(e.target)) closeMenu(); };
  el.addEventListener('keydown', onKey); el.addEventListener('click', onClick);
  setTimeout(() => document.addEventListener('pointerdown', onAway), 0);
  menuCleanup = () => { el.removeEventListener('keydown', onKey); el.removeEventListener('click', onClick); document.removeEventListener('pointerdown', onAway); anchor.setAttribute('aria-expanded', 'false'); el.hidden = true; };
}
function closeMenu() { if (menuCleanup) { const f = menuCleanup; menuCleanup = null; f(); } }

/**
 * Promise-based modal on the shared <dialog>. `body` is HTML. Buttons with value
 * submit; `onSubmit(form, value)` may return false (keep open) or a result.
 */
function dialog({ title, body, actions = [], wide = false, onOpen, onSubmit }) {
  const dlg = $('#dlg');
  if (dlg.open) dlg.close();
  dlg.className = 'dlg' + (wide ? ' wide' : '');
  dlg.innerHTML = `<form method="dialog" novalidate><div class="dlg-h"><h2 id="dlgTitle">${esc(title)}</h2><button class="btn ghost icon" value="cancel" formnovalidate aria-label="Close">${icon('x')}</button></div>
    <div class="dlg-b">${body}</div>${actions.length ? `<div class="dlg-f">${actions.map(a => `<button class="btn ${a.primary ? 'primary' : ''} ${a.danger ? 'danger' : ''} ${a.left ? 'sp' : ''}" value="${esc(a.value)}" ${a.disabled ? 'disabled' : ''} ${a.type === 'button' ? 'type="button"' : ''}>${esc(a.label)}</button>`).join('')}</div>` : ''}</form>`;
  dlg.setAttribute('aria-labelledby', 'dlgTitle');
  const form = dlg.querySelector('form');
  return new Promise(resolve => {
    let done = false;
    const finish = v => { if (done) return; done = true; if (dlg.open) dlg.close(); resolve(v); };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const value = (e.submitter && e.submitter.value) || 'ok';
      if (value === 'cancel') return finish(null);
      if (!onSubmit) return finish(value);
      const r = await onSubmit(form, value);
      if (r !== false) finish(r === undefined ? value : r);
    });
    dlg.addEventListener('close', () => finish(null), { once: true });
    dlg.showModal();
    onOpen && onOpen(dlg, finish);
    const first = dlg.querySelector('[autofocus]') || dlg.querySelector('.dlg-b input, .dlg-b select, .dlg-b textarea, .dlg-b button');
    first && first.focus();
  });
}
const download = (filename, text, type) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
/**
 * Mark field(s) invalid: red border + a message (linked via aria-describedby) after `opts.after`
 * or the first field. Clears itself when any of the fields is edited.
 */
let ferrSeq = 0;
function markInvalid(els, msg, { after, focus = true } = {}) {
  els = [].concat(els).filter(Boolean);
  if (!els.length && !after) return false;
  els.forEach(clearInvalid);
  const note = document.createElement('p');
  note.className = 'ferr'; note.id = `ferr-${++ferrSeq}`; note.textContent = msg;
  // Often inside the field's <label>: hide it from the name; aria-describedby still reads it (spec: directly referenced).
  note.setAttribute('aria-hidden', 'true');
  (after || els[0]).insertAdjacentElement('afterend', note);
  const off = () => { els.forEach(el => { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); el.removeEventListener('input', off); el.removeEventListener('change', off); delete el._ferr; }); note.remove(); };
  els.forEach(el => { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', note.id); el._ferr = off; el.addEventListener('input', off); el.addEventListener('change', off); });
  if (focus && els[0]) els[0].focus();
  return true;
}
const clearInvalid = el => { el && el._ferr && el._ferr(); };
const clearAllInvalid = root => { $$('[aria-invalid=true]', root).forEach(clearInvalid); };
export default { esc, $, $$, on, icon, rich, toast, menu, closeMenu, dialog, download, markInvalid, clearInvalid, clearAllInvalid };
