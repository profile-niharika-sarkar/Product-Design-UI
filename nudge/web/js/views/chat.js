// The WhatsApp phone: persona switcher, thread, suggestion chips, compose box and action cards with Undo.
import { $, esc, wa, on } from '../lib/dom.js';

const CHIPS = {
  team: ['help', 'today', 'add Anita 98111 00000 wants 20 candles', 'remind Sneha tomorrow 11am ask about the date', 'Meera called, needs 30 hampers by the 20th', 'move Dev quoted', 'won Priya 9500', 'find Rohan', 'list quoted', 'undo'],
  cust: ['Hi! Do you deliver candles to Pune?', 'What is the price for 100 diyas?', 'Can I visit the studio on Saturday?'],
};
const KIND = { reply: '', nudge: 'Reminder', digest: 'Morning digest', alert: 'Team alert' };

/** Turn service effects into the structured "what changed" cards shown under a reply. */
function cards(effects, f) {
  const out = [];
  for (const e of effects || []) {
    const c = e.contact;
    if (e.type === 'leadCreated') out.push({ t: 'Lead created', cid: c.id, rows: [['Name', c.name], ['Phone', f.phone(c.phone) || 'Not given'], ['Stage', f.stage(c.stage)], ['Owner', f.nameOf(c.owner, 'Unassigned')], ...(e.note ? [['Note', e.note]] : [])] });
    if (e.type === 'stageChanged') out.push({ t: `Moved to ${f.stage(e.to)}`, cid: c.id, rows: [['Lead', c.name], ['Stage', `${f.stage(e.from)} → ${f.stage(e.to)}`], ...(e.value ? [['Deal value', f.money(e.value)]] : []), ...(e.reason ? [[e.to === 'lost' ? 'Reason' : 'Note', e.reason]] : []), ...(e.closed ? [['Follow-ups closed', String(e.closed)]] : [])] });
    if (e.type === 'reminderScheduled') out.push({ t: 'Reminder scheduled', cid: c.id, rows: [['Lead', c.name], ['When', `${f.full(e.reminder.due)} (${f.rel(e.reminder.due)})`], ['Task', e.reminder.text || 'Follow up'], ['Nudge to', f.nameOf(e.reminder.owner)]] });
    if (e.type === 'reminderMoved') out.push({ t: 'Follow-up moved', cid: e.reminder.contact_id, rows: [['Lead', e.reminder.cname], ['When', `${f.full(e.reminder.due)} (${f.rel(e.reminder.due)})`]] });
    if (e.type === 'remindersClosed') out.push({ t: 'Follow-up closed', cid: c.id, rows: [['Lead', c.name], ['Closed', `${e.n} reminder${e.n > 1 ? 's' : ''}`]] });
    if (e.type === 'noteAdded') out.push({ t: 'Note saved', cid: c.id, rows: [['Lead', c.name], ['Note', e.text]] });
    if (e.type === 'leadUpdated') out.push({ t: 'Lead updated', cid: c.id, rows: [['Lead', c.name], ['Changed', e.changes.join(', ')]] });
    if (e.type === 'leadDeleted') out.push({ t: 'Lead deleted', cid: null, rows: [['Lead', c.name]] });
  }
  return out;
}

