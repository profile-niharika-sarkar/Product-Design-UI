/* ui/adapters/local · the whole backend in the browser, saved to localStorage. Powers the demo on the landing page. */

import Mem from '../../data/memstore.js';
import C from '../../core/config.js';
import Eng from '../../core/engine.js';
import Ops from '../../core/operations.js';
import E from '../../core/errors.js';
import Seed from '../../seed/demo.js';

function createLocalAdapter({ storage = globalThis.localStorage, key = 'nudge.crm.v1' } = {}) {
  const store = Mem.createMemStore();
  const engine = Eng.createEngine({ store });
  const { clock, services, scheduler, bot, perms, deliver } = engine;
  const listeners = new Set();
  let saveQueued = false, lastSaveError = null;

  function persist() {
    if (saveQueued) return;
    saveQueued = true;
    queueMicrotask(() => {            // coalesce every write in this task into one save
      saveQueued = false;
      try { storage && storage.setItem(key, JSON.stringify({ schema: 1, savedAt: Date.now(), clockOffset: clock.offset, snapshot: store.snapshot() })); lastSaveError = null; }
      catch (e) { lastSaveError = e.message; }
    });
  }
  store.onChange(v => { persist(); listeners.forEach(fn => fn(v)); });

  function freshWorkspace(withDemo) {
    clock.live();
    store.load({});
    const merged = C.validateConfig(withDemo ? Seed.DEMO.config : {});
    store.transaction(() => {
      store.setMeta('config', merged.value);
      store.setMeta('team', Seed.DEMO.team.map(t => ({ ...t })));
      store.setMeta('customers', Seed.DEMO.customers.map(t => ({ ...t })));
    });
    if (withDemo) return engine.seed();
    scheduler.tick();
    return null;
  }
  async function init() {
    let saved = null;
    try { saved = storage && JSON.parse(storage.getItem(key) || 'null'); } catch { saved = null; }
    if (saved && saved.schema === 1 && saved.snapshot && saved.snapshot.meta && saved.snapshot.meta.team) {
      store.load(saved.snapshot); clock.offset = saved.clockOffset || 0;
    } else freshWorkspace(true);
    scheduler.tick();
    return session();
  }
  const session = () => ({ kind: 'local', actor: services.team().find(t => t.role === 'owner'), team: services.team(), customers: store.meta('customers') || [] });
  function clockOp({ actorId, action, ms }) {
    perms.assertCan(services.actor(actorId), 'clock.control');
    if (action === 'advance') clock.advance(Math.max(0, +ms || 0));
    else if (action === 'next') { const t = scheduler.nextReminderAt(); if (!t) throw E.validation('No upcoming follow-ups to jump to.'); clock.setTime(t); }
    else if (action === 'live') clock.live();
    const r = scheduler.tick();
    persist();
    return { now: clock.now(), offset: clock.offset, sent: r.sent };
  }

  const H = {
    ...engine.ops,
    session,
    stats: () => ({ ...store.stats(), adapter: 'local', storageKey: key, bytes: (storage && (storage.getItem(key) || '').length) || 0, lastSaveError, clockOffset: clock.offset }),
    restore: a => { const r = services.restore(a.actorId, a); clock.live(); scheduler.tick(); return r; },
    reset: ({ actorId, demo = true }) => { perms.assertCan(services.actor(actorId), 'data.reset'); return { report: freshWorkspace(demo) }; },
    inbound: ({ phone, name, text }) => {
      if (!phone) throw E.validation('A WhatsApp number is required.', { field: 'phone' });
      deliver('cust:' + phone, text, { name }); scheduler.tick(); return { ok: true };
    },
    /** Demo only: the public enquiry form writes to this browser's sample board. */
    enquiry: data => { engine.enquire(data); return { ok: true }; },
    clock: clockOp, tick: () => scheduler.tick(),
  };
  for (const op of Object.keys(Ops.ROUTES)) if (!H[op]) throw new Error(`Local adapter is missing "${op}"`);

  return {
    kind: 'local', init,
    call(op, args = {}) {
      return new Promise((resolve, reject) => {
        try {
          if (!H[op]) throw new Error(`Unknown operation "${op}"`);
          resolve(H[op](args));
        } catch (e) { reject(e); }
      });
    },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    now: () => clock.now(),
    clockOffset: () => clock.offset,
    // exposed for diagnostics and tests only
    _internals: { store, clock, services, scheduler, bot },
  };
}

export default { createLocalAdapter };
