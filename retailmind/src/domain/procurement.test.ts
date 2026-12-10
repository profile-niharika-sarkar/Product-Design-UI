import { applyReceipt, canTransition, deliveryState, onOrderByProduct } from './procurement.ts';
import type { PurchaseOrder } from './types.ts';

const po = (over: Partial<PurchaseOrder> = {}): PurchaseOrder => ({
  id: 'po1', poNumber: 'PO-1', supplierId: 's1', status: 'confirmed', notes: '', createdBy: 'x',
  lines: [
    { productId: 'a', quantity: 10, receivedQuantity: 0, unitCost: 1 },
    { productId: 'b', quantity: 4, receivedQuantity: 0, unitCost: 2 },
  ],
  createdAt: '2026-01-01T00:00:00Z', submittedAt: '2026-01-01T00:00:00Z', confirmedAt: null,
  expectedAt: '2026-01-10T00:00:00Z', receivedAt: null, closedAt: null, ...over,
});

describe('procurement state machine', () => {
  it('only allows the documented workflow', () => {
    expect(canTransition('draft', 'submitted')).toBe(true);
    expect(canTransition('draft', 'confirmed')).toBe(false);
    expect(canTransition('received', 'closed')).toBe(true);
    expect(canTransition('closed', 'draft')).toBe(false);
    expect(canTransition('partially_received', 'cancelled')).toBe(false);
  });

  it('partial then full receipt', () => {
    const p1 = applyReceipt(po(), { a: 5 });
    expect(p1.status).toBe('partially_received');
    const p2 = applyReceipt(po({ lines: p1.lines }), { a: 5, b: 4 });
    expect(p2.status).toBe('received');
  });

  it('rejects over-receipt and empty receipts', () => {
    expect(() => applyReceipt(po(), { a: 11 })).toThrow(/more than was ordered/);
    expect(() => applyReceipt(po(), {})).toThrow(/at least one line/);
  });

  it('classifies delivery state', () => {
    expect(deliveryState(po(), new Date('2026-01-20T00:00:00Z'))).toBe('overdue');
    expect(deliveryState(po({ receivedAt: '2026-01-10T12:00:00Z', status: 'received' }), new Date())).toBe('on_time');
    expect(deliveryState(po({ receivedAt: '2026-01-15T00:00:00Z', status: 'received' }), new Date())).toBe('late');
  });

  it('counts on-order units for open orders, including drafts, but not closed ones', () => {
    const m = onOrderByProduct([po(), po({ id: 'd', status: 'draft' }), po({ id: 'c', status: 'closed' })]);
    expect(m.get('a')).toBe(20);
  });
});
