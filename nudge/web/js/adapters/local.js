// Local backend: the real domain stack (memstore → services → bot → scheduler) running in the browser, persisted to
// localStorage. Used by the standalone demo. It exposes the same interface as the remote adapter, so the views
// cannot tell the difference.
import { openMemStore } from '../../../src/data/memstore.js';
import { DEFAULT_CONFIG, mergeConfig } from '../../../src/core/config.js';
import { createServices } from '../../../src/core/services.js';
import { createBot } from '../../../src/core/bot.js';
import { createScheduler } from '../../../src/core/scheduler.js';
import { OPS } from '../../../src/core/operations.js';
import { seedDemo, DEMO_TEAM, DEMO_CUSTOMERS, DEMO_CONFIG } from '../../../seed/demo.js';

const KEY = 'nudge-demo-v3';
const CUSTOMER = '919812300456';

export async function createLocalBackend({ storage = globalThis.localStorage } = {}) {
  let skew = 0, fixed = null, actorPhone = DEMO_TEAM[0].phone;
  const clock = { now: () => fixed ?? Date.now() + skew, set: (t) => { fixed = t; }, reset: () => { fixed = null; } };
  const now = clock.now;
  const off = -new Date().getTimezoneOffset(); // the demo runs in the viewer's own time zone
  const listeners = { deliver: new Set(), message: new Set(), unauthenticated: new Set() };
  const emit = (type, x) => listeners[type].forEach((fn) => fn(x));
  let store, services, bot, scheduler, seedLog = null; // while seeding, events are collected instead of emitted

  const send = async (to, text, kind) => {
    store.logOut(to, text, now(), 'demo', kind);
    const x = { to, text, kind, ts: now() };
    if (seedLog) seedLog.push({ type: 'deliver', ...x }); else emit('deliver', x);
  };
  function build(saved) {
    store = openMemStore(saved);
    const stored = store.getMeta('config');
    const base = [DEFAULT_CONFIG, DEMO_CONFIG, { business: { tzOffsetMin: off } }];
    let config;
    try { config = mergeConfig(...base, stored ? JSON.parse(stored) : {}); } catch { config = mergeConfig(...base); }
    services = createServices({ store, config, now });
    bot = createBot({ store, services, now });
    scheduler = createScheduler({ store, bot, services, now, send });
  }
  // Writes are coalesced to one save per task, but never delayed by a timer: a reload right after a change keeps it.
  let saveQueued = false;
  const persist = () => {
    if (saveQueued) return;
    saveQueued = true;
    queueMicrotask(() => {
      saveQueued = false;
      try { storage?.setItem(KEY, JSON.stringify({ v: 3, skew, store: store.toJSON() })); } catch { /* storage full or blocked */ }
    });
  };

  async function seed() {
    build();
    seedLog = [];
    await seedDemo({
      store, bot, scheduler, clock, offsetMin: off, send,
      hooks: { message: (from, text) => seedLog.push({ type: 'message', from, text, ts: now() }) },
    }).finally(() => { pending = seedLog; seedLog = null; });
    persist();
  }
  let pending = [];

  let saved = null;
  try { saved = JSON.parse(storage?.getItem(KEY) || 'null'); } catch { /* corrupt → reseed */ }
  if (saved?.v === 3 && saved.store?.format === 'nudge-mem') { skew = saved.skew || 0; build(saved.store); }
  else await seed();
  const seededFresh = !(saved?.v === 3);

  const actor = () => services.actor(actorPhone);
  const wrap = (fn) => { try { return Promise.resolve(fn()); } catch (e) { return Promise.reject(e); } };

  return {
    kind: 'local',
    seededFresh,
    /** Chat history produced by seeding (so the demo's phone shows the conversation that built the data). */
    takeSeedLog: () => { const l = pending; pending = []; return l; },
    now,
    on: (type, fn) => { listeners[type].add(fn); return () => listeners[type].delete(fn); },
    personas: () => [
      ...store.team().map((t) => ({ phone: t.phone, label: t.name, sub: t.role === 'owner' ? 'Owner' : 'Sales', staff: true })),
      { phone: CUSTOMER, label: DEMO_CUSTOMERS[CUSTOMER].split(' ')[0], sub: 'A new customer', staff: false },
    ],
    customerName: (p) => DEMO_CUSTOMERS[p],
    session: async () => ({ actor: actor(), mode: 'demo', simulate: true, business: services.config().business.name, local: true }),
    // No passwords in the demo: "signing in" just switches which teammate you act as.
    login: async (phone) => { if (!services.actor(phone)) throw new Error('Not on the team.'); actorPhone = phone; return actor(); },
    logout: async () => {},
    call: (op, args = {}) => wrap(() => {
      const r = OPS[op](services, actor(), args);
      if (!/^(kpis|board|lead|followUps|outbox|insights|activity|settings|exportCsv|backup)$/.test(op)) persist();
      return op === 'exportCsv' || op === 'backup' || /^(kpis|board|lead|followUps|outbox|insights|activity|settings)$/.test(op)
        ? r : { ...r, undoLabel: services.undoLabel(actor()) };
    }),
    simulate: (from, text) => wrap(() => {
      const r = bot.handle(from, text, DEMO_CUSTOMERS[from]);
      r.replies.forEach((t) => store.logOut(from, t, now(), 'demo', 'reply'));
      r.notify.forEach((n) => store.logOut(n.to, n.text, now(), 'demo', 'alert'));
      persist();
      const me = services.actor(from);
      return { ...r, undoLabel: me ? services.undoLabel(me) : null };
    }),
    tick: async () => { const n = await scheduler.tick(); if (n) persist(); return n; },
    clock: {
      skew: () => skew,
      advance: async (ms) => { skew += ms; const n = await scheduler.tick(); persist(); return n; },
      nextReminder: async () => {
        const up = store.allOpenReminders().filter((r) => !r.notified && r.due > now())[0];
        if (!up) return null;
        skew += up.due - now() + 1000;
        await scheduler.tick(); persist();
        return up;
      },
    },
    reset: async () => { try { storage?.removeItem(KEY); } catch { /* ignore */ } skew = 0; actorPhone = DEMO_TEAM[0].phone; await seed(); },
  };
}
