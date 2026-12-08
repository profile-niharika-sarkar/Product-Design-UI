// A follow-up row (used by the Follow-ups tab and the lead drawer) and its actions.
import { esc, on } from '../lib/dom.js';

export function reminderRow(ctx, r, { inDrawer = false, editing = false } = {}) {
  const { f, be, st } = ctx, now = be.now(), cfg = st.get().settings.config;
  const status = r.done ? '<span class="tag ok">Completed</span>'
    : r.due >= now ? `<span class="tag due">Scheduled · nudge to ${esc(f.nameOf(r.owner))}</span>`
      : r.notified ? '<span class="tag late">Overdue · nudge delivered</span>' : '<span class="tag late">Due now · sending</span>';
  const can = ctx.can('reminder.manage');
  return `<div class="row"><div class="g">${inDrawer ? '' : `<b>${esc(r.cname)}</b> `}<span class="when ${!r.done && r.due < now ? 'late' : ''}">${esc(f.when(r.due))}</span> ${status}<small>${esc(r.text || 'Follow up')} · ${esc(f.nameOf(r.owner))}</small></div>
    ${r.done || !can ? (inDrawer || r.done ? '' : `<div class="acts"><button class="btn sm" data-open="${r.contact_id}">Open lead</button></div>`) : `<div class="acts"><button class="btn sm p" data-rdone="${r.id}">Done</button><button class="btn sm" data-snooze="${r.id}" data-by="snooze">+${cfg.reminders.snoozeMinutes >= 60 ? cfg.reminders.snoozeMinutes / 60 + ' hour' + (cfg.reminders.snoozeMinutes > 60 ? 's' : '') : cfg.reminders.snoozeMinutes + ' min'}</button><button class="btn sm" data-snooze="${r.id}" data-by="tomorrow">Tomorrow ${cfg.reminders.tomorrowHour % 12 || 12} ${cfg.reminders.tomorrowHour < 12 ? 'AM' : 'PM'}</button><button class="btn sm" data-resch="${r.id}" aria-expanded="${editing}">Reschedule</button>${inDrawer ? '' : `<button class="btn sm" data-open="${r.contact_id}">Open lead</button>`}</div>`}
    ${editing ? `<form class="resch" data-rid="${r.id}"><input type="datetime-local" name="due" value="${f.toInput(r.due < now ? now + 36e5 : r.due)}" required aria-label="New time"><input name="text" value="${esc(r.text)}" placeholder="What to do" class="grow" aria-label="Task" style="flex:1 1 140px"><select name="owner" aria-label="Nudge to">${st.get().settings.team.map((t) => `<option value="${esc(t.phone)}" ${t.phone === r.owner ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select><button class="btn sm p">Save</button><button class="btn sm" type="button" data-resch="0">Cancel</button></form>` : ''}</div>`;
}

/** Wire reminder actions inside root. `isActive()` lets several views share #view safely. */
export function wireReminders(ctx, root, isActive = () => true) {
  const { st, f, actions } = ctx;
  on(root, 'click', '[data-rdone]', (b) => isActive() && actions.run('completeReminder', { id: +b.dataset.rdone }));
  on(root, 'click', '[data-snooze]', (b) => isActive() && actions.run('snoozeReminder', { id: +b.dataset.snooze, by: b.dataset.by }));
  on(root, 'click', '[data-resch]', (b) => isActive() && st.set({ resch: +b.dataset.resch || null }));
  on(root, 'submit', 'form.resch', (fm, e) => {
    e.preventDefault(); if (!isActive()) return;
    const v = Object.fromEntries(new FormData(fm)), due = f.fromInput(v.due);
    if (!Number.isFinite(due)) return ctx.toast('Pick a valid date and time.');
    st.set({ resch: null });
    actions.run('rescheduleReminder', { id: +fm.dataset.rid, due, text: v.text, owner: v.owner });
  });
}
