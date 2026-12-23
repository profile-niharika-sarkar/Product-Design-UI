/* core/when · natural-language dates */

const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
const WD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MON_RE = '(jan|feb|mar|apr|may|jun|jul|aug|sept|sep|oct|nov|dec)[a-z]*';

/* Calendar maths happens in one time zone: the device's by default, or the workspace's once setZone() is called.
   The server runs in UTC, so without this "fri 4pm" would mean 4pm UTC. The zone is module state; the server
   only relies on it inside withZone(), which is synchronous, so requests for different zones cannot mix. */
let zone = null, zoneFmt = null, offsets = new Map();
const isZone = z => { try { return typeof z === 'string' && /^[A-Za-z][\w+-]*(\/[\w+-]+)*$/.test(z) && !!new Intl.DateTimeFormat('en', { timeZone: z }); } catch { return false; } };
function setZone(z) {
  if ((z || null) === zone) return;
  zone = z || null; offsets = new Map();
  zoneFmt = zone && new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
}
function withZone(z, fn) { const prev = zone; setZone(z); try { return fn(); } finally { setZone(prev); } }
/** Zone offset from UTC in ms. Offsets only change on quarter hours, so one lookup serves 15 minutes. */
function offsetAt(t) {
  const k = Math.floor(t / (15 * MIN));
  if (!offsets.has(k)) {
    if (offsets.size > 5000) offsets.clear();
    const p = Object.fromEntries(zoneFmt.formatToParts(k * 15 * MIN).map(x => [x.type, +x.value]));
    offsets.set(k, Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - k * 15 * MIN);
  }
  return offsets.get(k);
}
function parts(t) {
  if (!zone) { const d = new Date(t); return { y: d.getFullYear(), mo: d.getMonth(), d: d.getDate(), h: d.getHours(), mi: d.getMinutes(), wd: d.getDay() }; }
  const d = new Date(t + offsetAt(t));
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), wd: d.getUTCDay() };
}
function make(y, mo, d, h = 0, mi = 0) {
  if (!zone) return new Date(y, mo, d, h, mi).getTime();
  const wall = Date.UTC(y, mo, d, h, mi);
  return wall - offsetAt(wall - offsetAt(wall));
}
const startOfDay = t => { const p = parts(t); return make(p.y, p.mo, p.d); };
const addDays = (t, n) => { const p = parts(t); return make(p.y, p.mo, p.d + n, p.h, p.mi) + (t % MIN); };
const atTime = (t, h, m = 0) => { const p = parts(t); return make(p.y, p.mo, p.d, h, m); };
/** Full date and time, for tooltips. */
const fullText = t => new Date(t).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short', ...(zone && { timeZone: zone }) });
/** Locale date text in the active zone. */
const dateText = (t, opts, locale = 'en-GB') => new Date(t).toLocaleDateString(locale, zone ? { ...opts, timeZone: zone } : opts);
const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);
const pad = n => String(n).padStart(2, '0');
const dayKey = t => { const p = parts(t); return `${p.y}-${pad(p.mo + 1)}-${pad(p.d)}`; };
const roundUp = (t, step) => Math.ceil(t / step) * step;

