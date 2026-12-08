// Natural-language date parsing for reminders: "tomorrow 5pm", "in 3 days", "monday", "5:30pm".
// All times are computed in the business's local zone (offsetMin from UTC) and returned as UTC ms.

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const UNITS = {
  min: 60e3, mins: 60e3, minute: 60e3, minutes: 60e3,
  h: 3600e3, hr: 3600e3, hrs: 3600e3, hour: 3600e3, hours: 3600e3,
  d: 'day', day: 'day', days: 'day',
  w: 'week', wk: 'week', week: 'week', weeks: 'week',
};

function clean(t) {
  return (t || '').toLowerCase().replace(/[,.;]+$/, '');
}

// opts (from config.reminders): defaultHour for a day with no time, todayDefaultHour / lateCutoffHour for "today".
export function parseWhen(tokens, now, offsetMin = 0, opts = {}) {
  const { defaultHour = 10, todayDefaultHour = 17, lateCutoffHour = 16 } = opts;
  const local = new Date(now + offsetMin * 60000);
  const curMin = local.getUTCHours() * 60 + local.getUTCMinutes();
  const curWd = local.getUTCDay();
  let dayOffset = null;
  let weekday = null;
  let minutes = null;
  let relMs = null;
  let used = 0;

  // Recognise one token (or a small group) starting at i. Returns tokens consumed (0 = none).
  const rec = (i) => {
    const t = clean(tokens[i]);
    const n = clean(tokens[i + 1]);
    if (!t) return 0;
    if (t === 'today') { dayOffset = 0; return 1; }
    if (t === 'tonight') { dayOffset = 0; minutes = minutes ?? 20 * 60; return 1; }
    if (['tomorrow', 'tmrw', 'tmr', 'tom'].includes(t)) { dayOffset = 1; return 1; }
    if (t === 'morning') { minutes = 9 * 60; return 1; }
    if (t === 'noon') { minutes = 12 * 60; return 1; }
    if (t === 'afternoon') { minutes = 15 * 60; return 1; }
    if (t === 'evening') { minutes = 18 * 60; return 1; }
    if (t === 'next' && n === 'week') { dayOffset = 7; return 2; }
    if (t === 'next' && DAYS.some((d) => d.startsWith(n) && n.length >= 3)) return rec(i + 1) ? 2 : 0;
    const wd = DAYS.findIndex((d) => t.length >= 3 && d.startsWith(t));
    if (wd >= 0) { weekday = wd; return 1; }
    if (t === 'in' && /^\d+$/.test(n) && UNITS[clean(tokens[i + 2])]) {
      const u = UNITS[clean(tokens[i + 2])];
      const k = parseInt(n, 10);
      if (u === 'day') dayOffset = (dayOffset ?? 0) + k;
      else if (u === 'week') dayOffset = (dayOffset ?? 0) + k * 7;
      else relMs = k * u;
      return 3;
    }
    let m = t.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)$/);
    if (m) {
      let h = parseInt(m[1], 10) % 12;
      if (m[3] === 'pm') h += 12;
      minutes = h * 60 + parseInt(m[2] || '0', 10);
      return 1;
    }
    m = t.match(/^(\d{1,2})$/);
    if (m && (n === 'am' || n === 'pm')) {
      let h = parseInt(m[1], 10) % 12;
      if (n === 'pm') h += 12;
      minutes = h * 60;
      return 2;
    }
    m = t.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
    if (m) { minutes = parseInt(m[1], 10) * 60 + parseInt(m[2], 10); return 1; }
    if ((t === 'at' || t === 'on' || t === 'by') && n) {
      const k = rec(i + 1);
      if (k) return k + 1;
    }
    return 0;
  };

  let i = 0;
  while (i < tokens.length) {
    const k = rec(i);
    if (!k) break;
    i += k;
  }
  used = i;
  if (!used) return null;

  if (relMs != null) return { ts: now + relMs, used };

  if (dayOffset == null && weekday != null) dayOffset = ((weekday - curWd + 6) % 7) + 1;
  if (dayOffset == null) {
    // time only: today if still ahead, otherwise tomorrow
    dayOffset = minutes != null && minutes <= curMin ? 1 : 0;
  }
  if (minutes == null) {
    if (dayOffset === 0) {
      // "today" with no time: 5pm, or an hour from now if already late
      if (curMin < lateCutoffHour * 60) minutes = todayDefaultHour * 60;
      else return { ts: now + 3600e3, used };
    } else minutes = defaultHour * 60;
  }
  const ts = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + dayOffset, 0, minutes) - offsetMin * 60000;
  return { ts, used };
}

export function formatWhen(ts, now, offsetMin = 0) {
  const L = new Date(ts + offsetMin * 60000);
  const N = new Date(now + offsetMin * 60000);
  const day0 = (d) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const diff = Math.round((day0(L) - day0(N)) / 86400e3);
  let h = L.getUTCHours();
  const mi = String(L.getUTCMinutes()).padStart(2, '0');
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const time = `${h}:${mi} ${ap}`;
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let label;
  if (diff === 0) label = 'today';
  else if (diff === 1) label = 'tomorrow';
  else if (diff === -1) label = 'yesterday';
  else if (diff > 1 && diff < 7) label = names[L.getUTCDay()];
  else label = `${names[L.getUTCDay()]} ${L.getUTCDate()} ${months[L.getUTCMonth()]}`;
  return `${label} ${time}`;
}

export function localDayRange(now, offsetMin = 0) {
  const L = new Date(now + offsetMin * 60000);
  const start = Date.UTC(L.getUTCFullYear(), L.getUTCMonth(), L.getUTCDate()) - offsetMin * 60000;
  return [start, start + 86400e3];
}

// UTC ms for `hour:00` local time, `days` days from today.
export function atLocalHour(now, offsetMin, days, hour) {
  const [start] = localDayRange(now, offsetMin);
  return start + days * 86400e3 + hour * 3600e3;
}

export function localHour(now, offsetMin = 0) {
  return new Date(now + offsetMin * 60000).getUTCHours();
}

export function localDateKey(now, offsetMin = 0) {
  return new Date(now + offsetMin * 60000).toISOString().slice(0, 10);
}
