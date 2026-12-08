// App shell: picks a backend (local demo or remote server), owns the state, loads data and exposes actions.
// Views only read state and call actions; none of them touches the store, the bot or the network directly.
import { createState } from './lib/state.js';
import { $, esc } from './lib/dom.js';
import { createFormat } from './lib/format.js';
import { createLocalBackend } from './adapters/local.js';
import { createRemoteBackend } from './adapters/remote.js';
import { mountOverlays } from './views/overlays.js';
import { mountHeader } from './views/header.js';
import { mountChat } from './views/chat.js';
import { mountWorkspace } from './views/workspace.js';
import { mountBoard } from './views/board.js';
import { mountFollowUps } from './views/followups.js';
import { mountOutbox } from './views/outbox.js';
import { mountInsights } from './views/insights.js';
import { mountActivity } from './views/activity.js';
import { mountDrawer } from './views/drawer.js';
import { mountLogin } from './views/login.js';

const TAB_LOADERS = {
  board: (s) => ['board', { q: s.board.q, owner: s.board.owner, filter: s.board.filter, sort: s.board.sort, limit: s.board.limit }],
  follow: (s) => ['followUps', { group: s.fu.group, owner: s.fu.owner }],
  outbox: (s) => ['outbox', { kind: s.ob.kind }],
  insights: () => ['insights', {}],
  activity: (s) => ['activity', { by: s.act.by, limit: s.act.limit }],
};

const initialState = () => ({
  session: null, settings: null, view: 'chat', tab: 'board',
  board: { q: '', owner: 'all', filter: 'all', sort: 'priority', limit: 30, stage: null },
  fu: { group: 'overdue', owner: 'all' }, ob: { kind: 'all' }, act: { by: 'all', limit: 50 },
  data: { kpis: null, board: null, follow: null, outbox: null, insights: null, activity: null },
  lead: { id: null, detail: null, pane: null },
  addPane: null, resch: null,
  chat: { persona: null, threads: {}, unread: {}, chips: true, mid: 0 },
  clock: 0, // bumps every tick so the clock and relative times re-render
});

async function pickBackend() {
  if (globalThis.NUDGE_MODE === 'local') return createLocalBackend();
  try { return await createRemoteBackend(); }
  catch { return createLocalBackend(); } // opened without a server (file:// or static hosting): run the demo locally
}

