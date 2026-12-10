
/* ══════════════════════════════════════════════════════════════════════════════
   SHOWCASE · the gallery narrative around the live CRM, animated.
   Reads the CRM only through its public context (delivered by the `nudge:ready`
   event) and pure core modules. No intervals: content repaints from state
   subscriptions, reveals come from IntersectionObserver, and the only
   scroll/pointer work runs once per animation frame while something changes.
   ══════════════════════════════════════════════════════════════════════════════ */
define('ui/showcase', ['core/when', 'core/scoring', 'core/permissions', 'core/bot', 'ui/dom', 'ui/views/dialogs'], (W, S, P, B, D, Dlg) => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pad2 = n => String(n).padStart(2, '0');
  const moving = () => root.classList.contains('sx-anim');

  /* ── text splitting (kept readable: real text nodes and spaces, wrappers only) ── */
  function splitWords(el, { scrub = false } = {}) {
    let j = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.append(part);
            const w = document.createElement('span'); w.className = 'sx-w'; w.style.setProperty('--j', j++); w.textContent = part; frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.matches('code,a,button')) {
          n.classList.add('sx-w'); n.style.setProperty('--j', j++);   // keep commands and links whole
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    if (scrub) el.classList.add('sx-scrub');
    return [...el.querySelectorAll('.sx-w')];
  }
  /** Wrap each block child (or the given spans) in a mask so it can rise out of it. */
  function maskLines(lines) {
    lines.forEach((ln, j) => {
      const inner = document.createElement('span');
      while (ln.firstChild) inner.append(ln.firstChild);
      ln.append(inner); ln.classList.add('sx-ln'); ln.style.setProperty('--j', j);
    });
  }
  function splitChars(el) {
    let j = 0;
    [...el.childNodes].forEach(n => {
      const make = (t, cls) => { const s = document.createElement('span'); s.className = 'sx-ch' + (cls ? ' ' + cls : ''); s.style.setProperty('--j', j++); s.textContent = t; return s; };
      if (n.nodeType === 3) n.replaceWith(...[...n.textContent].map(c => make(c)));
      else if (n.nodeType === 1) { n.classList.add('sx-ch'); n.style.setProperty('--j', j++); }
    });
  }

  /* ── number tween (rAF only while it runs) ── */
  const tweens = new WeakMap();
  function tweenNumber(el, to, { fmt = n => String(Math.round(n)), dur = 900 } = {}) {
    const from = tweens.has(el) ? tweens.get(el).value : (parseFloat(el.textContent) || 0);
    if (!moving() || from === to) { el.textContent = fmt(to); tweens.set(el, { value: to }); return; }
    const t0 = performance.now(), st = { value: from };
    tweens.set(el, st);
    const step = now => {
      if (tweens.get(el) !== st) return;   // superseded by a newer tween
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      st.value = from + (to - from) * e; el.textContent = fmt(st.value);
      if (k < 1) requestAnimationFrame(step); else st.value = to;
    };
    requestAnimationFrame(step);
  }
  const flash = el => { if (!moving() || !el.animate) return; el.classList.remove('sx-flash'); void el.offsetWidth; el.classList.add('sx-flash'); };

  /* ── motion setup: tag what reveals, then let one observer flip `.in` ── */
  function motion() {
    if (reduced.matches) return;
    root.classList.add('sx-anim');
    const tag = (els, kind = '', stagger = true) => els.forEach((el, i) => { if (!el) return; el.dataset.rv = kind; if (stagger) el.style.setProperty('--i', i); });
    // statements
    const manif = $('.sx-manif .sx-manifesto'); splitWords(manif, { scrub: true });
    tag([$('.sx-manif .sum'), $('.sx-manif .para')]);
    const decl = $('.sx-panel .sx-statement'); splitWords(decl); tag([decl], 'words');
    tag([$('.sx-panel .hd'), $('.sx-panel .ft')], 'fade');
    const inv = $('.sx-inv'); maskLines([...inv.children]); tag([inv], 'lines');
    const big = $('.sx-big'); splitChars(big); tag([big], '');
    // workspace
    tag([$('.sx-rail .idx'), $('.sx-outline'), ...$$('.sx-rail li')], 'left');
    tag([$('#mat')], 'mat', false); tag([$('.sx-cap')], 'fade', false);
    // capabilities
    tag([...$$('.sx-cons>header>*')]);
    tag($$('.sx-fc'));
    // ledger
    tag([...$$('.sx-ledger>header>*')]);
    $$('.sx-rows li').forEach((li, i) => { li.dataset.rv = ''; li.style.setProperty('--i', i % 3); });
    tag([...$$('.sx-navs>div'), $('.sx-foot .meta')]);

    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target; el.classList.add('in'); io.unobserve(el);
      if (el.id === 'mat') el.addEventListener('transitionend', () => el.classList.add('done'), { once: true });   // drop the clip so sticky/overflow behave
      if (el.dataset.rv === 'lines') {   // unmask once the last line has risen, so the inline pill is never clipped
        const last = el.querySelector('.sx-ln:last-child>span');
        const end = e => { if (e.target === last && e.propertyName === 'transform') { el.classList.add('done'); el.removeEventListener('transitionend', end); } };
        el.addEventListener('transitionend', end);
      }
      if (el.classList.contains('c6')) countWin();
      if (el.classList.contains('sx-rows') || el.closest('.sx-rows')) el.querySelectorAll('sup[data-count]').forEach(countUp);
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    $$('[data-rv]').forEach(el => io.observe(el));

    // hero load sequence: next frame so the initial state paints first
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('sx-loaded')));

    // ticker content: the bot's own command list, twice so the loop is seamless
    const track = $('#sxTicker');
    const items = Object.values(B.COMMANDS).map(u => { const [c, ...rest] = u.split(' '); const s = document.createElement('span'); const b = document.createElement('b'); b.textContent = c; s.append(b, rest.length ? ' ' + rest.join(' ') : ''); return s; });
    track.append(...items, ...items.map(n => n.cloneNode(true)));

    // magnetic pills
    $$('.sx-pill').forEach(p => {
      p.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = p.getBoundingClientRect(); p.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5) * 10 + 'px'); p.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5) * 8 + 'px'); });
      p.addEventListener('pointerleave', () => { p.style.removeProperty('--mx'); p.style.removeProperty('--my'); });
    });

    // the orb leans toward the pointer (one write per frame)
    const orbit = $('#orbit'); let px = 0, py = 0, prq = 0;
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5;
      if (!prq) prq = requestAnimationFrame(() => { prq = 0; orbit.style.setProperty('--px', px.toFixed(3)); orbit.style.setProperty('--py', py.toFixed(3)); });
    }, { passive: true });

    // turning reduced motion on mid-visit stops everything and shows all content
    reduced.addEventListener('change', () => { if (reduced.matches) { root.classList.remove('sx-anim'); $$('[data-rv]').forEach(el => el.classList.add('in')); } });
  }
  const countUp = el => { const n = parseInt(el.dataset.target || el.textContent, 10); if (Number.isFinite(n)) tweenNumber(el, n, { fmt: pad2, dur: 1200 }); };

  /* ── scroll: ring spin, progress hairline, manifesto word scrub (one rAF per scroll burst) ── */
  function scroll() {
    const orbit = $('#orbit'), prog = $('#sxProg'), manif = $('.sx-manif .sx-manifesto');
    let words = null, raf = 0;
    const paint = () => {
      raf = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      prog.style.setProperty('--p', (scrollY / max).toFixed(4));
      if (!moving()) return;
      orbit.style.setProperty('--spin', (scrollY * 0.018).toFixed(2));
      words = words || [...manif.querySelectorAll('.sx-w')];
      const r = manif.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        // words light up as the statement travels from 85% to 35% of the viewport height
        const k = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (innerHeight * .5 + r.height * .5)));
        const on = Math.round(k * words.length);
        words.forEach((w, i) => w.classList.toggle('on', i < on));
      }
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    paint();
  }

  /* orbit: the section nearest the viewport centre sets the orb's resting state */
  function orbitSections() {
    root.dataset.orbit = 'hero';
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const k = e.target.dataset.orbit; root.dataset.orbit = k;
      $$('.sx-jump a').forEach(a => a.setAttribute('aria-current', String(a.dataset.sec === k)));
    }), { rootMargin: '-48% 0px -48% 0px' });
    $$('[data-orbit]').forEach(s => io.observe(s));
  }

  /* bottom-right sheet */
  function sheet() {
    const b = $('#sxMenuB'), sh = $('#sxSheet');
    sh.querySelectorAll('[data-ico]').forEach(s => { s.innerHTML = D.icon(s.dataset.ico); });
    const set = open => { sh.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (open) sh.querySelector('a').focus(); };
    b.addEventListener('click', () => set(sh.hidden));
    sh.addEventListener('click', e => { if (e.target.closest('a,button')) set(false); });
    sh.addEventListener('keydown', e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const items = [...sh.querySelectorAll('a,button')], i = items.indexOf(document.activeElement);
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sh.hidden) { set(false); b.focus(); } });
    document.addEventListener('pointerdown', e => { if (!sh.hidden && !sh.contains(e.target) && !b.contains(e.target)) set(false); });
  }

  /* footer + sheet actions that drive the real workspace */
  function actions(ctx) {
    const toWork = () => $('#workspace').scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth' });
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-act]');
      if (a) {
        const k = a.dataset.act;
        if (k === 'theme') { const t = ctx.state.get().theme, dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); ctx.state.set({ theme: dark ? 'light' : 'dark' }); }
        if (k === 'tests') Dlg.data(ctx);
        if (k === 'settings') Dlg.settings(ctx);
        if (k === 'reset') ctx.dataAction('reset');
      }
      const s = e.target.closest('[data-say]');
      if (s) {
        if (ctx.state.get().persona === 'customer') ctx.setPersona('owner');
        ctx.state.set({ view: 'chat' });
        toWork();
        requestAnimationFrame(() => { const ta = $('#compose textarea'); if (!ta) return; ta.value = s.dataset.say; ta.dispatchEvent(new Event('input')); $('#compose').requestSubmit(); });
      }
      // On narrow screens the mat shows one pane at a time: launching always opens the workspace pane.
      if (e.target.closest('[data-launch]') && innerWidth < 980) ctx.state.set({ view: 'work' });
    });
  }

  /* bottom-left status mirrors the CRM's (possibly fast-forwarded) clock; repaints on each minute */
  function status(ctx) {
    const el = $('#sxStatus'), dot = $('#sxDot');
    ctx.state.select(s => s.minute, () => {
      const now = ctx.api.now(), d = new Date(now), sim = Math.abs(ctx.api.clockOffset()) > 30e3;
      const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      el.innerHTML = `${sim ? 'Simulated clock' : 'Live demo'} · <b><time datetime="${d.toISOString()}">${D.esc(day)} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}</time></b>`;
      dot.classList.toggle('sim', sim);
    });
  }

  /* C/01 natural-language parsing, using the bot's own parser */
  function whenCard(ctx) {
    const inp = $('#sxWhen'), at = $('#sxWhenAt');
    let last = '';
    const paint = () => {
      const now = ctx.api.now(), cfg = ctx.state.get().config;
      const r = W.parseWhen(inp.value, now, { defaultHour: cfg.reminders.defaultHour });
      const txt = r && r.at ? W.formatWhen(r.at, now) : 'Add a day or time, e.g. “fri 4pm”';
      at.textContent = txt;
      $('#sxWhenWhat').textContent = (r && r.rest) || 'Follow up';
      $('#sxWhenRel').textContent = r && r.at ? W.relative(r.at, now) : '—';
      at.style.color = r && r.at ? '' : 'var(--faint)';
      if (last && txt !== last && r && r.at) flash(at);
      last = txt;
    };
    inp.addEventListener('input', paint);
    D.on($('.c1 .sx-chips'), 'click', '[data-when]', (e, b) => { inp.value = b.dataset.when; paint(); });
    ctx.state.select(s => s.minute, paint);
  }

  /* C/02 scoring, with the live config's weights and stages */
  function scoreCard(ctx) {
    const v = $('#sxVal'), st = $('#sxStg'), q = $('#sxQuiet'), tier = $('#sxTier');
    const paint = () => {
      const cfg = ctx.state.get().config, now = ctx.api.now(), open = cfg.stages.filter(s => s.type === 'open');
      st.max = String(Math.max(0, open.length - 1));
      const stage = open[Math.min(+st.value, open.length - 1)] || open[0];
      const c = { stage: stage.id, value: +v.value, lastTouchAt: now - (+q.value) * W.DAY, createdAt: now - 20 * W.DAY };
      const r = S.scoreLead(c, { now, config: cfg, openReminders: [] });
      tweenNumber($('#sxScore'), r.score, { dur: 600 });
      $('#sxMeter').style.width = r.score + '%';
      if (tier.textContent !== r.tier) { tier.textContent = r.tier; tier.className = 'tag ' + (r.tier === 'hot' ? 'acc' : r.tier === 'warm' ? 'amber' : ''); flash(tier); }
      $('#sxValO').textContent = ctx.fmt.money(+v.value);
      $('#sxStgO').textContent = stage.label;
      $('#sxQuietO').textContent = q.value === '0' ? 'today' : `${q.value} day${q.value === '1' ? '' : 's'}`;
      $('#sxWhy').textContent = r.reasons.length ? r.reasons.join(' · ') : 'No strong signals yet';
    };
    [v, st, q].forEach(x => x.addEventListener('input', paint));
    ctx.state.select(s => ({ c: s.config, m: s.minute }), paint);
  }

  /* C/03, C/04, C/06 read the real workspace; repaint whenever it changes */
  let winRate = null, winShown = false;
  function countWin() {
    winShown = true;
    const el = $('#sxWin');
    if (winRate == null) el.textContent = '—'; else tweenNumber(el, winRate, { fmt: n => Math.round(n) + '%', dur: 1400 });
  }
  function liveCards(ctx) {
    const owner = () => (ctx.state.get().team.find(t => t.role === 'owner') || {}).id;
    ctx.bind(s => ({ v: s.version, m: s.minute, c: s.config }), async () => {
      const a = owner();
      const [fu, ins] = await Promise.all([ctx.api.call('followUps', { actorId: a, mine: true }), ctx.api.call('insights', { actorId: a })]);
      return { fu, ins };
    }, (d, { c: cfg }) => {
      if (!d) return;
      const me = ctx.state.get().team.find(t => t.id === owner()) || { name: 'there' };
      const { fu, ins } = d;
      // digest
      $('#sxDigestAt').textContent = `C/03 · ${pad2(cfg.digestHour)}:00`;
      const items = [...fu.overdue.map(r => `${D.esc(r.contactName)} — ${D.esc(r.text)} <em style="color:var(--red);font-style:normal">(overdue)</em>`), ...fu.today.map(r => `${D.esc(r.contactName)} — ${D.esc(r.text)} (${W.fmtTime(r.at)})`)].slice(0, 4);
      $('#sxDigest').innerHTML = `Good morning, ${D.esc(me.name.split(' ')[0])}! ${fu.overdue.length} overdue, ${fu.today.length} due today${fu.cold.length ? `, ${fu.cold.length} going cold` : ''}.`
        + (items.length ? `<ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>` : '')
        + `<small>${pad2(cfg.digestHour)}:00</small>`;
      // auto-reply, from the configured template
      const tpl = (cfg.autoReply || '').trim();
      $('#sxAuto').innerHTML = tpl ? `${D.esc(tpl.replace(/\{name\}/g, 'Meera').replace(/\{workspace\}/g, cfg.workspaceName).replace(/([^.])\.\.(?!\.)/g, '$1.'))}<small>10:02 · auto</small>`
        : '<span style="color:var(--faint)">Auto-reply is off in Settings.</span>';
      // win rate + funnel (the number counts up the first time the card is seen, then follows changes)
      winRate = ins.winRate == null ? null : Math.round(ins.winRate * 100);
      if (winShown || !moving()) countWin();
      $('#sxWinSub').textContent = ins.winRate == null ? 'No deals closed in the last 30 days yet.' : `${ins.won30.count} won · ${ins.lost30.count} lost · ${ctx.fmt.moneyShort(ins.won30.value)} closed in 30 days`;
      const max = Math.max(1, ...ins.funnel.map(f => f.count));
      const bars = $('#sxBars'), lbl = $('#sxBarL');
      bars.style.setProperty('--n', ins.funnel.length); lbl.style.setProperty('--n', ins.funnel.length);
      if (bars.children.length !== ins.funnel.length) bars.innerHTML = ins.funnel.map(() => '<i></i>').join('');   // keep nodes so heights animate
      ins.funnel.forEach((f, i) => { const b = bars.children[i]; b.className = f.type === 'won' ? 'won' : f.type === 'lost' ? 'lost' : ''; b.style.height = Math.round(100 * f.count / max) + '%'; b.title = `${f.label}: ${f.count}`; });
      lbl.innerHTML = ins.funnel.map(f => `<span>${D.esc(f.label)}</span>`).join('');
      // ledger counts that depend on config
      count('stages', cfg.stages.length); count('hour', cfg.reminders.defaultHour); count('snooze', cfg.reminders.snoozeMinutes); count('undo', cfg.undoDepth); count('cold', cfg.coldDays);
    });
  }

  /* C/05 a tiny, self-contained undo toy */
  function undoCard() {
    const b = $('#sxUndoB'), st = $('#sxUndoSt'), glyph = $('.sx-undo .glyph'); let undone = false;
    b.addEventListener('click', () => {
      undone = !undone;
      st.innerHTML = undone ? '<s>Arjun → Won</s><br>Back in Negotiating' : 'Arjun → Won';
      b.querySelectorAll('.sx-roll>span').forEach(s => { s.textContent = undone ? 'Redo' : 'Undo'; });
      if (moving()) { glyph.classList.remove('sx-spin'); void glyph.offsetWidth; glyph.classList.add('sx-spin'); }
    });
  }

  /* ledger superscripts: set the real number; if the row is still waiting to be revealed it counts up then */
  const count = (k, n) => $$(`[data-count="${k}"]`).forEach(el => {
    el.dataset.target = n;
    const li = el.closest('li');
    if (moving() && li && !li.classList.contains('in')) { el.textContent = '00'; return; }
    if (el.textContent !== pad2(n)) tweenNumber(el, n, { fmt: pad2, dur: 700 });
  });
  function staticCounts() {
    count('commands', Object.keys(B.COMMANDS).length);
    count('roles', P.ROLES.length);
    count('perms', Object.keys(P.CATALOG).length);
    try { count('tests', requireModule('tests/suite').tests.length); } catch { /* suite optional */ }
  }

  let mounted = false;
  function mount(ctx) {
    if (mounted) return; mounted = true;
    sheet(); actions(ctx); status(ctx); whenCard(ctx); scoreCard(ctx); liveCards(ctx);
  }
  function start() {
    motion(); orbitSections(); scroll(); staticCounts(); undoCard();
    if (globalThis.__nudge) mount(globalThis.__nudge.ctx);
    else document.addEventListener('nudge:ready', e => mount(e.detail.ctx), { once: true });
  }
  return { start };
});
requireModule('ui/showcase').start();
