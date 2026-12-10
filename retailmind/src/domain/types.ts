// Domain types shared by the web app, the data adapters and the assistant edge function.
// Keep this file free of browser or framework imports: Deno imports it too.

export type ISODate = string; // ISO 8601 timestamp

export type Role = 'admin' | 'manager' | 'analyst' | 'viewer';

export interface Profile {
  id: string;
  orgId: string;
  fullName: string;
  email: string;
  role: Role;
}

export interface Organization {
  id: string;
  name: string;
}

export interface Category {
  id: string;
  name: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  leadTimeDays: number;
  /** Payment terms, e.g. "Net 30". */
  terms: string;
  country: string;
  createdAt: ISODate;
}

export type ProductStatus = 'active' | 'archived';

export interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  supplierId: string;
  unitCost: number;
  unitPrice: number;
  stockOnHand: number;
  status: ProductStatus;
  createdAt: ISODate;
  updatedAt: ISODate;
}

export type SalesChannel = 'store' | 'online';

export interface Order {
  id: string;
  orderNumber: string;
  placedAt: ISODate;
  channel: SalesChannel;
  items: OrderItem[];
}

export interface OrderItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
}

export type MovementReason = 'adjustment' | 'count' | 'damage' | 'receipt' | 'return';

export interface StockMovement {
  id: string;
  productId: string;
  delta: number;
  resultingQuantity: number;
  reason: MovementReason;
  note: string;
  actorName: string;
  createdAt: ISODate;
}

export const PO_STATUSES = [
  'draft',
  'submitted',
  'confirmed',
  'partially_received',
  'received',
  'closed',
] as const;
export type PurchaseOrderStatus = (typeof PO_STATUSES)[number] | 'cancelled';

export interface PurchaseOrderLine {
  productId: string;
  quantity: number;
  receivedQuantity: number;
  unitCost: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  status: PurchaseOrderStatus;
  lines: PurchaseOrderLine[];
  notes: string;
  createdAt: ISODate;
  submittedAt: ISODate | null;
  confirmedAt: ISODate | null;
  expectedAt: ISODate | null;
  receivedAt: ISODate | null;
  closedAt: ISODate | null;
  createdBy: string;
}

export interface PurchaseOrderEvent {
  id: string;
  poId: string;
  fromStatus: PurchaseOrderStatus | null;
  toStatus: PurchaseOrderStatus;
  actorName: string;
  note: string;
  createdAt: ISODate;
}

export type Severity = 'info' | 'success' | 'warning' | 'critical';

export interface AppNotification {
  id: string;
  severity: Severity;
  title: string;
  body: string;
  /** In-app route the notification's action opens. */
  href: string | null;
  actionLabel: string | null;
  readAt: ISODate | null;
  createdAt: ISODate;
}

// ---- Inputs ----

export interface ProductInput {
  sku: string;
  name: string;
  categoryId: string;
  supplierId: string;
  unitCost: number;
  unitPrice: number;
  stockOnHand: number;
}

export interface StockAdjustmentInput {
  productId: string;
  delta: number;
  reason: MovementReason;
  note: string;
}

export interface SupplierInput {
  name: string;
  contactName: string;
  email: string;
  phone: string;
  leadTimeDays: number;
  terms: string;
  country: string;
}

export interface PurchaseOrderInput {
  supplierId: string;
  lines: { productId: string; quantity: number; unitCost: number }[];
  notes: string;
}

export interface TransitionInput {
  poId: string;
  to: PurchaseOrderStatus;
  /** For receiving: quantity received now, per product. */
  received?: Record<string, number>;
  note?: string;
}
