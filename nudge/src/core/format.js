/* core/format · phone, money */

function normPhone(input, cc = '91') {
  if (input == null) return null;
  const s = String(input).trim(), plus = s.startsWith('+');
  let d = s.replace(/\D/g, '');
  if (!plus) {
    if (d.startsWith('00')) d = d.slice(2);
    else if (d.length === 11 && d.startsWith('0')) d = cc + d.slice(1);
    else if (d.length === 10) d = cc + d;
  }
  if (d.length < 11 || d.length > 15) return null;
  return '+' + d;
}
function fmtPhone(p) {
  if (!p) return '';
  const d = String(p).replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  if (d.length < 11) return p;
  return `+${d.slice(0, d.length - 10)} ${d.slice(-10, -5)} ${d.slice(-5)}`;
}
const MULT = { k: 1e3, thousand: 1e3, l: 1e5, lac: 1e5, lacs: 1e5, lakh: 1e5, lakhs: 1e5, cr: 1e7, crore: 1e7, crores: 1e7, m: 1e6, mn: 1e6 };
function parseAmount(input) {
  if (input == null) return null;
  const s = String(input).toLowerCase().trim().replace(/^(rs\.?|inr|₹|\$)\s*/, '').replace(/[,\s₹]/g, '');
  const m = s.match(/^(\d+(?:\.\d+)?)(k|thousand|lakhs|lakh|lacs|lac|l|crores|crore|cr|mn|m)?$/);
  if (!m) return null;
  return Math.round(parseFloat(m[1]) * (m[2] ? MULT[m[2]] : 1));
}
function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""')}"` : s;
}
function createFormat(getConfig) {
  const cache = new Map();
  const nf = (key, opts) => {
    const cfg = getConfig(), k = cfg.locale + cfg.currency + key;
    if (!cache.has(k)) { try { cache.set(k, new Intl.NumberFormat(cfg.locale, { currency: cfg.currency, ...opts })); } catch { cache.set(k, new Intl.NumberFormat('en', opts.style === 'currency' ? { ...opts, currency: 'USD' } : opts)); } }
    return cache.get(k);
  };
  const money = n => nf('m', { style: 'currency', maximumFractionDigits: 0 }).format(n || 0);
  function moneyShort(n) {
    n = n || 0;
    const cfg = getConfig();
    if (cfg.currency === 'INR') {
      const sym = '₹', f = x => x.toFixed(x < 10 ? 1 : 0).replace(/\.0$/, '');
      if (n >= 1e7) return sym + f(n / 1e7) + 'Cr';
      if (n >= 1e5) return sym + f(n / 1e5) + 'L';
      if (n >= 1e3) return sym + f(n / 1e3) + 'k';
      return money(n);
    }
    return nf('c', { style: 'currency', notation: 'compact', maximumFractionDigits: 1 }).format(n);
  }
  return {
    money, moneyShort, phone: fmtPhone,
    normPhone: x => normPhone(x, getConfig().countryCode),
    num: n => nf('n', { maximumFractionDigits: 0 }).format(n || 0),
    pct: x => Math.round((x || 0) * 100) + '%',
  };
}
export default { normPhone, fmtPhone, parseAmount, csvCell, createFormat };
