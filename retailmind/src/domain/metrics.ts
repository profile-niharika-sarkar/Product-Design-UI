import { addDays, dayKey, inPeriod, type Period } from './dates.ts';
import type { Category, Order, Product } from './types.ts';

export interface PeriodTotals {
  revenue: number;
  cost: number;
  grossProfit: number;
  orders: number;
  units: number;
  aov: number;
}

export function totals(orders: Order[], period: Period, filter?: (productId: string) => boolean): PeriodTotals {
  let revenue = 0;
  let cost = 0;
  let units = 0;
  let count = 0;
  for (const o of orders) {
    if (!inPeriod(o.placedAt, period)) continue;
    let counted = false;
    for (const it of o.items) {
      if (filter && !filter(it.productId)) continue;
      revenue += it.quantity * it.unitPrice;
      cost += it.quantity * it.unitCost;
      units += it.quantity;
      counted = true;
    }
    if (counted) count++;
  }
  return { revenue, cost, grossProfit: revenue - cost, orders: count, units, aov: count ? revenue / count : 0 };
}

/** Relative change; null when the base is zero (no meaningful percentage). */
export function change(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return (current - previous) / Math.abs(previous);
}

export interface DailyPoint {
  date: string;
  revenue: number;
  previous: number;
  orders: number;
  grossProfit: number;
}

/** Daily revenue for the current period, aligned day-by-day with the previous period. */
export function dailySeries(orders: Order[], current: Period, previous: Period, filter?: (productId: string) => boolean): DailyPoint[] {
  const cur = new Map<string, { revenue: number; orders: number; gp: number }>();
  const prev = new Map<string, number>();
  for (const o of orders) {
    const d = o.placedAt.slice(0, 10);
    let rev = 0;
    let gp = 0;
    for (const it of o.items) {
      if (filter && !filter(it.productId)) continue;
      rev += it.quantity * it.unitPrice;
      gp += it.quantity * (it.unitPrice - it.unitCost);
    }
    if (rev === 0) continue;
    if (inPeriod(o.placedAt, current)) {
      const e = cur.get(d) ?? { revenue: 0, orders: 0, gp: 0 };
      e.revenue += rev;
      e.orders += 1;
      e.gp += gp;
      cur.set(d, e);
    } else if (inPeriod(o.placedAt, previous)) {
      prev.set(d, (prev.get(d) ?? 0) + rev);
    }
  }
  return Array.from({ length: current.days }, (_, i) => {
    const date = dayKey(addDays(current.start, i));
    const prevDate = dayKey(addDays(previous.start, i));
    const c = cur.get(date);
    return {
      date,
      revenue: round2(c?.revenue ?? 0),
      previous: round2(prev.get(prevDate) ?? 0),
      orders: c?.orders ?? 0,
      grossProfit: round2(c?.gp ?? 0),
    };
  });
}

export interface ProductPerformance {
  productId: string;
  revenue: number;
  units: number;
  grossProfit: number;
  previousRevenue: number;
  rank: number;
  previousRank: number | null;
}

export function productPerformance(orders: Order[], current: Period, previous: Period): ProductPerformance[] {
  const cur = new Map<string, { revenue: number; units: number; gp: number }>();
  const prev = new Map<string, number>();
  for (const o of orders) {
    const isCur = inPeriod(o.placedAt, current);
    const isPrev = !isCur && inPeriod(o.placedAt, previous);
    if (!isCur && !isPrev) continue;
    for (const it of o.items) {
      const rev = it.quantity * it.unitPrice;
      if (isCur) {
        const e = cur.get(it.productId) ?? { revenue: 0, units: 0, gp: 0 };
        e.revenue += rev;
        e.units += it.quantity;
        e.gp += it.quantity * (it.unitPrice - it.unitCost);
        cur.set(it.productId, e);
      } else prev.set(it.productId, (prev.get(it.productId) ?? 0) + rev);
    }
  }
  const prevRank = new Map(
    [...prev.entries()].sort((a, b) => b[1] - a[1]).map(([id], i) => [id, i + 1] as const),
  );
  return [...cur.entries()]
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .map(([productId, e], i) => ({
      productId,
      revenue: round2(e.revenue),
      units: e.units,
      grossProfit: round2(e.gp),
      previousRevenue: round2(prev.get(productId) ?? 0),
      rank: i + 1,
      previousRank: prevRank.get(productId) ?? null,
    }));
}

export interface CategoryPerformance {
  categoryId: string;
  name: string;
  revenue: number;
  previousRevenue: number;
  grossProfit: number;
  units: number;
}

export function categoryPerformance(
  perf: ProductPerformance[],
  products: Product[],
  categories: Category[],
): CategoryPerformance[] {
  const productCat = new Map(products.map((p) => [p.id, p.categoryId]));
  const rows = new Map<string, CategoryPerformance>(
    categories.map((c) => [c.id, { categoryId: c.id, name: c.name, revenue: 0, previousRevenue: 0, grossProfit: 0, units: 0 }]),
  );
  for (const p of perf) {
    const row = rows.get(productCat.get(p.productId) ?? '');
    if (!row) continue;
    row.revenue += p.revenue;
    row.previousRevenue += p.previousRevenue;
    row.grossProfit += p.grossProfit;
    row.units += p.units;
  }
  // Previous revenue for products with no sales this period is missing from perf; acceptable for ranking views.
  return [...rows.values()].map((r) => ({ ...r, revenue: round2(r.revenue), grossProfit: round2(r.grossProfit) })).sort((a, b) => b.revenue - a.revenue);
}

export function channelSplit(orders: Order[], period: Period): { store: number; online: number } {
  const out = { store: 0, online: 0 };
  for (const o of orders) {
    if (!inPeriod(o.placedAt, period)) continue;
    out[o.channel] += o.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
  }
  return out;
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
