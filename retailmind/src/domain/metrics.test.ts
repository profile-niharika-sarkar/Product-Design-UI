import { periodFor } from './dates.ts';
import { change, dailySeries, productPerformance, totals } from './metrics.ts';
import type { Order } from './types.ts';

const now = new Date('2026-03-10T15:00:00Z');
const order = (day: string, productId: string, qty: number, price = 10, cost = 6): Order => ({
  id: `${day}-${productId}`, orderNumber: 'x', placedAt: `${day}T10:00:00Z`, channel: 'store',
  items: [{ productId, quantity: qty, unitPrice: price, unitCost: cost }],
});

describe('metrics', () => {
  const orders = [order('2026-03-10', 'a', 2), order('2026-03-05', 'b', 1), order('2026-03-01', 'a', 5)];
  const { current, previous } = periodFor('7d', now);

  it('totals revenue, profit, orders and AOV in the period', () => {
    const t = totals(orders, current);
    expect(t).toMatchObject({ revenue: 30, grossProfit: 12, orders: 2, units: 3, aov: 15 });
  });

  it('aligns daily series with the previous period', () => {
    const s = dailySeries(orders, current, previous);
    expect(s).toHaveLength(7);
    expect(s.at(-1)!.revenue).toBe(20);
    expect(s.reduce((x, d) => x + d.previous, 0)).toBe(50);
  });

  it('ranks products and remembers previous rank', () => {
    const p = productPerformance(orders, current, previous);
    expect(p[0]).toMatchObject({ productId: 'a', rank: 1, previousRank: 1 });
  });

  it('returns null change for a zero base', () => {
    expect(change(5, 0)).toBeNull();
    expect(change(15, 10)).toBeCloseTo(0.5);
  });
});
