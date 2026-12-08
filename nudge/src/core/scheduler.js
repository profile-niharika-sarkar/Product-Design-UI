// Sends due follow-up nudges and the once-a-day morning digest. One implementation for the server and the demo.
import { localHour, localDateKey } from './when.js';

export function createScheduler({ store, bot, services, send, now = services.now }) {
  let running = false;
  // Returns how many messages were sent. `digest: false` is used while replaying seed history.
  async function tick({ digest = true } = {}) {
    if (running) return 0; // never overlap ticks
    running = true;
    let n = 0;
    try {
      for (const x of bot.dueNudges()) {
        store.markNotified(x.id); // mark first: a crash must not re-send forever
        await send(x.to, x.text, 'nudge');
        n++;
      }
      const cfg = services.config(), off = cfg.business.tzOffsetMin, key = localDateKey(now(), off);
      if (digest && cfg.digest.hour >= 0 && localHour(now(), off) >= cfg.digest.hour && store.getMeta('digest_day') !== key) {
        store.setMeta('digest_day', key);
        for (const m of store.team()) { await send(m.phone, bot.digest(m), 'digest'); n++; }
      }
    } finally { running = false; }
    return n;
  }
  return { tick };
}
