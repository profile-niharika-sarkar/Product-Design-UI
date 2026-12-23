/* ui/views/chat · WhatsApp phone simulator */

import D from '../dom.js';
import W from '../../core/when.js';
import F from '../../core/format.js';

export default {
  mount(ctx) {
    const root = D.$('#chatcol'), { esc, icon } = D;
    root.innerHTML = `<div class="persona" role="radiogroup" aria-label="Who is texting" id="personas"></div>
      <div class="custpick" id="custpick" hidden></div>
      <div class="phone">
        <div class="ph-bar" id="phbar"></div>
        <div class="msgs" id="msgs" role="log" aria-live="polite" aria-label="Conversation" tabindex="0"></div>
        <div class="cmdbar"><button type="button" class="cmdtog" id="cmdtog" aria-controls="chips"><span id="cmdL">Commands</span>${icon('chev')}</button><div class="chips" id="chips"></div></div>
        <form class="compose" id="compose" autocomplete="off"><label class="sr" for="say">Message</label>
          <textarea id="say" rows="1" placeholder="Message" enterkeyhint="send" aria-describedby="kbdHint"></textarea>
          <button class="send" id="sendB" aria-label="Send" disabled>${icon('send')}</button></form>
      </div>
      <p class="kbd" id="kbdHint">Enter to send · Shift+Enter new line · ↑ recalls last</p>`;
    const msgsEl = D.$('#msgs'), say = D.$('#say'), sendB = D.$('#sendB');
    const { member, personas: PERSONAS } = ctx;

    ctx.state.select(s => ({ p: s.persona, team: s.team, c: s.customer, customers: s.customers }), ({ p, c, customers }) => {
      D.$('#personas').innerHTML = PERSONAS.map(([k, l]) => {
        const sub = k === 'customer' && ctx.api.kind === 'remote' ? 'Never sends real messages' : k === 'customer' ? (customers.find(x => x.phone === c) || {}).name || F.fmtPhone(c) : (member(k) || {}).name;
        return `<button type="button" role="radio" aria-checked="${p === k}" tabindex="${p === k ? 0 : -1}" data-persona="${k}"><b>${l}</b><small>${esc(sub || '')}</small></button>`;
      }).join('');
      const pick = D.$('#custpick');
      pick.hidden = p !== 'customer';
      if (p === 'customer') pick.innerHTML = `<label class="f"><span>Texting as</span><select id="custSel">${customers.map(x => `<option value="${esc(x.phone)}" ${x.phone === c ? 'selected' : ''}>${esc(x.name)} · ${esc(F.fmtPhone(x.phone))}</option>`).join('')}<option value="new">New number…</option></select></label>`;
      const ws = ctx.state.get().config.workspaceName;
      D.$('#phbar').innerHTML = p === 'customer'
        ? `<div class="av" aria-hidden="true">${esc(ws.split(/\s+/).map(w => w[0]).join('').slice(0, 2))}</div><div><b>${esc(ws)}</b><small>Business account</small></div><span class="tag">Customer view</span>`
        : `<div class="av" aria-hidden="true">n.</div><div><b>Nudge</b><small>Assistant · ${esc((member(p) || {}).name || '')}'s chat</small></div><span class="tag acc">${(member(p) || {}).role === 'owner' ? 'Owner' : 'Member'}</span>`;
      say.placeholder = p === 'customer' ? `Message ${ws}` : 'Type a command, e.g. today';
    });

    // messages: re-render when data version or chat identity changes
    let seq = 0, lastKey = '', lastCount = 0;
    ctx.state.select(s => ({ v: s.version, who: ctx.chatActorId() }), async ({ who }) => {
      const my = ++seq;
      const list = await ctx.api.call('thread', { threadId: who.startsWith('cust:') ? who : 'actor:' + who, actorId: who }).catch(() => []);
      if (my !== seq) return;
      const cust = who.startsWith('cust:'), ws = ctx.state.get().config.workspaceName, now = ctx.api.now();
      let day = '', html = '';
      for (const m of list) {
        const k = W.dayKey(m.at);
        if (k !== day) { day = k; html += `<div class="daysep">${esc(W.formatDate(m.at, now))}</div>`; }
        html += bubble(m, cust, ws);
      }
      if (!list.length) html = `<div class="daysep">No messages yet</div><div class="bub nudge"><span class="who">${cust ? esc(ws) : 'Nudge'}</span>${cust ? 'Say hello — the business will see you as a new lead.' : D.rich('Hi! Try `help`, `today` or `add Priya Nair 99000 12345 12k`.')}</div>`;
      const nearBottom = msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 120;
      msgsEl.innerHTML = html;
      if (lastKey !== who || nearBottom || list.length > lastCount) msgsEl.scrollTop = msgsEl.scrollHeight;
      lastKey = who; lastCount = list.length;
    });
    function bubble(m, cust, ws) {
      const mine = m.from === 'me';
      const who = mine ? '' : `<span class="who">${cust ? esc(ws) : 'Nudge'}${m.auto ? ' · auto-reply' : ''}</span>`;
      let card = '';
      if (m.card) {
        const c = m.card;
        card = `<div class="mcard ${esc(c.tone || '')}"><h4>${esc(c.title)}</h4>${c.rows ? `<dl>${c.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}${c.list && c.list.length ? `<ul>${c.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`;
      }
      const acts = [];
      if (m.undoId && m.canUndo && ctx.chatCan('undo')) acts.push(`<button type="button" class="btn sm" data-undo="${esc(m.undoId)}">${icon('undo')}Undo</button>`);
      if (m.leadId) acts.push(`<button type="button" class="btn sm ghost" data-open="${esc(m.leadId)}">Open lead</button>`);
      (m.actions || []).forEach((a, i) => acts.push(`<button type="button" class="btn sm ${i ? 'ghost' : ''}" ${a.ui === 'open' ? `data-open="${esc(a.id)}"` : a.say ? `data-say="${esc(a.say)}"` : `data-op="${esc(a.op)}" data-args="${esc(JSON.stringify(a.args || {}))}"`}>${esc(a.label)}</button>`));
      if (m.suggest) acts.push(`<button type="button" class="btn sm" data-fill="${esc(m.suggest)}">Use “${esc(m.suggest.split(' ')[0])}”</button>`);
      const t = new Date(m.at);
      return `<div class="bub ${mine ? 'me' : 'nudge'} ${m.error ? 'err' : ''}">${who}${m.text ? D.rich(m.text) : ''}${card}${acts.length ? `<div class="mc-acts">${acts.join('')}</div>` : ''}<time datetime="${t.toISOString()}">${W.fmtTime(m.at)}</time></div>`;
    }

    // command chips
    const TEAM_CHIPS = [['help', 1], ['today', 1], ['list', 1], ['add Priya Nair 99000 12345 12k diwali hampers'], ['remind Kavya tomorrow 11am send sample photos'], ['note Meera prefers rose and sandalwood'],
      ['move Sana quoted'], ['won Arjun 22k'], ['lost Nisha timing'], ['done Kavya'], ['find wedding'], ['undo', 1]];
    const CUST_CHIPS = [['Hi! Do you take bulk orders?'], ['What would 100 jar candles cost?'], ['Can you deliver by Friday?'], ['Please share your catalogue']];
    ctx.state.select(s => ({ p: s.persona, open: s.chipsOpen }), ({ p, open }) => {
      const chips = p === 'customer' ? CUST_CHIPS : TEAM_CHIPS;
      D.$('#chips').innerHTML = chips.map(([t, send]) => { const [w, ...r] = t.split(' '); return `<button type="button" class="chip" data-chip="${esc(t)}" ${send ? 'data-send="1"' : ''} title="${send ? 'Send' : 'Fill in'}: ${esc(t)}">${p === 'customer' ? esc(t) : `<code>${esc(w)}</code>${r.length ? ' ' + esc(r.slice(0, 2).join(' ')) + (r.length > 2 ? '…' : '') : ''}`}</button>`; }).join('');
      D.$('#chips').hidden = !open;
      D.$('#cmdtog').setAttribute('aria-expanded', String(open));
      D.$('#cmdL').textContent = p === 'customer' ? 'Sample messages' : 'Commands';
    });

    // interactions
    const history = [];
    const autosize = () => { say.style.height = 'auto'; say.style.height = Math.min(say.scrollHeight, 120) + 'px'; sendB.disabled = !say.value.trim(); };
    const fill = text => { say.value = text; autosize(); say.focus(); say.setSelectionRange(text.length, text.length); };
    async function send(text) {
      text = String(text || '').trim();
      if (!text) return;
      const s = ctx.state.get(), who = ctx.chatActorId();
      const cust = s.persona === 'customer' ? s.customers.find(c => c.phone === s.customer) : null;
      history.push(text);
      say.value = ''; autosize();
      msgsEl.insertAdjacentHTML('beforeend', bubble({ from: 'me', text, at: ctx.api.now() }, !!cust, ''));   // shown at once; the stored copy replaces it
      const shown = msgsEl.lastElementChild; msgsEl.scrollTop = msgsEl.scrollHeight;
      try {
        // Customers are not team members: their messages go through the WhatsApp webhook, not the bot.
        if (cust) await ctx.api.call('inbound', { phone: cust.phone, name: cust.name, text });
        else await ctx.api.call('bot', { actorId: who, text });
      }
      catch (e) { D.toast(e.message || 'Message failed', { tone: 'error' }); shown.remove(); say.value = text; autosize(); }
    }
    D.$('#compose').addEventListener('submit', e => { e.preventDefault(); send(say.value); });
    say.addEventListener('input', autosize);
    say.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(say.value); }
      else if (e.key === 'ArrowUp' && !say.value && history.length) { e.preventDefault(); fill(history[history.length - 1]); }
    });
    D.on(root, 'click', '[data-persona]', (e, b) => ctx.setPersona(b.dataset.persona));
    D.on(root, 'keydown', '[data-persona]', (e, b) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      const order = PERSONAS.map(p => p[0]), next = order[(order.indexOf(b.dataset.persona) + keys[e.key] + PERSONAS.length) % PERSONAS.length];
      ctx.setPersona(next);
      requestAnimationFrame(() => { const nb = root.querySelector(`[data-persona="${next}"]`); nb && nb.focus(); });
    });
    D.on(root, 'change', '#custSel', async (e, sel) => {
      if (sel.value !== 'new') return ctx.state.set({ customer: sel.value });
      const res = await D.dialog({
        title: 'Text as a new customer',
        body: `<div class="grid2"><label class="f"><span>Name</span><input name="name" autofocus placeholder="Farah Khan"></label><label class="f"><span>WhatsApp number</span><input name="phone" inputmode="tel" placeholder="98765 43210"></label></div>`,
        actions: [{ label: 'Cancel', value: 'cancel' }, { label: 'Start chat', value: 'ok', primary: true }],
        onSubmit: form => {
          const phone = F.normPhone(form.elements.phone.value, ctx.state.get().config.countryCode), name = form.elements.name.value.trim();
          if (!name || !phone) { D.toast('Add a name and a valid number.', { tone: 'error' }); return false; }
          return { name, phone };
        },
      });
      if (!res) { sel.value = ctx.state.get().customer; return; }
      const list = ctx.state.get().customers.filter(c => c.phone !== res.phone);
      ctx.state.set({ customers: [...list, res], customer: res.phone });
    });
    D.on(root, 'click', '#cmdtog', () => ctx.state.set({ chipsOpen: !ctx.state.get().chipsOpen }));
    D.on(root, 'click', '[data-chip]', (e, b) => b.dataset.send ? send(b.dataset.chip) : fill(b.dataset.chip));
    D.on(msgsEl, 'click', '[data-undo]', (e, b) => ctx.undo(b.dataset.undo, ctx.chatActorId()));
    D.on(msgsEl, 'click', '[data-open]', (e, b) => ctx.openLead(b.dataset.open));
    D.on(msgsEl, 'click', '[data-say]', (e, b) => send(b.dataset.say));
    D.on(msgsEl, 'click', '[data-fill]', (e, b) => fill(b.dataset.fill));
    D.on(msgsEl, 'click', '[data-op]', (e, b) => ctx.run(b.dataset.op, { ...JSON.parse(b.dataset.args || '{}'), actorId: ctx.chatActorId() }, { success: r => b.dataset.op === 'completeReminder' ? `Done: ${r.contact.name}` : `Snoozed to ${W.formatWhen(r.reminder.at, ctx.api.now())}` }));
  },
};
