import { dailyUnitsByProduct } from './inventory.ts';
import type { Order } from './types.ts';

const order = (placedAt: string, quantity: number): Order => ({
  id: placedAt, orderNumber: 'x', placedAt, channel: 'store',
  items: [{ productId: 'p', quantity, unitPrice: 2, unitCost: 1 }],
});

describe('dailyUnitsByProduct', () => {
  it('covers complete days ending yesterday and leaves out today’s partial sales', () => {
    const now = new Date('2026-03-10T09:00:00Z');
    const { start, series } = dailyUnitsByProduct([order('2026-03-10T08:00:00Z', 50), order('2026-03-09T12:00:00Z', 3), order('2026-03-03T12:00:00Z', 4)], now, 7);
    expect(start.toISOString().slice(0, 10)).toBe('2026-03-03');
    expect(series.get('p')).toEqual([4, 0, 0, 0, 0, 0, 3]);
  });
});
