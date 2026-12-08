import { $, esc, on, morph } from '../lib/dom.js';
import { reminderRow, wireReminders } from './reminders.js';

const GROUPS = [['overdue', 'Overdue'], ['today', 'Later today'], ['upcoming', 'Upcoming'], ['all', 'All open'], ['done', 'Completed']];
const EMPTY = { overdue: 'Nothing overdue. Nice.', today: 'Nothing else due today.', upcoming: 'Nothing scheduled after today.', all: 'No open follow-ups. In the chat, try “remind Sneha tomorrow 11am”.', done: 'No completed follow-ups yet.' };

export function mountFollowUps(ctx) {
  const { st, actions } = ctx;
  const view = $('#view'), active = () => st.get().tab === 'follow';
  st.select((s) => ({ tab: s.tab, data: s.data.follow, ui: s.fu, resch: s.resch, team: s.settings?.team, clock: s.clock }), ({ data, ui, resch, team }) => {
    if (!active() || !data) return;
    const c = data.counts, n = { ...c, all: c.overdue + c.today + c.upcoming };
    morph(view, `<div class="bar2"><div class="pills" style="margin:0" role="group" aria-label="Show">${GROUPS.map(([k, l]) => `<button class="btn sm" data-fu="${k}" aria-pressed="${ui.group === k}">${l} ${n[k]}</button>`).join('')}</div>
      <select id="fuOwner" aria-label="Whose follow-ups"><option value="all">Everyone</option>${team.map((t) => `<option value="${esc(t.phone)}" ${t.phone === ui.owner ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
      <div class="panel">${data.items.map((r) => reminderRow(ctx, r, { editing: resch === r.id })).join('') || `<div class="empty">${EMPTY[ui.group]}</div>`}</div>`);
  });
  on(view, 'click', '[data-fu]', (b) => active() && actions.setFilter('fu', { group: b.dataset.fu }));
  on(view, 'change', '#fuOwner', (el) => active() && actions.setFilter('fu', { owner: el.value }));
  on(view, 'click', '[data-open]', (b) => active() && actions.openLead(+b.dataset.open));
  wireReminders(ctx, view, active);
}
