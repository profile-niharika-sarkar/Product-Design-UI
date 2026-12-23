/* ui/app · composition root */

import St from './state.js';
import D from './dom.js';
import F from '../core/format.js';
import W from '../core/when.js';
import Header from './views/header.js';
import Chat from './views/chat.js';
import Workspace from './views/workspace.js';
import Drawer from './views/drawer.js';
import Dlg from './views/dialogs.js';

/** Mounts the CRM into the page. `api` is the local (demo) or remote (signed-in) adapter; `session` is what its init() returned. */
async function start({ api, session, account = null }) {
  const remote = api.kind === 'remote', UI_KEY = remote ? 'nudge.app.ui' : 'nudge.crm.ui';
  const saved = (() => { try { return JSON.parse(localStorage.getItem(UI_KEY) || '{}'); } catch { return {}; } })();
  const config = await api.call('config', {});
  W.setZone(config.timezone);
  const customers = remote ? [{ name: 'Test customer', phone: '+919000000000' }] : [...(session.customers || [])];
  // In the demo you can play every role. Signed in, you are yourself, plus a test customer.
  const personas = remote ? [['me', 'You'], ['customer', 'Test customer']] : [['owner', 'Owner'], ['member', 'Sales member'], ['customer', 'Incoming customer']];
  const known = (p, list) => list.some(([k]) => k === p) ? p : list[0][0];
  (saved.customers || []).forEach(c => { if (c && c.phone && !customers.some(x => x.phone === c.phone)) customers.push(c); });
  const state = St.createState({
    version: 0, minute: Math.floor(api.now() / 6e4), config, team: session.team || [], customers, perms: {}, actorId: null,
    theme: saved.theme || 'auto', osDark: matchMedia('(prefers-color-scheme: dark)').matches, view: saved.view || 'chat', tab: saved.tab || 'pipeline',
    persona: known(saved.persona, personas), workPersona: known(saved.workPersona, personas.slice(0, -1)), customer: saved.customer || (customers[0] || {}).phone || '',
    chipsOpen: saved.chipsOpen ?? true,
    filters: { owner: 'all', tier: 'all', sort: 'priority', ...(saved.filters || {}), q: '' },
    limits: {}, mobileStage: null, fuMine: false, outbox: { kind: 'all', limit: 20 }, activity: { type: 'all', limit: null }, drawer: null,
  });
  const member = role => (role === 'me' ? state.get().team.find(t => t.id === session.actor.id) || session.actor : state.get().team.find(t => t.role === role)) || state.get().team[0] || {};
  state.set({ actorId: member(state.get().workPersona).id });

  const fmt = F.createFormat(() => state.get().config);
  let pendingFocus = null;
  async function run(op, args = {}, opts = {}) {
    try {
      const res = await api.call(op, { actorId: state.get().actorId, ...args });
      if (opts.success) {
        const msg = typeof opts.success === 'function' ? opts.success(res) : opts.success;
        if (msg) D.toast(msg, res && res.undoId ? { action: 'Undo', onAction: () => undo(res.undoId, args.actorId) } : {});
      }
      return res;
    } catch (e) {
      if (opts.onError && opts.onError(e)) return null;   // caller showed it (e.g. on the field)
      D.toast((e && e.message) || 'Something went wrong.', { tone: 'error' });
      if (!e || !e.code) console.error(e);
      return null;
    }
  }
  const undo = (undoId, who) => run('undo', { undoId, actorId: who || state.get().actorId }, { success: r => `Undid ${r.label}` });
  function setPersona(p) {
    state.batch(() => {
      state.set({ persona: p });
      if (p !== 'customer') state.set({ workPersona: p, actorId: member(p).id });
    });
  }
  async function moveLead(id, stageId) {
    const st = state.get().config.stages.find(s => s.id === stageId);
    if (!st) return false;
    const lead = await api.call('leadDetail', { actorId: state.get().actorId, id }).then(d => d.contact).catch(() => null);
    if (!lead || lead.stage === stageId) return false;
    const extra = {};
    if (!state.get().perms['lead.move']) { D.toast('Your role can\'t move leads between stages.', { tone: 'error' }); return false; }
    if (st.type === 'lost') { const reason = await Dlg.lostReason(ctx, lead); if (!reason) return false; extra.lostReason = reason; }
    if (st.type === 'won') { const r = await Dlg.wonValue(ctx, lead); if (!r) return false; extra.value = r.value; }
    const res = await run('moveStage', { id, stage: stageId, ...extra }, { success: r => `${lead.name} → ${st.label}${r.closedReminders ? ` · ${r.closedReminders} follow-up${r.closedReminders > 1 ? 's' : ''} closed` : ''}` });
    return !!res;
  }
  async function rescheduleReminder(rid) {
    const a = state.get().actorId;
    const fu = await api.call('followUps', { actorId: a }).catch(() => null);
    let rem = fu && [...fu.overdue, ...fu.today, ...fu.upcoming].find(r => r.id === rid);
    if (!rem && state.get().drawer) rem = (await api.call('leadDetail', { actorId: a, id: state.get().drawer })).reminders.find(r => r.id === rid);
    if (!rem) return;
    const r = await Dlg.reschedule(ctx, rem);
    if (r) await run('rescheduleReminder', { rid, at: r.at }, { success: x => `Moved to ${W.formatWhen(x.reminder.at, api.now())}` });
  }
  async function dataAction(k) {
    if (k === 'csv') { const r = await run('exportCsv'); if (r) { D.download(r.filename, '\uFEFF' + r.csv, 'text/csv;charset=utf-8'); D.toast(`Exported ${r.csv.split('\r\n').length - 1} leads`); } }
    if (k === 'backup') { const r = await run('backup'); if (r) { D.download(r.filename, JSON.stringify(r.backup, null, 2), 'application/json'); D.toast('Backup downloaded'); } }
    if (k === 'reset' || k === 'empty') {
      const demo = k === 'reset';
      const text = remote
        ? { title: demo ? 'Replace everything with sample data?' : 'Delete all leads?', body: demo ? 'Every lead, chat and follow-up is deleted for the whole team and replaced with a sample week. Pipeline settings go back to defaults. This can’t be undone, so download a backup first.' : 'Every lead, chat and follow-up is deleted for the whole team. Settings and the team stay. This can’t be undone, so download a backup first.', ok: demo ? 'Replace with samples' : 'Delete everything' }
        : { title: demo ? 'Reset demo data?' : 'Start an empty workspace?', body: demo ? 'All current leads, chats and settings are replaced with the sample week, replayed through the bot.' : 'All leads, chats and follow-ups are removed. The team stays.', ok: demo ? 'Reset demo' : 'Clear everything' };
      if (!(await Dlg.confirm({ ...text, danger: true }))) return;
      const r = await run('reset', { demo });
      if (r) { state.set({ drawer: null, limits: {}, outbox: { kind: 'all', limit: 20 } }); D.toast(demo ? (remote ? 'Sample data loaded' : 'Demo data restored') : 'Workspace cleared'); }
    }
  }
  const fileIn = D.$('#fileIn');
  fileIn.addEventListener('change', async () => {
    const file = fileIn.files[0]; fileIn.value = '';
    if (!file) return;
    let backup;
    try { backup = JSON.parse(await file.text()); } catch { D.toast('That file is not valid JSON.', { tone: 'error' }); return; }
    if (!(await Dlg.confirm({ title: 'Restore this backup?', body: `Everything in this workspace will be replaced by “${D.esc(file.name)}”.`, ok: 'Restore', danger: true }))) return;
    const r = await run('restore', { backup }, { success: x => `Restored ${x.contacts} leads` });
    if (r) state.set({ drawer: null, limits: {} });
  });
  const ctx = {
    api, state, fmt, session, account, personas, member, run, undo, setPersona, moveLead, rescheduleReminder, dataAction,
    pickRestore: () => fileIn.click(),
    actorId: () => state.get().actorId,
    actor: () => state.get().team.find(t => t.id === state.get().actorId) || { name: '—', role: 'member' },
    chatActorId: () => state.get().persona === 'customer' ? 'cust:' + state.get().customer : member(state.get().persona).id,
    chatCan: perm => state.get().persona !== 'customer' && !!state.get().perms[perm],
    openLead: (id, focusSel) => { pendingFocus = focusSel || null; state.set({ drawer: id }); },
    consumeFocus: () => { const f = pendingFocus; pendingFocus = null; return f; },
    focusNext: sel => { pendingFocus = sel; },
    refreshClock: () => state.set({ minute: Math.floor(api.now() / 6e4) }),
    /** Subscribe to a slice, load data async, paint only the latest result. */
    bind(selector, load, paint) {
      let seq = 0;
      return state.select(selector, async slice => {
        const my = ++seq; let data = null, err = null;
        try { data = await load(slice); } catch (e) { err = e; if (!e || !e.code) console.error(e); }
        if (my === seq) paint(data, slice, err);
      });
    },
  };

  // backend → state
  api.onChange(v => state.set({ version: v }));
  ctx.bind(s => ({ v: s.version, a: s.actorId }), async ({ a }) => Promise.all([api.call('config', {}), api.call('team', {}), api.call('permissions', { actorId: a })]), r => {
    if (!r) return;
    const [cfg, team, perms] = r, cur = state.get();
    state.batch(() => {
      if (JSON.stringify(cfg) !== JSON.stringify(cur.config)) { W.setZone(cfg.timezone); state.set({ config: cfg }); }
      if (JSON.stringify(team) !== JSON.stringify(cur.team)) state.set({ team });
      if (JSON.stringify(perms) !== JSON.stringify(cur.perms)) state.set({ perms });
    });
  });
  // theme, view switch, persistence
  const mq = matchMedia('(prefers-color-scheme: dark)');
  state.select(s => s.theme, t => { if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; });
  mq.addEventListener && mq.addEventListener('change', e => state.set({ osDark: e.matches }));
  state.select(s => s.view, v => { document.body.dataset.view = v; D.$$('#viewSwitch [data-view]').forEach(b => { b.setAttribute('aria-selected', String(b.dataset.view === v)); }); });
  D.on(D.$('#viewSwitch'), 'click', '[data-view]', (e, b) => state.set({ view: b.dataset.view }));
  let saveT = null;
  const saveUi = () => {
    clearTimeout(saveT);
    const s = state.get();
    try { localStorage.setItem(UI_KEY, JSON.stringify({ theme: s.theme, view: s.view, tab: s.tab, persona: s.persona, workPersona: s.workPersona, customer: s.customer, customers: s.customers, chipsOpen: s.chipsOpen, filters: { owner: s.filters.owner, tier: s.filters.tier, sort: s.filters.sort } })); } catch { /* private mode */ }
  };
  state.subscribe(() => { clearTimeout(saveT); saveT = setTimeout(saveUi, 250); });
  addEventListener('pagehide', saveUi);

  Header.mount(ctx); Chat.mount(ctx); Workspace.mount(ctx); Drawer.mount(ctx);

  // clock: one check per minute of (possibly simulated) time, aligned to the minute boundary,
  // instead of polling every second. Clock skips set `minute` directly and re-arm the timer.
  let clockT = null;
  const arm = () => { clearTimeout(clockT); clockT = setTimeout(checkMinute, 6e4 - (api.now() % 6e4) + 25); };
  function checkMinute() {
    const m = Math.floor(api.now() / 6e4);
    if (m !== state.get().minute) { api.call('tick', {}).catch(() => {}); state.set({ minute: m }); }
    arm();
  }
  state.select(s => s.minute, arm);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkMinute(); });
  arm();
  // global keys
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (e.key === 'Escape' && state.get().drawer && !D.$('#dlg').open && D.$('#menu').hidden) { state.set({ drawer: null }); }
    if (e.key === '/' && !typing && !D.$('#dlg').open) { const q = D.$('#q'); if (q) { e.preventDefault(); if (state.get().view !== 'work') state.set({ view: 'work' }); q.focus(); } }
  });
  return ctx;
}
export default { start };
