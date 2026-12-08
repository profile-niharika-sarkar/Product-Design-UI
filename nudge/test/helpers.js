// Builds the full domain stack (store → services → bot → scheduler) on either store, with a controllable clock.
import { openMemStore } from '../src/data/memstore.js';
import { openSqliteStore } from '../src/data/sqlite.js';
import { DEFAULT_CONFIG, mergeConfig } from '../src/core/config.js';
import { createServices } from '../src/core/services.js';
import { createBot } from '../src/core/bot.js';
import { createScheduler } from '../src/core/scheduler.js';

export const OFF = 330; // IST
// Mon 2026-12-07 16:41 IST
export const NOW = Date.UTC(2026, 11, 7, 16, 41) - OFF * 60000;
export const A = '919800000001', R = '919800000002';
export const STORES = [['sqlite', () => openSqliteStore(':memory:')], ['memory', () => openMemStore()]];

export function setup(open, overrides = {}) {
  let t = NOW;
  const now = () => t;
  const store = open();
  store.addTeam(A, 'Asha', t, 'owner');
  store.addTeam(R, 'Ravi', t + 1, 'member');
  const config = mergeConfig(DEFAULT_CONFIG, { business: { tzOffsetMin: OFF }, joinCode: 'sesame' }, overrides);
  const services = createServices({ store, config, now });
  const bot = createBot({ store, services, now });
  const sent = [];
  const scheduler = createScheduler({ store, bot, services, now, send: async (to, text, kind) => { sent.push({ to, text, kind }); } });
  const say = (from, text) => bot.handle(from, text).replies.join('\n');
  return {
    store, services, bot, scheduler, sent, say, now,
    advance: (ms) => { t += ms; }, setTime: (v) => { t = v; },
    asha: services.actor(A), ravi: services.actor(R), A, R,
  };
}
