/* ui/views/followups */

import D from '../dom.js';
import W from '../../core/when.js';

export default {
  mount(el, ctx) {
    const { esc } = D;
    el.innerHTML = `<div class="toolbar"><div class="seg" role="group" aria-label="Whose follow-ups" id="fuSeg"></div></div><div id="fuBody"></div>`;
    const off = ctx.bind(s => ({ v: s.version, m: s.minute, a: s.actorId, mine: s.fuMine, can: s.perms['reminder.manage'] }), ({ a, mine }) => ctx.api.call('followUps', { actorId: a, mine }), (fu, { mine, can }) => {
      D.$('#fuSeg', el).innerHTML = `<button type="button" aria-pressed="${!mine}" data-mine="0">Everyone</button><button type="button" aria-pressed="${mine}" data-mine="1">Mine</button>`;
      if (!fu) return;
      const now = ctx.api.now();
      const row = (r, tone) => `<div class="row"><div class="main"><button type="button" class="linkish" data-open="${esc(r.contactId)}">${esc(r.contactName)}</button><span>${esc(r.text)} · ${esc(r.ownerName.split(' ')[0])}${r.value ? ' · ' + ctx.fmt.moneyShort(r.value) : ''}</span></div>
        <span class="when ${tone}" title="${esc(W.fullText(r.at))}">${esc(W.formatWhen(r.at, now))}</span>
        <div class="acts"><button type="button" class="btn sm" data-done="${esc(r.id)}" ${can ? '' : 'disabled'}>Done</button><button type="button" class="btn sm ghost" data-snooze="${esc(r.id)}" ${can ? '' : 'disabled'}>Snooze</button><button type="button" class="btn sm ghost" data-move="${esc(r.id)}" ${can ? '' : 'disabled'}>Move</button></div></div>`;
      const sect = (title, tone, items, render, emptyMsg) => `<section class="sect"><h3 class="${tone}">${title} <span class="tag ${tone}">${items.length}</span></h3><div class="list">${items.length ? items.map(render).join('') : `<div class="empty">${emptyMsg}</div>`}</div></section>`;
      D.$('#fuBody', el).innerHTML =
        sect('Overdue', 'red', fu.overdue, r => row(r, 'red'), 'Nothing overdue. Nice work.') +
        sect('Today', 'amber', fu.today, r => row(r, 'amber'), 'Nothing else due today.') +
        sect('Next 7 days', '', fu.upcoming, r => row(r, ''), 'No follow-ups scheduled this week.') +
        (fu.later ? `<p class="muted" style="font-size:13px;margin-top:8px">+ ${fu.later} scheduled later</p>` : '') +
        sect('Going cold', '', fu.cold, c => `<div class="row"><div class="main"><button type="button" class="linkish" data-open="${esc(c.id)}">${esc(c.name)}</button><span>${esc(c.stageLabel)} · quiet for ${Math.floor(c.quietDays)} days · ${esc(c.ownerName.split(' ')[0])}</span></div><div class="acts"><button type="button" class="btn sm" data-plan="${esc(c.id)}" ${can ? '' : 'disabled'}>Plan follow-up</button></div></div>`, `No open leads quiet for ${ctx.state.get().config.coldDays}+ days.`);
    });
    D.on(el, 'click', '[data-mine]', (e, b) => ctx.state.set({ fuMine: b.dataset.mine === '1' }));
    D.on(el, 'click', '[data-open]', (e, b) => ctx.openLead(b.dataset.open));
    D.on(el, 'click', '[data-plan]', (e, b) => ctx.openLead(b.dataset.plan, '#remIn'));
    D.on(el, 'click', '[data-done]', (e, b) => ctx.run('completeReminder', { rid: b.dataset.done }, { success: r => `Done: ${r.contact.name}` }));
    D.on(el, 'click', '[data-snooze]', (e, b) => ctx.run('snoozeReminder', { rid: b.dataset.snooze }, { success: r => `Snoozed to ${W.formatWhen(r.reminder.at, ctx.api.now())}` }));
    D.on(el, 'click', '[data-move]', (e, b) => ctx.rescheduleReminder(b.dataset.move));
    return off;
  },
};
