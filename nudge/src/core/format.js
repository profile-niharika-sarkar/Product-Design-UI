// Formatting shared by the bot, the server and the web app. Driven by config.business.

export function normPhone(config, raw) {
  let d = String(raw ?? '').replace(/\D/g, '');
  if (!d) return null;
  d = d.replace(/^0+/, '');
  const cc = String(config.business.countryCode || '');
  if (d.length === 10 && cc) d = cc + d;
  return d.length >= 7 && d.length <= 15 ? d : null;
}

export function fmtPhone(config, p) {
  if (!p) return '';
  const cc = String(config.business.countryCode || '');
  if (cc && p.startsWith(cc) && p.length === cc.length + 10) {
    const n = p.slice(cc.length);
    return `+${cc} ${n.slice(0, 5)} ${n.slice(5)}`;
  }
  return '+' + p;
}

const fmtCache = new Map();
export function money(config, v) {
  if (!v) return '';
  const { locale, currency } = config.business;
  const key = locale + currency;
  if (!fmtCache.has(key)) {
    try { fmtCache.set(key, new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 })); }
    catch { fmtCache.set(key, new Intl.NumberFormat('en', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })); }
  }
  return fmtCache.get(key).format(v);
}

// "12,500", "₹12,500", "rs 3k", "$4.5k" → number (or null).
export function parseAmount(text) {
  const m = String(text).match(/(?:\p{Sc}|rs\.?|inr|usd|eur|gbp)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?\b/iu);
  if (!m) return null;
  return { value: parseFloat(m[1].replace(/,/g, '')) * (m[2] ? 1000 : 1), match: m[0] };
}
