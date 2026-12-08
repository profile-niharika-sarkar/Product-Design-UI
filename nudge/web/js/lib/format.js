// Display formatting driven by the business config (currency, locale, time zone) rather than hard-coded values.
import { formatWhen } from '../../../src/core/when.js';
import { money as fmtMoney, fmtPhone, normPhone } from '../../../src/core/format.js';
import { stageLabel } from '../../../src/core/config.js';

const DAY = 864e5;
const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

export function createFormat(getConfig, getTeam, now) {
  const off = () => getConfig().business.tzOffsetMin;
  const loc = () => getConfig().business.locale;
  // Dates are shown in the business's time zone, whatever the viewer's computer says.
  const local = (ts, opts) => new Date(ts + off() * 6e4).toLocaleString(loc(), { ...opts, timeZone: 'UTC' });
  const pad = (n) => String(n).padStart(2, '0');
  return {
    money: (v) => fmtMoney(getConfig(), v || 0),
    phone: (p) => fmtPhone(getConfig(), p),
    normPhone: (p) => normPhone(getConfig(), p),
    stage: (id) => stageLabel(getConfig(), id),
    when: (ts) => cap(formatWhen(ts, now(), off())),
    full: (ts) => local(ts, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }),
    time: (ts) => local(ts, { hour: 'numeric', minute: '2-digit' }),
    date: (ts) => local(ts, { weekday: 'short', day: 'numeric', month: 'short' }),
    day: (ts) => { const t = formatWhen(ts, now(), off()).split(' '); t.splice(-2); return cap(t.join(' ')); },
    rel: (ts) => {
      const d = ts - now(), a = Math.abs(d);
      const u = a < 36e5 ? Math.max(1, Math.round(a / 6e4)) + ' min' : a < DAY ? Math.round(a / 36e5) + ' h' : Math.round(a / DAY) + ' d';
      return d >= 0 ? 'in ' + u : u + ' ago';
    },
    tzLabel: () => { const m = off(), s = m < 0 ? '-' : '+', a = Math.abs(m); return `UTC${s}${Math.floor(a / 60)}${a % 60 ? ':' + pad(a % 60) : ''}`; },
    /** <input type=datetime-local> value for ts in business time, and back. */
    toInput: (ts) => { const d = new Date(ts + off() * 6e4); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; },
    fromInput: (v) => { const m = String(v).match(/^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) - off() * 6e4 : NaN; },
    /** Today/tomorrow at a local hour, as a timestamp. */
    atHour: (days, hour) => { const d = new Date(now() + off() * 6e4); d.setUTCDate(d.getUTCDate() + days); d.setUTCHours(hour, 0, 0, 0); return +d - off() * 6e4; },
    nameOf: (p, fallback) => getTeam().find((t) => t.phone === p)?.name || fallback || (p ? fmtPhone(getConfig(), p) : ''),
  };
}
