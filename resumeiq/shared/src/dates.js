const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Parses free-text resume dates ("Jan 2020", "03/2021", "2021-03", "2020") to a month count, or null. */
export function parseMonth(value, end = false) {
  const s = String(value ?? '').toLowerCase();
  const year = s.match(/(19|20)\d{2}/);
  if (!year) return null;
  let month = MONTHS.findIndex((m) => new RegExp(`\\b${m}`).test(s));
  if (month < 0) {
    const n = s.match(/\b(\d{1,2})[/.-](?:\d{1,2}[/.-])?(?:19|20)\d{2}/) ?? s.match(/(?:19|20)\d{2}[/.-](\d{1,2})/);
    month = n && +n[1] >= 1 && +n[1] <= 12 ? +n[1] - 1 : -1;
  }
  if (month < 0) month = end ? 11 : 0;
  return +year[0] * 12 + month;
}

/** Total years across roles, counting overlapping periods once. Null when no role has usable dates. */
export function yearsOfExperience(experiences, now = new Date()) {
  const today = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const spans = experiences.map((e) => {
    const from = parseMonth(e.startDate);
    const open = e.isCurrent || /present|current|now/i.test(e.endDate);
    const to = open ? today : parseMonth(e.endDate, true);
    return from === null || to === null || to < from ? null : [from, Math.min(to, today) + 1];
  }).filter(Boolean).sort((a, b) => a[0] - b[0]);
  if (!spans.length) return null;
  let total = 0;
  let [from, to] = spans[0];
  for (const [f, t] of spans.slice(1)) {
    if (f > to) { total += to - from; [from, to] = [f, t]; } else to = Math.max(to, t);
  }
  return Math.max(0, Math.round((total + to - from) / 1.2) / 10);
}
