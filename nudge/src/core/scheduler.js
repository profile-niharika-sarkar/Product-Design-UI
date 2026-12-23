/* core/scheduler · simulated clock, due nudges, morning digest */

import W from './when.js';
import F from './format.js';

function createClock(start) {
  let offset = 0, pinned = start ?? null;
  return {
    now: () => pinned != null ? pinned : Date.now() + offset,
    get offset() { return offset; }, set offset(v) { offset = v || 0; },
    get pinned() { return pinned; },
    pin(t) { pinned = t; }, unpin() { pinned = null; },
    advance(ms) { if (pinned != null) pinned += ms; else offset += ms; },
    setTime(t) { if (pinned != null) pinned = t; else offset = t - Date.now(); },
    live() { offset = 0; },
  };
}
function createScheduler({ store, clock, configRef, post, uid }) {
  const cfg = () => configRef.get();
  const fmt = F.createFormat(cfg);
  const team = () => store.meta('team') || [];
  function dueReminders(now) { return store.reminders().filter(r => r.status === 'open' && !r.notifiedAt && r.at <= now).sort((a, b) => a.at - b.at); }
  function tick() {
    const now = clock.now();
    let sent = 0;
    const due = dueReminders(now);
    const digestDue = W.parts(now).h >= cfg().digestHour && store.meta('lastDigest') !== W.dayKey(now);
    if (!due.length && !digestDue) return { sent: 0 };
    store.transaction(() => {
      for (const r of due) {
        const c = store.getContact(r.contactId); if (!c) continue;
        store.putReminder({ ...r, notifiedAt: now });
        const late = now - r.at > 30 * W.MIN;
        post('actor:' + r.ownerId, { from: 'nudge', text: `⏰ Time to follow up with *${c.name}*`,
          card: { title: late ? `Overdue · ${W.formatWhen(r.at, now)}` : 'Follow-up due', tone: late ? 'red' : 'amber', rows: [['Lead', c.name], ['What', r.text], ...(c.phone ? [['Phone', F.fmtPhone(c.phone)]] : [])] },
          actions: [{ label: 'Done', op: 'completeReminder', args: { rid: r.id } }, { label: `Snooze ${snoozeLabel()}`, op: 'snoozeReminder', args: { rid: r.id } }, { label: 'Open lead', ui: 'open', id: c.id }] });
        const owner = team().find(t => t.id === r.ownerId);
        store.addOutbox({ id: uid('o'), at: now, kind: 'reminder', actorId: r.ownerId, to: owner ? owner.name : 'Team', contactId: c.id, toName: owner ? owner.name : 'Team', text: `⏰ Follow up with ${c.name}: ${r.text}` });
        sent++;
      }
      if (digestDue) { digest(now); sent++; }
    });
    return { sent };
  }
  const snoozeLabel = () => { const m = cfg().reminders.snoozeMinutes; return m % 1440 === 0 ? `${m / 1440}d` : m % 60 === 0 ? `${m / 60}h` : `${m}m`; };
  function digest(now) {
    store.setMeta('lastDigest', W.dayKey(now));
    const open = store.reminders().filter(r => r.status === 'open');
    for (const member of team()) {
      const mine = open.filter(r => r.ownerId === member.id);
      const overdue = mine.filter(r => r.at <= now), today = mine.filter(r => r.at > now && W.daysBetween(now, r.at) === 0);
      const coldCount = store.contacts().filter(c => c.ownerId === member.id && (cfg().stages.find(s => s.id === c.stage) || {}).type === 'open'
        && (now - (c.lastTouchAt || c.createdAt)) / W.DAY >= cfg().coldDays && !store.remindersFor(c.id).some(r => r.status === 'open')).length;
      if (!overdue.length && !today.length && !coldCount) continue;
      const name = id => (store.getContact(id) || {}).name || '—';
      const lines = [...overdue.map(r => `${name(r.contactId)} — ${r.text} (overdue)`), ...today.map(r => `${name(r.contactId)} — ${r.text} (${W.fmtTime(r.at)})`)].slice(0, 6);
      const text = `☀️ Good morning, ${member.name.split(' ')[0]}! ${overdue.length} overdue, ${today.length} due today${coldCount ? `, ${coldCount} going cold` : ''}.`;
      post('actor:' + member.id, { from: 'nudge', text, card: { title: 'Morning digest', tone: overdue.length ? 'red' : 'amber', list: lines }, actions: [{ label: 'Show today', say: 'today' }] });
      store.addOutbox({ id: uid('o'), at: now, kind: 'digest', actorId: member.id, to: member.name, toName: member.name, contactId: null, text: text + (lines.length ? '\n' + lines.map(l => '• ' + l).join('\n') : '') });
    }
  }
  function nextReminderAt() {
    const now = clock.now();
    const next = store.reminders().filter(r => r.status === 'open' && r.at > now).sort((a, b) => a.at - b.at)[0];
    return next ? next.at : null;
  }
  return { tick, nextReminderAt, digest };
}
export default { createClock, createScheduler };