/** parseWhen("tomorrow 4pm call back", now) → { at, rest: "call back" } or null */
function parseWhen(input, now, opts = {}) {
  const defaultHour = opts.defaultHour ?? 10;
  // Keep `orig` and `low` the same length so the leftover text keeps its casing.
  // "4.30pm" / "at 4.30" are times; "12.50k", "₹12.50", "2.50 lakh" are amounts and stay as they are.
  let orig = ' ' + String(input || '').replace(/[,;]/g, ' ')
    .replace(/(^|[^\d.₹$])(\d{1,2})\.([0-5]\d)(?=\s?(?:am|pm)\b|\s|$)(?!\s*(?:k|l|lacs?|lakhs?|cr|crores?|thousand|rs|inr)\b)/gi, '$1$2:$3') + ' ';
  let low = orig.toLowerCase();
  if (low.length !== orig.length) low = orig = orig.toLowerCase();
  let rel = null, dayOffset = null, date = null, time = null, tonight = false, explicitDay = false;
  const take = (re, fn) => {
    const m = low.match(re);
    if (!m) return false;
    const blank = ' '.repeat(m[0].length);
    low = low.slice(0, m.index) + blank + low.slice(m.index + m[0].length);
    orig = orig.slice(0, m.index) + blank + orig.slice(m.index + m[0].length);
    fn(m);
    return true;
  };
  const mkDate = (day, month, year) => {
    const mi = typeof month === 'number' ? month : MONTHS.indexOf(String(month).slice(0, 3));
    if (mi < 0 || mi > 11 || day < 1 || day > 31) return null;
    let y = year ? (+year < 100 ? 2000 + +year : +year) : parts(now).y;
    let t = make(y, mi, day);
    if (parts(t).d !== day) return null;
    if (!year && t < startOfDay(now)) t = make(y + 1, mi, day);
    return t;
  };
  take(/\sin\s+(\d+|an?|half\s+an?)\s*(minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w)(?=\s)/, m => {
    const n = /^\d/.test(m[1]) ? +m[1] : (m[1].startsWith('half') ? 0.5 : 1);
    const u = m[2][0];
    rel = n * (u === 'm' ? MIN : u === 'h' ? HOUR : u === 'd' ? DAY : 7 * DAY);
  });
  if (rel == null) {
    take(/\bday\s+after\s+(tomorrow|tmrw)\b/, () => { dayOffset = 2; }) ||
    take(/\b(today|tonight|tomorrow|tmrw|tmr)\b/, m => { dayOffset = /^to(day|night)$/.test(m[1]) ? 0 : 1; tonight = m[1] === 'tonight'; }) ||
    take(/\bnext\s+week\b/, () => { dayOffset = 7; }) ||
    take(/\b(?:(next|this|on)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues|tue|wed|thurs|thur|thu|fri|sat)\b/, m => {
      let diff = (WD.indexOf(m[2].slice(0, 3)) - parts(now).wd + 7) % 7;
      if (diff === 0 && m[1] !== 'this') diff = 7;
      dayOffset = diff;
    }) ||
    take(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?' + MON_RE + '\\b'), m => { date = mkDate(+m[1], m[2]); }) ||
    take(new RegExp('\\b' + MON_RE + '\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b'), m => { date = mkDate(+m[2], m[1]); }) ||
    take(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/, m => { date = mkDate(+m[1], +m[2] - 1, m[3]); });
    explicitDay = dayOffset != null || date != null;
    take(/\s(?:at\s+|@\s?|by\s+)?(\d{1,2})(?::([0-5]\d))?\s?(am|pm)\b/, m => { let h = +m[1] % 12; if (m[3] === 'pm') h += 12; time = [h, +(m[2] || 0)]; }) ||
    take(/\s(?:at\s+|@\s?|by\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/, m => { time = [+m[1], +m[2]]; }) ||
    take(/\s(?:at|@|by)\s?(\d{1,2})(?=\s)/, m => { let h = +m[1]; if (h > 23) return; if (h >= 1 && h <= 7) h += 12; time = [h, 0]; }) ||
    take(/\b(noon|midday)\b/, () => { time = [12, 0]; }) ||
    take(/\b(?:in\s+the\s+)?morning\b/, () => { time = [9, 0]; }) ||
    take(/\b(?:in\s+the\s+)?afternoon\b/, () => { time = [14, 0]; }) ||
    take(/\b(?:in\s+the\s+)?evening\b|\beod\b/, () => { time = [18, 0]; });
  }
  if (rel == null && dayOffset == null && date == null && time == null) return null;
  let at;
  if (rel != null) at = now + rel;
  else {
    const base = date != null ? date : startOfDay(addDays(now, dayOffset ?? 0));
    if (time) {
      at = atTime(base, time[0], time[1]);
      if (!explicitDay && at <= now) at = addDays(at, 1);
    } else {
      at = atTime(base, tonight ? 20 : defaultHour);
      if (at <= now && dayOffset === 0) at = roundUp(now + HOUR, 15 * MIN);
    }
  }
  const rest = orig.replace(/\s+/g, ' ').trim().replace(/^(?:to|about|re|for)\s+/i, '').replace(/^[-:–]\s*/, '').replace(/\s+(?:at|on|by)$/i, '').trim();
  return { at, rest };
}
const fmtTime = t => {
  let { h, mi: m } = parts(t);
  const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12;
  return m ? `${h}:${pad(m)} ${ap}` : `${h} ${ap}`;
};
function formatWhen(t, now) {
  const diff = daysBetween(now, t), tm = fmtTime(t);
  if (diff === 0) return `Today ${tm}`;
  if (diff === 1) return `Tomorrow ${tm}`;
  if (diff === -1) return `Yesterday ${tm}`;
  const wd = dateText(t, { weekday: 'short' });
  if (diff > 1 && diff < 7) return `${wd} ${tm}`;
  const sameYear = parts(now).y === parts(t).y;
  return `${wd} ${dateText(t, { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) })}, ${tm}`;
}
function formatDate(t, now) {
  const diff = daysBetween(now, t);
  if (diff === 0) return 'Today'; if (diff === -1) return 'Yesterday'; if (diff === 1) return 'Tomorrow';
  return dateText(t, { weekday: 'short', day: 'numeric', month: 'short' });
}
function relative(t, now) {
  const d = t - now, a = Math.abs(d);
  if (a < MIN) return 'just now';
  const f = a < HOUR ? Math.round(a / MIN) + 'm' : a < DAY ? Math.round(a / HOUR) + 'h' : Math.round(a / DAY) + 'd';
  return d > 0 ? `in ${f}` : `${f} ago`;
}
export default { MIN, HOUR, DAY, parseWhen, formatWhen, formatDate, fmtTime, relative, startOfDay, addDays, atTime, daysBetween, dayKey, parts, make, dateText, fullText, isZone, setZone, withZone, getZone: () => zone };
