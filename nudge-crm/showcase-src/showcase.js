
/* ══════════════════════════════════════════════════════════════════════════════
   SHOWCASE · the page around the live CRM.
   Talks to the CRM only through its public context (delivered by the
   `nudge:ready` event) and pure core modules. No timers of its own: everything
   repaints from state subscriptions, so it follows +1h / +1d skips instantly.
   All dynamic content is built with DOM APIs (textContent), never HTML strings.
   ══════════════════════════════════════════════════════════════════════════════ */
define('ui/showcase', ['core/when', 'core/scoring', 'core/permissions', 'core/bot', 'ui/dom', 'ui/views/dialogs'], (W, S, P, B, D, Dlg) => {
  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /** Tiny element builder: h('li', { class: 'x' }, 'text', childNode) */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) el.setAttribute(k, v === true ? '' : v);
    el.append(...kids.flat().filter(k => k != null && k !== false));
    return el;
  }
  /** Static icon from the CRM's own SVG set (constant markup, no user data). */
  const tpl = document.createElement('template');
  const svg = name => { tpl.innerHTML = D.icon(name); return tpl.content.firstElementChild; };
  function hydrateIcons(root = document) { root.querySelectorAll('i[data-icon]').forEach(i => i.replaceWith(svg(i.dataset.icon))); }

  const count = (k, n) => document.querySelectorAll(`[data-count="${k}"]`).forEach(el => { el.textContent = String(n); });
  function staticCounts() {
    count('commands', Object.keys(B.COMMANDS).length);
    count('roles', Object.keys(P.ROLES).length);
    count('perms', Object.keys(P.CATALOG).length);
    try { count('tests', requireModule('tests/suite').tests.length); } catch { /* suite optional */ }
  }

  /* nav: highlight the section in view */
  function activeSection() {
    const links = [...document.querySelectorAll('.sx-links a[data-sec]')];
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => { if (a.dataset.sec === e.target.id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(a => { const s = $(a.dataset.sec); s && io.observe(s); });
    return () => io.disconnect();
  }

  /* menu: disclosure with Esc, click-away and focus return */
  function menu() {
    const b = $('sxMenuB'), sh = $('sxSheet');
    const items = () => [...sh.querySelectorAll('a,button')].filter(n => n.offsetParent !== null);
    const set = (open, refocus) => {
      sh.hidden = !open; b.setAttribute('aria-expanded', String(open));
      if (open) items()[0]?.focus(); else if (refocus) b.focus();
    };
    const onKey = e => {
      if (sh.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); set(false, true); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const list = items(), i = list.indexOf(document.activeElement);
        e.preventDefault(); list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus();
      }
    };
    const onAway = e => { if (!sh.hidden && !sh.contains(e.target) && !b.contains(e.target)) set(false); };
    b.addEventListener('click', () => set(sh.hidden));
    sh.addEventListener('click', e => { if (e.target.closest('a,button')) set(false); });
    sh.addEventListener('focusout', e => { if (!sh.hidden && e.relatedTarget && !sh.contains(e.relatedTarget) && e.relatedTarget !== b) set(false); });
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onAway);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onAway); };
  }

  /* one delegated click handler for every page-level action */
  function actions(ctx) {
    const toWork = () => $('workspace').scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth' });
    const onClick = e => {
      const act = e.target.closest('[data-act]');
      if (act) {
        const k = act.dataset.act;
        if (k === 'theme') { const s = ctx.state.get(), dark = s.theme === 'dark' || (s.theme === 'auto' && s.osDark); ctx.state.set({ theme: dark ? 'light' : 'dark' }); }
        else if (k === 'tests') Dlg.data(ctx);
        else if (k === 'settings') Dlg.settings(ctx);
        else if (k === 'reset') ctx.dataAction('reset');
        return;
      }
      const say = e.target.closest('[data-say]');
      if (say) {
        if (ctx.state.get().persona === 'customer') ctx.setPersona('owner');
        ctx.state.set({ view: 'chat' });
        toWork();
        requestAnimationFrame(() => {
          const form = document.getElementById('compose'), ta = form && form.querySelector('textarea');
          if (!ta) return;
          ta.value = say.dataset.say; ta.dispatchEvent(new Event('input')); form.requestSubmit();
        });
        return;
      }
      // On narrow screens the frame shows one pane at a time: launching always opens the workspace pane.
      if (e.target.closest('[data-launch]') && matchMedia('(max-width: 979px)').matches) ctx.state.set({ view: 'work' });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }

  /* nav status mirrors the CRM's (possibly fast-forwarded) clock, once a minute */
  function status(ctx) {
    const el = $('sxStatus'), dot = $('sxDot');
    return ctx.state.select(s => s.minute, () => {
      const now = ctx.api.now(), d = new Date(now), sim = Math.abs(ctx.api.clockOffset()) > 30e3;
      const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      const time = h('time', { datetime: d.toISOString() }, `${day} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
      el.replaceChildren(sim ? 'Simulated · ' : 'Live · ', h('b', null, time));
      dot.classList.toggle('sim', sim);
    });
  }

  /* C/01 natural-language parsing, using the bot's own parser */
  function whenCard(ctx) {
    const inp = $('sxWhen'), at = $('sxWhenAt'), what = $('sxWhenWhat'), rel = $('sxWhenRel');
    const paint = () => {
      const now = ctx.api.now(), cfg = ctx.state.get().config;
      const r = W.parseWhen(inp.value, now, { defaultHour: cfg.reminders.defaultHour });
      at.textContent = r ? W.formatWhen(r.at, now) : 'Add a day or time';
      at.classList.toggle('none', !r);
      what.textContent = (r && r.rest) || (inp.value.trim() && !r ? inp.value.trim() : 'Follow up');
      rel.textContent = r ? W.relative(r.at, now) : '—';
      inp.setAttribute('aria-invalid', String(!r && !!inp.value.trim()));
      // the confirmation the bot would send back for `remind Kavya <text>`
      $('sxWhenMe').replaceChildren(`remind Kavya ${inp.value.trim()}`);
      $('sxWhenReply').replaceChildren(...(r
        ? [h('b', null, 'Follow-up set'), ` · Kavya Iyer, ${W.formatWhen(r.at, now)}${r.rest ? ` — ${r.rest}` : ''}`]
        : [h('b', null, 'No time found'), ` · I'll default to ${W.formatWhen(W.atTime(W.addDays(now, cfg.reminders.defaultOffsetDays), cfg.reminders.defaultHour), now)}`]));
    };
    inp.addEventListener('input', paint);
    D.on(inp.parentElement.querySelector('.sx-chips'), 'click', '[data-when]', (e, b) => { inp.value = b.dataset.when; paint(); });
    return ctx.state.select(s => s.minute, paint);
  }

  /* C/02 scoring, with the live config's weights and stages */
  function scoreCard(ctx) {
    const v = $('sxVal'), st = $('sxStg'), q = $('sxQuiet'), tier = $('sxTier'), why = $('sxWhy');
    const TIER = { hot: ['acc', 'Hot'], warm: ['amber', 'Warm'], cold: ['', 'Cold'] };
    const paint = () => {
      const cfg = ctx.state.get().config, now = ctx.api.now(), open = cfg.stages.filter(s => s.type === 'open');
      st.max = String(Math.max(0, open.length - 1));
      const stage = open[Math.min(+st.value, open.length - 1)] || open[0];
      const c = { stage: stage.id, value: +v.value, lastTouchAt: now - (+q.value) * W.DAY, createdAt: now - 20 * W.DAY };
      const r = S.scoreLead(c, { now, config: cfg, openReminders: [] });
      $('sxScore').textContent = r.score;
      $('sxMeter').style.width = r.score + '%';
      const [cls, label] = TIER[r.tier] || ['', r.tier];
      tier.className = 'tag ' + cls;
      tier.replaceChildren(h('i', { class: 'dot ' + r.tier, 'aria-hidden': 'true' }), `${label} priority`);
      $('sxValO').textContent = ctx.fmt.money(+v.value);
      $('sxStgO').textContent = stage.label;
      $('sxQuietO').textContent = q.value === '0' ? 'Today' : `${q.value} day${q.value === '1' ? '' : 's'}`;
      why.replaceChildren(...(r.reasons.length ? r.reasons : ['No strong signals yet']).map(x => h('span', { class: 'tag' }, x)));
    };
    [v, st, q].forEach(x => x.addEventListener('input', paint));
    return ctx.state.select(s => ({ c: s.config, m: s.minute }), paint);
  }

  /* hero panel + C/03, C/04, C/06 read the real workspace and repaint when it changes */
  function liveCards(ctx) {
    const owner = () => (ctx.state.get().team.find(t => t.role === 'owner') || {}).id;
    return ctx.bind(s => ({ v: s.version, m: s.minute, c: s.config }), async () => {
      const a = owner();
      const [fu, ins, k] = await Promise.all([
        ctx.api.call('followUps', { actorId: a, mine: false }), ctx.api.call('insights', { actorId: a }), ctx.api.call('kpis', { actorId: a }),
      ]);
      return { fu, ins, k };
    }, (d, { c: cfg }, err) => {
      if (!d) { if (err) $('sxLiveSub').textContent = 'Workspace unavailable'; return; }
      const now = ctx.api.now(), me = ctx.state.get().team.find(t => t.id === owner()) || { name: 'there' };
      const { fu, ins, k } = d, f = ctx.fmt;
      // hero: live snapshot
      $('sxLiveSub').textContent = `${cfg.workspaceName} · ${W.formatWhen(now, now)}`;
      const mini = (label, value, tone) => h('div', null, h('span', null, label), h('b', { class: tone || null }, value));
      $('sxMini').replaceChildren(
        mini('Open pipeline', f.moneyShort(k.openValue)),
        mini('Due or overdue', String(k.dueToday + k.overdue), k.overdue ? 'warn' : null),
        mini('Win rate', k.winRate == null ? '—' : f.pct(k.winRate)));
      const rows = [...fu.overdue.map(r => [r, 'red', 'Overdue']), ...fu.today.map(r => [r, 'amber', W.fmtTime(r.at)]), ...fu.upcoming.map(r => [r, '', W.formatWhen(r.at, now)])].slice(0, 4);
      const initials = n => n.split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase();
      $('sxFu').replaceChildren(...(rows.length ? rows.map(([r, tone, when]) => h('li', null,
        h('span', { class: 'sx-av', 'aria-hidden': 'true' }, initials(r.contactName)),
        h('div', null, h('b', null, r.contactName), h('small', null, `${r.text} · ${r.ownerName.split(' ')[0]}`)),
        h('span', { class: 'tag ' + tone }, when))) : [h('li', null, h('p', { class: 'sx-empty' }, 'Nothing scheduled this week.'))]));
      // digest (same wording as the scheduler's WhatsApp message)
      const mine = { overdue: fu.overdue.filter(r => r.ownerId === me.id), today: fu.today.filter(r => r.ownerId === me.id) };
      $('sxDigestAt').textContent = `Each person's own list on WhatsApp, every day at ${String(cfg.digestHour).padStart(2, '0')}:00.`;
      const items = [...mine.overdue.map(r => h('li', null, `${r.contactName} — ${r.text} `, h('span', { class: 'late' }, '(overdue)'))), ...mine.today.map(r => h('li', null, `${r.contactName} — ${r.text} (${W.fmtTime(r.at)})`))].slice(0, 4);
      const cold = fu.cold.filter(c => c.ownerId === me.id).length;
      $('sxDigest').replaceChildren(
        `☀️ Good morning, ${me.name.split(' ')[0]}! ${mine.overdue.length} overdue, ${mine.today.length} due today${cold ? `, ${cold} going cold` : ''}.`,
        items.length ? h('ul', null, items) : null,
        h('small', null, `${String(cfg.digestHour).padStart(2, '0')}:00`));
      // auto-reply, from the configured template
      const tpl = (cfg.autoReply || '').trim();
      $('sxAuto').replaceChildren(...(tpl
        ? [tpl.replace(/\{name\}/g, 'Meera').replace(/\{workspace\}/g, cfg.workspaceName).replace(/([^.])\.\.(?!\.)/g, '$1.'), h('small', null, '10:02 · automatic')]
        : ['Auto-reply is turned off in Settings.']));
      // win rate + stage funnel (single series: one hue; won/lost carry an icon and their label)
      $('sxWin').textContent = ins.winRate == null ? '—' : Math.round(ins.winRate * 100) + '%';
      $('sxWinSub').textContent = ins.winRate == null ? 'No deals closed in the last 30 days yet.' : `${ins.won30.count} won · ${ins.lost30.count} lost · ${f.moneyShort(ins.won30.value)} closed in 30 days`;
      const max = Math.max(1, ...ins.funnel.map(s => s.count));
      const fig = $('sxFunnel');
      fig.replaceChildren(fig.querySelector('figcaption'), ...ins.funnel.map(s => {
        const kind = s.type === 'won' ? 'won' : s.type === 'lost' ? 'lost' : '';
        const fill = h('div', { class: 'fl ' + kind }); fill.style.width = (100 * s.count / max) + '%';
        return h('div', { class: 'sx-fr', title: `${s.label}: ${s.count} lead${s.count === 1 ? '' : 's'} · ${f.money(s.value)}` },
          h('span', { class: 'lbl' }, kind ? svg(kind === 'won' ? 'check' : 'x') : null, s.label),
          h('div', { class: 'tr', role: 'img', 'aria-label': `${s.label}: ${s.count} leads, ${f.money(s.value)}` }, fill),
          h('span', { class: 'v' }, `${s.count} · ${f.moneyShort(s.value)}`));
      }));
      count('stages', cfg.stages.length); count('hour', cfg.reminders.defaultHour); count('snooze', cfg.reminders.snoozeMinutes); count('undo', cfg.undoDepth); count('cold', cfg.coldDays);
    });
  }

  /* C/05 a self-contained undo illustration (does not touch the workspace) */
  function undoCard() {
    const b = $('sxUndoB'), st = $('sxUndoSt'), label = b.querySelector('span');
    let undone = false;
    b.addEventListener('click', () => {
      undone = !undone;
      st.replaceChildren(...(undone
        ? [h('b', null, h('s', null, 'Arjun Das → Won')), h('span', null, 'Undone · back in Negotiating')]
        : [h('b', null, 'Arjun Das → Won'), h('span', null, 'Just now · by Asha')]));
      label.textContent = undone ? 'Redo' : 'Undo';
    });
  }

  let offs = null;
  /** Wire the page to a CRM context once; stop() removes every listener and subscription. */
  function mount(ctx) {
    if (offs) return;
    offs = [menu(), actions(ctx), status(ctx), whenCard(ctx), scoreCard(ctx), liveCards(ctx)];
  }
  let navOff = null;
  function stop() { [...(offs || []), navOff].forEach(off => typeof off === 'function' && off()); offs = null; navOff = null; }
  function start() {
    hydrateIcons(); staticCounts(); undoCard();
    navOff = activeSection();
    if (globalThis.__nudge) mount(globalThis.__nudge.ctx);
    else document.addEventListener('nudge:ready', e => mount(e.detail.ctx), { once: true });
  }
  return { start, stop, h };
});
requireModule('ui/showcase').start();
