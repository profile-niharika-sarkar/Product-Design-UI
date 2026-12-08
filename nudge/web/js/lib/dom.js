// DOM helpers shared by the views. All user data goes through esc() before it reaches innerHTML.
export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// WhatsApp-style formatting (*bold*, _italic_, wa.me links) on already-escaped text.
export const wa = (t) => esc(t)
  .replace(/\*([^*\n]+)\*/g, '<b>$1</b>')
  .replace(/(^|[\s(])_([^_\n]+)_/g, '$1<i>$2</i>')
  .replace(/wa\.me\/(\d+)/g, '<a href="https://wa.me/$1" target="_blank" rel="noopener">wa.me/$1</a>');
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** Replace a container's HTML, keeping focus and caret on the same control (by id) if it was inside. */
export function morph(el, html) {
  const a = document.activeElement, id = el.contains(a) ? a?.id : null;
  const pos = id && 'selectionStart' in a ? [a.selectionStart, a.selectionEnd] : null;
  el.innerHTML = html;
  if (id) {
    const b = document.getElementById(id);
    if (b) { b.focus({ preventScroll: true }); if (pos && b.setSelectionRange) try { b.setSelectionRange(...pos); } catch { /* not a text control */ } }
  }
}

/** Delegated event handling: on(root, 'click', '[data-x]', (el, e) => …). */
export function on(root, type, selector, fn) {
  root.addEventListener(type, (e) => {
    const el = e.target.closest?.(selector);
    if (el && root.contains(el)) fn(el, e);
  });
}