async function boot() {
  const be = await pickBackend();
  const st = createState(initialState());
  const cfg = () => st.get().settings?.config;
  const f = createFormat(cfg, () => st.get().settings?.team || [], be.now);
  const uiKey = be.kind === 'local' ? 'nudge-ui-v3' : 'nudge-ui-remote';
  const uiStore = be.kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage;
  const ctx = { st, be, f, can: (p) => !!st.get().settings?.permissions.includes(p) };

  // ---------- loading ----------
  let seq = 0;
  async function refresh({ lead = true } = {}) {
    const my = ++seq, s = st.get();
    const [op, args] = TAB_LOADERS[s.tab](s);
    const jobs = [be.call('kpis'), be.call('settings'), be.call(op, args), lead && s.lead.id ? be.call('lead', { id: s.lead.id }).catch(() => null) : Promise.resolve(s.lead.detail)];
    try {
      const [kpis, settings, tabData, detail] = await Promise.all(jobs);
      if (my !== seq) return; // a newer refresh is in flight
      st.batch(() => {
        st.set({ settings, data: { ...st.get().data, kpis, [s.tab]: tabData } });
        if (s.lead.id && !detail) st.set({ lead: { id: null, detail: null, pane: null } });
        else if (s.lead.id) st.patch('lead', { detail });
      });
    } catch (e) { ctx.toast(e.message || 'Could not load data.'); }
  }
  ctx.refresh = refresh;

  // ---------- chat threads (UI state, not business data) ----------
  const saveUi = () => { try { const { chat, view, tab } = st.get(); uiStore?.setItem(uiKey, JSON.stringify({ chat, view, tab })); } catch { /* ignore */ } };
  function push(to, msg) {
    const c = st.get().chat, id = c.mid + 1;
    const threads = { ...c.threads, [to]: [...(c.threads[to] || []), { ...msg, id }].slice(-300) };
    const unread = to !== c.persona && msg.who === 'bot' ? { ...c.unread, [to]: (c.unread[to] || 0) + 1 } : c.unread;
    st.patch('chat', { threads, unread, mid: id });
    return id;
  }
  ctx.push = push;
  const KIND = { reply: 'Reply', nudge: 'Reminder', digest: 'Morning digest', alert: 'Team alert' };
  const isPersona = (p) => be.personas().some((x) => x.phone === p);
  be.on('deliver', (d) => {
    if (!isPersona(d.to)) return;
    push(d.to, { who: 'bot', text: d.text, ts: d.ts, kind: d.kind });
    if (d.to !== st.get().chat.persona) ctx.toast(`${f.nameOf(d.to)} got a ${KIND[d.kind].toLowerCase()}`, 'View', () => actions.persona(d.to));
  });
  be.on('unauthenticated', () => location.reload());
  function replaySeed() {
    for (const e of be.takeSeedLog?.() || []) {
      if (e.type === 'message') { if (isPersona(e.from)) push(e.from, { who: 'me', text: e.text, ts: e.ts }); }
      else if (isPersona(e.to)) push(e.to, { who: 'bot', text: e.text, ts: e.ts, kind: e.kind });
    }
    st.patch('chat', { unread: {} });
  }

  // ---------- actions ----------
  const actions = {
    /** Run a business operation, then refresh. Toasts the outcome with Undo when the server says it can be undone. */
    async run(op, args, { toast = true, then } = {}) {
      try {
        const r = await be.call(op, args);
        then?.(r);
        await refresh();
        if (toast && r?.label) ctx.toast(r.label, r.undoLabel ? 'Undo' : null, r.undoLabel ? () => actions.undo() : null);
        saveUi();
        return r;
      } catch (e) {
        ctx.toast(e.message || 'Something went wrong.');
        await refresh();
        return null;
      }
    },
    async undo() {
      const r = await actions.run('undo', {}, { toast: false });
      if (!r) return;
      const label = r.label.replace(/^Undone: /, '');
      const c = st.get().chat;
      for (const [to, th] of Object.entries(c.threads)) {
        const m = [...th].reverse().find((x) => x.undoLabel === label && !x.undone);
        if (m) {
          st.patch('chat', { threads: { ...c.threads, [to]: th.map((x) => (x === m ? { ...x, undone: true } : x)) } });
          push(to, { who: 'sys', text: r.label, ts: be.now() });
          break;
        }
      }
      ctx.toast(r.label);
      saveUi();
    },
    openLead: async (id, pane = null) => {
      if (!st.get().lead.id) ctx.lastFocus = document.activeElement;
      st.set({ lead: { id, detail: st.get().lead.id === id ? st.get().lead.detail : null, pane }, addPane: null });
      try { st.patch('lead', { detail: await be.call('lead', { id }) }); }
      catch (e) { ctx.toast(e.message); st.set({ lead: { id: null, detail: null, pane: null } }); }
    },
    closeLead: () => { st.set({ lead: { id: null, detail: null, pane: null } }); ctx.lastFocus?.focus?.(); },
    leadPane: (pane) => st.patch('lead', { pane }),
    setTab: async (tab, patch = {}) => { st.batch(() => { st.set({ tab, view: 'work' }); for (const [k, v] of Object.entries(patch)) st.patch(k, v); }); saveUi(); await refresh({ lead: false }); },
    setFilter: async (key, patch) => { st.patch(key, patch); await refresh({ lead: false }); },
    setView: (view) => { st.set({ view }); saveUi(); },
    async persona(phone) {
      const p = be.personas().find((x) => x.phone === phone);
      if (!p) return;
      if (p.staff && be.kind === 'local') await be.login(phone);
      st.batch(() => { st.patch('chat', { persona: phone, unread: { ...st.get().chat.unread, [phone]: 0 } }); st.set({ view: 'chat' }); });
      if (p.staff) await refresh();
      saveUi();
      $('#say')?.focus({ preventScroll: true });
    },
    async send(text) {
      const from = st.get().chat.persona;
      push(from, { who: 'me', text, ts: be.now() });
      try {
        const r = await be.simulate(from, text);
        const isStaff = be.personas().find((p) => p.phone === from)?.staff;
        r.replies.forEach((t, i) => push(from, {
          who: 'bot', text: t, ts: be.now(), kind: 'reply',
          ...(i === 0 && isStaff ? { effects: r.effects, undoLabel: r.effects.length ? r.undoLabel : null, hint: !r.effects.length && /^(Which one|I don't know|Who |When\?|What should|Try:|Hmm|No match|Who should|No open follow-ups|⚠️)/.test(t) } : {}),
        }));
        for (const n of r.notify) if (isPersona(n.to) && n.to !== from) push(n.to, { who: 'bot', text: n.text, ts: be.now(), kind: 'alert' });
      } catch (e) { push(from, { who: 'sys', text: e.message, ts: be.now() }); }
      saveUi();
      await refresh();
    },
    toggleChips: () => { st.patch('chat', { chips: !st.get().chat.chips }); saveUi(); },
    async tick() { const n = await be.tick(); st.set({ clock: st.get().clock + 1 }); if (n) await refresh(); },
    async advance(ms) { await be.clock.advance(ms); st.set({ clock: st.get().clock + 1 }); await refresh(); saveUi(); },
    async nextReminder() {
      const r = await be.clock.nextReminder();
      st.set({ clock: st.get().clock + 1 });
      await refresh(); saveUi();
      if (!r) return ctx.toast('No upcoming reminders. Set one in the chat first.');
      ctx.toast(`Jumped to ${f.full(be.now())}: reminder for ${r.cname} sent to ${f.nameOf(r.owner)}.`, 'View', () => actions.persona(r.owner));
    },
    async reset() {
      await be.reset();
      st.set({ chat: { ...initialState().chat, persona: be.personas()[0].phone }, lead: initialState().lead });
      replaySeed();
      await refresh(); saveUi();
      ctx.toast('Demo reset to the sample data.');
    },
    async logout() { await be.logout(); try { uiStore?.removeItem(uiKey); } catch { /* ignore */ } location.reload(); },
  };
  ctx.actions = actions;

  // ---------- start ----------
  mountOverlays(ctx);
  const session = await be.session();
  if (be.kind === 'remote' && !session.actor) {
    mountLogin(ctx, session, async () => { location.reload(); });
    return;
  }
  st.set({ session });
  let saved = null;
  try { saved = JSON.parse(uiStore?.getItem(uiKey) || 'null'); } catch { /* ignore */ }
  const personas = be.personas();
  if (saved?.chat && !be.seededFresh) {
    const persona = personas.some((p) => p.phone === saved.chat.persona) ? saved.chat.persona : personas[0]?.phone;
    st.set({ chat: { ...initialState().chat, ...saved.chat, persona }, view: saved.view || 'chat', tab: TAB_LOADERS[saved.tab] ? saved.tab : 'board' });
  } else {
    st.patch('chat', { persona: personas[0]?.phone });
    replaySeed();
  }
  const persona = personas.find((p) => p.phone === st.get().chat.persona);
  if (be.kind === 'local' && persona?.staff) await be.login(persona.phone);
  await refresh();

  $('#shell').classList.remove('hide');
  const chatOn = !!session.simulate;
  $('#app').classList.toggle('nochat', !chatOn);
  document.body.classList.toggle('nochat', !chatOn);
  if (!chatOn) st.set({ view: 'work' });

  mountHeader(ctx);
  if (chatOn) mountChat(ctx);
  mountWorkspace(ctx);
  mountBoard(ctx); mountFollowUps(ctx); mountOutbox(ctx); mountInsights(ctx); mountActivity(ctx);
  mountDrawer(ctx);
  saveUi();

  // The local demo's clock keeps running, so reminders fire on their own. The hosted app polls for changes.
  setInterval(() => (be.kind === 'local' ? actions.tick() : refresh().then(() => st.set({ clock: st.get().clock + 1 }))), be.kind === 'local' ? 10e3 : 20e3);
  globalThis.__nudge = ctx; // handy for debugging and for end-to-end tests
}

boot().catch((e) => {
  console.error(e);
  document.body.innerHTML = `<div class="login"><h1>Nudge could not start</h1><p class="err">${esc(e.message)}</p></div>`;
});
