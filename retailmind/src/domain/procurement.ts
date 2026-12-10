import type { PurchaseOrder, PurchaseOrderStatus } from './types.ts';

/**
 * Purchase order state machine:
 * Draft → Submitted → Confirmed → Partially received → Received → Closed.
 * Draft, submitted and confirmed orders can be cancelled.
 * Receiving is driven by quantities: a receipt that leaves any line short moves
 * the order to partially_received; a receipt that completes every line moves it to received.
 */
export const TRANSITIONS: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
  draft: ['submitted', 'cancelled'],
  submitted: ['confirmed', 'cancelled'],
  confirmed: ['partially_received', 'received', 'cancelled'],
  partially_received: ['partially_received', 'received'],
  received: ['closed'],
  closed: [],
  cancelled: [],
};

export const STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  confirmed: 'Confirmed',
  partially_received: 'Partially received',
  received: 'Received',
  closed: 'Closed',
  cancelled: 'Cancelled',
};

/** Ordered steps shown in the progress indicator. */
export const WORKFLOW_STEPS: PurchaseOrderStatus[] = [
  'draft',
  'submitted',
  'confirmed',
  'partially_received',
  'received',
  'closed',
];

export function canTransition(from: PurchaseOrderStatus, to: PurchaseOrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function stepIndex(status: PurchaseOrderStatus): number {
  return WORKFLOW_STEPS.indexOf(status);
}

export function poTotal(po: Pick<PurchaseOrder, 'lines'>): number {
  return po.lines.reduce((sum, l) => sum + l.quantity * l.unitCost, 0);
}

export function outstandingUnits(po: Pick<PurchaseOrder, 'lines'>): number {
  return po.lines.reduce((sum, l) => sum + Math.max(0, l.quantity - l.receivedQuantity), 0);
}

export const OPEN_STATUSES: PurchaseOrderStatus[] = ['draft', 'submitted', 'confirmed', 'partially_received'];

export function isOpen(po: Pick<PurchaseOrder, 'status'>): boolean {
  return OPEN_STATUSES.includes(po.status);
}

/**
 * Units on order per product: open orders not yet received. Drafts count too,
 * so a recommendation disappears once someone has drafted the order for it.
 */
export function onOrderByProduct(pos: PurchaseOrder[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const po of pos) {
    if (!OPEN_STATUSES.includes(po.status)) continue;
    for (const l of po.lines) {
      const out = Math.max(0, l.quantity - l.receivedQuantity);
      if (out > 0) map.set(l.productId, (map.get(l.productId) ?? 0) + out);
    }
  }
  return map;
}

/**
 * Applies a receipt to the lines. Returns the new lines and the resulting status.
 * Throws if a quantity is negative or would over-receive a line.
 */
export function applyReceipt(
  po: PurchaseOrder,
  received: Record<string, number>,
): { lines: PurchaseOrder['lines']; status: 'partially_received' | 'received' } {
  let any = false;
  const lines = po.lines.map((l) => {
    const qty = received[l.productId] ?? 0;
    if (!Number.isInteger(qty) || qty < 0) throw new Error('Received quantities must be whole numbers of zero or more.');
    if (l.receivedQuantity + qty > l.quantity) {
      throw new Error('You can’t receive more than was ordered. Check the quantities and try again.');
    }
    if (qty > 0) any = true;
    return { ...l, receivedQuantity: l.receivedQuantity + qty };
  });
  if (!any) throw new Error('Enter a received quantity for at least one line.');
  const complete = lines.every((l) => l.receivedQuantity >= l.quantity);
  return { lines, status: complete ? 'received' : 'partially_received' };
}

export type DeliveryState = 'on_time' | 'late' | 'overdue' | 'pending';

/** Delivery performance of a purchase order relative to its expected date. */
export function deliveryState(po: PurchaseOrder, now: Date): DeliveryState {
  if (!po.expectedAt) return 'pending';
  const expected = new Date(po.expectedAt).getTime();
  if (po.receivedAt) {
    // A day of grace for timezone and receiving-dock lag.
    return new Date(po.receivedAt).getTime() > expected + 86_400_000 ? 'late' : 'on_time';
  }
  if (['submitted', 'confirmed', 'partially_received'].includes(po.status) && now.getTime() > expected + 86_400_000) {
    return 'overdue';
  }
  return 'pending';
}

export function daysLate(po: PurchaseOrder, now: Date): number {
  if (!po.expectedAt) return 0;
  const end = po.receivedAt ? new Date(po.receivedAt) : now;
  return Math.max(0, Math.round((end.getTime() - new Date(po.expectedAt).getTime()) / 86_400_000));
}