export function mountChat(ctx) {
  const { st, be, f, actions } = ctx;
  const msgs = $('#msgs'), say = $('#say');
  let shown = { who: null, n: 0 };

  st.select((s) => ({ persona: s.chat.persona, unread: s.chat.unread, chips: s.chat.chips, team: s.settings?.team }), ({ persona, unread, chips }) => {
    const ps = be.personas(), me = ps.find((p) => p.phone === persona), cust = !me?.staff, biz = st.get().settings.config.business.name;
    $('#who').style.gridTemplateColumns = `repeat(${ps.length},minmax(0,1fr))`;
    $('#who').innerHTML = ps.map((p) => `<button data-who="${esc(p.phone)}" aria-pressed="${p.phone === persona}">${esc(p.label)}<small>${esc(p.sub)}</small>${unread[p.phone] ? `<span class="badge" aria-label="${unread[p.phone]} unread">${unread[p.phone]}</span>` : ''}</button>`).join('');
    $('#barT').textContent = cust ? biz : `Nudge · ${biz}`;
    $('#barS').textContent = cust ? `Business account · you are ${me?.label || 'a customer'}, a customer` : `Business number · you are ${me?.label}`;
    say.placeholder = cust ? `Message ${biz}` : 'Type a command, e.g. remind Priya tomorrow 5pm';
    $('#chips').classList.toggle('hide', !chips);
    $('#suggT').textContent = chips ? 'Hide' : 'Show';
    $('#suggT').setAttribute('aria-expanded', chips);
    $('#suggL').textContent = chips ? 'Suggestions · tap to send' : 'Suggestions hidden';
    $('#chips').innerHTML = CHIPS[cust ? 'cust' : 'team'].map((c) => `<button class="chip" type="button">${esc(c)}</button>`).join('');
  });

  // Only the active thread is rendered; messages already on screen do not animate again.
  st.select((s) => ({ persona: s.chat.persona, th: s.chat.threads[s.chat.persona], undo: s.settings?.undoLabel, clock: s.clock }), ({ persona, th = [], undo }) => {
    const me = be.personas().find((p) => p.phone === persona);
    const from = shown.who === persona ? shown.n : th.length;
    shown = { who: persona, n: th.length };
    const lastUndoable = [...th].reverse().find((m) => m.undoLabel && !m.undone);
    let last = '', html = `<div class="m sys">${!me?.staff ? 'You are a customer messaging the shop. Nudge turns you into a lead and alerts the team.' : 'This is the shop’s WhatsApp number. Tap a suggestion below or type <b>help</b>.'}</div>`;
    th.forEach((m, i) => {
      const d = f.day(m.ts), fr = i >= from ? ' fresh' : '';
      if (d !== last) { html += `<div class="day">${esc(d)}</div>`; last = d; }
      if (m.who === 'sys') { html += `<div class="m sys${fr}">${esc(m.text)}</div>`; return; }
      const label = m.hint ? 'Needs more detail' : KIND[m.kind] || '';
      html += `<div class="m ${m.who}${m.hint ? ' hint' : ''}${fr}">${label ? `<span class="k">${label}</span>` : ''}${wa(m.text)}<span class="t">${esc(f.time(m.ts))}</span></div>`;
      const cs = cards(m.effects, f);
      const canUndo = m === lastUndoable && undo === m.undoLabel;
      html += cs.map((a, k) => `<div class="act${m.undone ? ' undone' : ''}${fr}"><h4>${esc(a.t)}${m.undone ? ' · undone' : ''}</h4><dl>${a.rows.map(([dt, dd]) => `<dt>${esc(dt)}</dt><dd>${esc(dd)}</dd>`).join('')}</dl>
        ${m.undone ? '' : `<div class="row2">${a.cid ? `<button class="btn sm" data-open="${a.cid}">Open lead</button>` : ''}${canUndo && k === cs.length - 1 ? '<button class="btn sm" data-undo="1">Undo</button>' : ''}</div>`}</div>`).join('');
    });
    msgs.innerHTML = html;
    msgs.scrollTop = 1e9;
  });

  const grow = () => { say.style.height = 'auto'; say.style.height = Math.min(124, say.scrollHeight + 2) + 'px'; $('#sendB').disabled = !say.value.trim(); };
  const sendBox = () => { const text = say.value.trim(); if (!text) return; say.value = ''; grow(); actions.send(text); say.focus({ preventScroll: true }); };
  say.addEventListener('input', grow);
  say.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendBox(); } });
  $('#compose').addEventListener('submit', (e) => { e.preventDefault(); sendBox(); });
  on($('#who'), 'click', '[data-who]', (b) => actions.persona(b.dataset.who));
  on($('#chips'), 'click', '.chip', (b) => actions.send(b.textContent));
  $('#suggT').addEventListener('click', actions.toggleChips);
  on(msgs, 'click', '[data-undo]', () => actions.undo());
  on(msgs, 'click', '[data-open]', (b) => { actions.setView('work'); actions.openLead(+b.dataset.open); });
  grow();
}
