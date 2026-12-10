// Deterministic, realistic fictional demo data for "Navrang Market", Bengaluru. Prices in INR.
// The same generator feeds the in-browser demo store and scripts/generate-seed-sql.ts,
// so the demo and a Supabase deployment start from identical, internally consistent data.

import { addDays, dayKey, DAY_MS, startOfDayUTC } from '../domain/dates.ts';
import type {
  AppNotification,
  Category,
  Order,
  Organization,
  Product,
  Profile,
  PurchaseOrder,
  PurchaseOrderEvent,
  PurchaseOrderStatus,
  StockMovement,
  Supplier,
} from '../domain/types.ts';

export const SEED = 20261;
/** Fixed reference day for long-run product trends, so a given day's sales never change. */
const TREND_EPOCH = Date.UTC(2026, 8, 1);
/** Days of sales history generated before "today". */
export const SALES_HISTORY_DAYS = 200;

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic UUID-shaped id, valid for Postgres uuid columns. */
export function seededUuid(key: string): string {
  const r = mulberry32(hash(key));
  const hex = Array.from({ length: 32 }, () => Math.floor(r() * 16).toString(16));
  hex[12] = '4';
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  const s = hex.join('');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

export const ORGANIZATION: Organization = { id: seededUuid('org'), name: 'Navrang Market' };

export const DEMO_PROFILES: Profile[] = [
  { id: seededUuid('user-admin'), orgId: ORGANIZATION.id, fullName: 'Ananya Iyer', email: 'ananya@navrang.example', role: 'admin' },
  { id: seededUuid('user-manager'), orgId: ORGANIZATION.id, fullName: 'Rohan Mehta', email: 'rohan@navrang.example', role: 'manager' },
  { id: seededUuid('user-analyst'), orgId: ORGANIZATION.id, fullName: 'Priya Raman', email: 'priya@navrang.example', role: 'analyst' },
  { id: seededUuid('user-viewer'), orgId: ORGANIZATION.id, fullName: 'Arjun Nair', email: 'arjun@navrang.example', role: 'viewer' },
];

interface SupplierSpec {
  key: string;
  name: string;
  domain: string;
  contactName: string;
  leadTimeDays: number;
  reliability: number; // probability a delivery lands on time
  terms: string;
  country: string;
}

// Keys are stable identifiers (they seed the UUIDs); names are what people see.
const SUPPLIERS: SupplierSpec[] = [
  { key: 'highland', name: 'Nilgiri Estates Co.', domain: 'nilgiriestates', contactName: 'Kavya Raghavan', leadTimeDays: 7, reliability: 0.92, terms: 'Net 30', country: 'India' },
  { key: 'meadowgate', name: 'Deccan Staples Pvt. Ltd.', domain: 'deccanstaples', contactName: 'Suresh Patil', leadTimeDays: 10, reliability: 0.55, terms: 'Net 45', country: 'India' },
  { key: 'oakline', name: 'Mumbai Bakers Collective', domain: 'mumbaibakers', contactName: 'Farhan Shaikh', leadTimeDays: 3, reliability: 0.95, terms: 'Net 15', country: 'India' },
  { key: 'brightwell', name: 'Jaipur Craft House', domain: 'jaipurcraft', contactName: 'Meera Rathore', leadTimeDays: 21, reliability: 0.6, terms: 'Net 60', country: 'India' },
  { key: 'clearbrook', name: 'Kaveri Beverages', domain: 'kaveribev', contactName: 'Vikram Hegde', leadTimeDays: 8, reliability: 0.88, terms: 'Net 30', country: 'India' },
  { key: 'pureleaf', name: 'Ayur Botanicals', domain: 'ayurbotanicals', contactName: 'Lakshmi Menon', leadTimeDays: 14, reliability: 0.8, terms: 'Net 30', country: 'India' },
  { key: 'harbor', name: 'Ganga Household Supplies', domain: 'gangahousehold', contactName: 'Aditya Verma', leadTimeDays: 12, reliability: 0.9, terms: 'Net 30', country: 'India' },
];

interface ProductSpec {
  name: string;
  price: number; // INR
  marginPct: number;
  popularity: number; // relative daily demand weight
  trend: number; // annualised-ish log trend; negative = declining
  cover: 'out' | 'low' | 'healthy' | 'overstock';
}

const CATALOG: { key: string; name: string; supplier: string; products: ProductSpec[] }[] = [
  {
    key: 'coffee', name: 'Tea & Coffee', supplier: 'highland',
    products: [
      { name: 'Nilgiri Orange Pekoe Tea 500g', price: 420, marginPct: 0.42, popularity: 7, trend: 0.6, cover: 'low' },
      { name: 'Assam CTC Masala Chai 1kg', price: 560, marginPct: 0.45, popularity: 12, trend: 0.2, cover: 'healthy' },
      { name: 'Darjeeling First Flush 100g', price: 650, marginPct: 0.4, popularity: 4, trend: -1.3, cover: 'healthy' },
      { name: 'Filter Coffee Powder 500g', price: 380, marginPct: 0.48, popularity: 5, trend: -1.6, cover: 'overstock' },
      { name: 'Coorg Arabica Beans 250g', price: 450, marginPct: 0.5, popularity: 4, trend: 0.1, cover: 'healthy' },
      { name: 'Kashmiri Kahwa 50g', price: 320, marginPct: 0.52, popularity: 3, trend: 1.1, cover: 'out' },
    ],
  },
  {
    key: 'pantry', name: 'Staples', supplier: 'meadowgate',
    products: [
      { name: 'Cold-Pressed Groundnut Oil 1L', price: 290, marginPct: 0.3, popularity: 9, trend: 0.1, cover: 'healthy' },
      { name: 'Basmati Rice 5kg', price: 780, marginPct: 0.22, popularity: 14, trend: 0.3, cover: 'low' },
      { name: 'Wild Forest Honey 500g', price: 399, marginPct: 0.38, popularity: 6, trend: 0, cover: 'healthy' },
      { name: 'Toor Dal 1kg', price: 185, marginPct: 0.2, popularity: 11, trend: 0.2, cover: 'healthy' },
      { name: 'Sona Masoori Rice 5kg', price: 520, marginPct: 0.22, popularity: 10, trend: 0, cover: 'out' },
      { name: 'Himalayan Pink Salt 1kg', price: 120, marginPct: 0.55, popularity: 3, trend: -1.2, cover: 'overstock' },
    ],
  },
  {
    key: 'bakery', name: 'Fresh Bakery', supplier: 'oakline',
    products: [
      { name: 'Whole Wheat Pav (6)', price: 45, marginPct: 0.4, popularity: 20, trend: 0.2, cover: 'healthy' },
      { name: 'Butter Khari 200g', price: 90, marginPct: 0.42, popularity: 15, trend: 0.4, cover: 'low' },
      { name: 'Multigrain Bread 400g', price: 65, marginPct: 0.38, popularity: 8, trend: -0.2, cover: 'healthy' },
      { name: 'Nankhatai Cookies 250g', price: 140, marginPct: 0.45, popularity: 9, trend: 0.5, cover: 'healthy' },
      { name: 'Millet Bread 400g', price: 95, marginPct: 0.36, popularity: 5, trend: 0.9, cover: 'healthy' },
      { name: 'Rusk Toast 300g', price: 75, marginPct: 0.44, popularity: 7, trend: 0, cover: 'healthy' },
    ],
  },
  {
    key: 'home', name: 'Home & Kitchen', supplier: 'brightwell',
    products: [
      { name: 'Brass Diya Set (4)', price: 899, marginPct: 0.55, popularity: 2, trend: 0.3, cover: 'healthy' },
      { name: 'Handloom Kitchen Towels (3)', price: 549, marginPct: 0.58, popularity: 3, trend: 0, cover: 'healthy' },
      { name: 'Blue Pottery Mug 350ml', price: 450, marginPct: 0.6, popularity: 4, trend: -1.4, cover: 'overstock' },
      { name: 'Sheesham Wood Chopping Board', price: 1299, marginPct: 0.52, popularity: 1.5, trend: 0.2, cover: 'healthy' },
      { name: 'Glass Storage Jar 1L', price: 299, marginPct: 0.5, popularity: 5, trend: 0.4, cover: 'low' },
      { name: 'Cast Iron Tawa 28cm', price: 1850, marginPct: 0.48, popularity: 1.2, trend: 0.1, cover: 'healthy' },
    ],
  },
  {
    key: 'care', name: 'Personal Care', supplier: 'pureleaf',
    products: [
      { name: 'Kumkumadi Face Oil 30ml', price: 695, marginPct: 0.6, popularity: 5, trend: 0.4, cover: 'healthy' },
      { name: 'Neem Tulsi Body Wash 400ml', price: 325, marginPct: 0.55, popularity: 6, trend: -0.3, cover: 'healthy' },
      { name: 'Bamboo Toothbrush (4 pack)', price: 240, marginPct: 0.62, popularity: 7, trend: 0.7, cover: 'low' },
      { name: 'Bhringraj Hair Oil 200ml', price: 380, marginPct: 0.58, popularity: 4, trend: 1.0, cover: 'healthy' },
      { name: 'Mineral Sunscreen SPF 50', price: 549, marginPct: 0.5, popularity: 3, trend: -1.8, cover: 'overstock' },
      { name: 'Sandalwood Soap (3)', price: 210, marginPct: 0.57, popularity: 4, trend: 0.2, cover: 'healthy' },
    ],
  },
  {
    key: 'snacks', name: 'Snacks', supplier: 'meadowgate',
    products: [
      { name: 'Masala Banana Chips 200g', price: 99, marginPct: 0.4, popularity: 16, trend: 0.1, cover: 'healthy' },
      { name: 'Dark Chocolate 70% 100g', price: 180, marginPct: 0.45, popularity: 13, trend: 0.3, cover: 'healthy' },
      { name: 'Roasted Almonds 200g', price: 320, marginPct: 0.37, popularity: 8, trend: 0, cover: 'low' },
      { name: 'Ragi Cookies 200g', price: 120, marginPct: 0.42, popularity: 9, trend: -1.1, cover: 'healthy' },
      { name: 'Methi Khakhra 200g', price: 110, marginPct: 0.4, popularity: 7, trend: 0.2, cover: 'healthy' },
      { name: 'Protein Bar Peanut (single)', price: 95, marginPct: 0.38, popularity: 10, trend: 0.8, cover: 'out' },
    ],
  },
  {
    key: 'beverages', name: 'Beverages', supplier: 'clearbrook',
    products: [
      { name: 'Packaged Mineral Water 1L', price: 25, marginPct: 0.5, popularity: 18, trend: 0.3, cover: 'healthy' },
      { name: 'Cold-Pressed Orange Juice 1L', price: 220, marginPct: 0.32, popularity: 9, trend: 0, cover: 'low' },
      { name: 'Ginger Kombucha 330ml', price: 160, marginPct: 0.46, popularity: 8, trend: 1.2, cover: 'healthy' },
      { name: 'Oat Milk Barista 1L', price: 299, marginPct: 0.34, popularity: 14, trend: 0.5, cover: 'healthy' },
      { name: 'Kokum Sherbet 750ml', price: 150, marginPct: 0.48, popularity: 5, trend: -1.5, cover: 'overstock' },
      { name: 'Jaljeera Soda 300ml', price: 40, marginPct: 0.5, popularity: 6, trend: -0.4, cover: 'healthy' },
    ],
  },
  {
    key: 'household', name: 'Household', supplier: 'harbor',
    products: [
      { name: 'Eco Laundry Liquid 1.5L', price: 399, marginPct: 0.4, popularity: 6, trend: 0.2, cover: 'healthy' },
      { name: 'Compostable Garbage Bags (30)', price: 249, marginPct: 0.45, popularity: 7, trend: 0.4, cover: 'healthy' },
      { name: 'Dishwash Gel Refill 1L', price: 189, marginPct: 0.42, popularity: 8, trend: 0.1, cover: 'low' },
      { name: 'Beeswax Food Wraps (3)', price: 599, marginPct: 0.55, popularity: 3, trend: -0.8, cover: 'healthy' },
      { name: 'Neem Floor Cleaner 1L', price: 199, marginPct: 0.48, popularity: 6, trend: 0, cover: 'healthy' },
      { name: 'Recycled Kitchen Towels (4)', price: 220, marginPct: 0.36, popularity: 11, trend: 0.1, cover: 'healthy' },
    ],
  },
];

const DOW_FACTOR = [1.15, 0.82, 0.86, 0.92, 1.0, 1.18, 1.38]; // Sun..Sat
const ORDERS_PER_DAY = 130;

interface ProductModel {
  product: Product;
  popularity: number;
  trend: number;
  cover: ProductSpec['cover'];
}

function buildCatalog(now: Date) {
  const created = addDays(startOfDayUTC(now), -SALES_HISTORY_DAYS - 30).toISOString();
  const suppliers: Supplier[] = SUPPLIERS.map((s) => ({
    id: seededUuid(`supplier-${s.key}`),
    name: s.name,
    contactName: s.contactName,
    email: `orders@${s.domain}.example`,
    phone: `+91 80 4${String(hash(s.key) % 1000).padStart(3, '0')} ${String(hash(s.name) % 10000).padStart(4, '0')}`,
    leadTimeDays: s.leadTimeDays,
    terms: s.terms,
    country: s.country,
    createdAt: created,
  }));
  const supplierIdByKey = new Map(SUPPLIERS.map((s, i) => [s.key, suppliers[i].id]));
  const categories: Category[] = CATALOG.map((c) => ({ id: seededUuid(`cat-${c.key}`), name: c.name }));
  const models: ProductModel[] = [];
  CATALOG.forEach((c, ci) => {
    c.products.forEach((p, pi) => {
      const cost = +(p.price * (1 - p.marginPct)).toFixed(2);
      models.push({
        popularity: p.popularity,
        trend: p.trend,
        cover: p.cover,
        product: {
          id: seededUuid(`product-${c.key}-${pi}`),
          sku: `SKU-RTM-${String(1001 + pi + ci * 100)}`,
          name: p.name,
          categoryId: categories[ci].id,
          supplierId: supplierIdByKey.get(c.supplier)!,
          unitCost: cost,
          unitPrice: p.price,
          stockOnHand: 0,
          status: 'active',
          createdAt: created,
          updatedAt: created,
        },
      });
    });
  });
  return { suppliers, categories, models };
}

function productWeight(m: ProductModel, dayMs: number): number {
  const t = (dayMs - TREND_EPOCH) / DAY_MS / 180;
  return m.popularity * Math.min(2.5, Math.max(0.25, Math.exp(m.trend * t)));
}

/** All orders for one UTC day. Depends only on the day, so history is stable over time. */
function ordersForDay(day: Date, models: ProductModel[]): Order[] {
  const r = mulberry32(hash(`orders-${dayKey(day)}-${SEED}`));
  const dow = day.getUTCDay();
  const growth = 1 + ((day.getTime() - TREND_EPOCH) / DAY_MS / 365) * 0.3;
  const count = Math.round(ORDERS_PER_DAY * DOW_FACTOR[dow] * growth * (0.88 + r() * 0.24));
  const weights = models.map((m) => productWeight(m, day.getTime()));
  const total = weights.reduce((s, w) => s + w, 0);
  const pick = () => {
    let x = r() * total;
    for (let i = 0; i < weights.length; i++) {
      x -= weights[i];
      if (x <= 0) return i;
    }
    return weights.length - 1;
  };
  const orders: Order[] = [];
  for (let n = 0; n < count; n++) {
    const lines = 1 + Math.floor(r() * r() * 5);
    const items = new Map<number, number>();
    for (let l = 0; l < lines; l++) {
      const i = pick();
      items.set(i, (items.get(i) ?? 0) + (r() < 0.8 ? 1 : 2));
    }
    // Store hours 09:00–22:00 IST (03:30–16:30 UTC, so a trading day never crosses a UTC date),
    // skewed to lunchtime and the evening rush.
    const minute = Math.floor(3.5 * 60 + (r() < 0.45 ? r() * 330 : 330 + r() * 450));
    const placed = new Date(day.getTime() + minute * 60_000);
    const key = `${dayKey(day)}-${n}`;
    orders.push({
      id: seededUuid(`order-${key}`),
      orderNumber: `NM-${dayKey(day).replaceAll('-', '').slice(2)}-${String(n + 1).padStart(3, '0')}`,
      placedAt: placed.toISOString(),
      channel: r() < 0.35 ? 'online' : 'store',
      items: [...items.entries()].map(([i, quantity]) => ({
        productId: models[i].product.id,
        quantity,
        unitPrice: models[i].product.unitPrice,
        unitCost: models[i].product.unitCost,
      })),
    });
  }
  return orders.sort((a, b) => a.placedAt.localeCompare(b.placedAt));
}

/** Sales history up to `now`. Orders later today than `now` are not included. */
export function generateOrders(now: Date, days = SALES_HISTORY_DAYS): Order[] {
  const { models } = buildCatalog(now);
  const today = startOfDayUTC(now);
  const out: Order[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = addDays(today, -i);
    for (const o of ordersForDay(day, models)) if (o.placedAt <= now.toISOString()) out.push(o);
  }
  return out;
}

export interface MutableDataset {
  organization: Organization;
  profiles: Profile[];
  categories: Category[];
  suppliers: Supplier[];
  products: Product[];
  movements: StockMovement[];
  purchaseOrders: PurchaseOrder[];
  poEvents: PurchaseOrderEvent[];
  notifications: AppNotification[];
  counters: { po: number };
}

/** Builds the mutable tables (everything except sales) consistent with the sales history. */
export function generateDataset(now: Date, orders: Order[]): MutableDataset {
  const { suppliers, categories, models } = buildCatalog(now);
  const r = mulberry32(SEED);
  const today = startOfDayUTC(now);
  const iso = (d: Date) => d.toISOString();

  // Recent demand per product → stock levels with a deliberate mix of cover.
  const recentStart = addDays(today, -28).toISOString();
  const recent = new Map<string, number>();
  for (const o of orders) {
    if (o.placedAt < recentStart) continue;
    for (const it of o.items) recent.set(it.productId, (recent.get(it.productId) ?? 0) + it.quantity);
  }
  const leadBySupplier = new Map(suppliers.map((s) => [s.id, s.leadTimeDays]));
  const products = models.map((m) => {
    const daily = (recent.get(m.product.id) ?? 0) / 28;
    const lead = leadBySupplier.get(m.product.supplierId) ?? 10;
    const coverDays =
      m.cover === 'out' ? 0 : m.cover === 'low' ? lead * (0.25 + r() * 0.5) : m.cover === 'overstock' ? 150 + r() * 120 : lead + 22 + r() * 35;
    return { ...m.product, stockOnHand: Math.max(0, Math.round(daily * coverDays)) };
  });

  const actor = DEMO_PROFILES[1].fullName;
  const purchaseOrders: PurchaseOrder[] = [];
  const poEvents: PurchaseOrderEvent[] = [];
  let poCounter = 1040;

  const pushPo = (supplierIdx: number, createdDaysAgo: number, status: PurchaseOrderStatus, opts: { late?: boolean; partial?: boolean } = {}) => {
    const spec = SUPPLIERS[supplierIdx];
    const sup = suppliers[supplierIdx];
    const supplierProducts = products.filter((p) => p.supplierId === sup.id);
    const lineCount = 2 + Math.floor(r() * 3);
    const chosen = [...supplierProducts].sort(() => r() - 0.5).slice(0, lineCount);
    const created = new Date(today.getTime() - createdDaysAgo * DAY_MS + 9 * 3600_000);
    const submitted = new Date(created.getTime() + 3 * 3600_000);
    const confirmed = new Date(submitted.getTime() + DAY_MS);
    const expected = new Date(submitted.getTime() + spec.leadTimeDays * DAY_MS);
    const lateDays = opts.late ? 2 + Math.floor(r() * 6) : 0;
    const received = new Date(expected.getTime() + (lateDays - (opts.late ? 0 : Math.floor(r() * 2))) * DAY_MS);
    const order = ['draft', 'submitted', 'confirmed', 'partially_received', 'received', 'closed'];
    const reached = (s: string) => order.indexOf(status) >= order.indexOf(s);
    const id = seededUuid(`po-${poCounter}`);
    const lines = chosen.map((p) => {
      const qty = Math.max(12, Math.round((recent.get(p.id) ?? 30) / 28 * (spec.leadTimeDays + 14) / 6) * 6);
      const rec = reached('received') ? qty : status === 'partially_received' ? Math.floor(qty / 2) : 0;
      return { productId: p.id, quantity: qty, receivedQuantity: rec, unitCost: p.unitCost };
    });
    const po: PurchaseOrder = {
      id,
      poNumber: `PO-${poCounter}`,
      supplierId: sup.id,
      status,
      lines,
      notes: '',
      createdAt: iso(created),
      submittedAt: reached('submitted') ? iso(submitted) : null,
      confirmedAt: reached('confirmed') ? iso(confirmed) : null,
      expectedAt: reached('submitted') ? iso(expected) : null,
      receivedAt: reached('received') ? iso(received) : null,
      closedAt: reached('closed') ? iso(new Date(received.getTime() + DAY_MS)) : null,
      createdBy: actor,
    };
    purchaseOrders.push(po);
    const steps: [PurchaseOrderStatus, string | null][] = [
      ['draft', po.createdAt],
      ['submitted', po.submittedAt],
      ['confirmed', po.confirmedAt],
      ['partially_received', status === 'partially_received' ? iso(new Date(Math.min(expected.getTime() + DAY_MS, now.getTime() - 3600_000))) : null],
      ['received', po.receivedAt],
      ['closed', po.closedAt],
    ];
    let prev: PurchaseOrderStatus | null = null;
    steps.forEach(([s, at], i) => {
      if (!at) return;
      poEvents.push({ id: seededUuid(`poe-${poCounter}-${i}`), poId: id, fromStatus: prev, toStatus: s, actorName: actor, note: '', createdAt: at });
      prev = s;
    });
    poCounter++;
  };

  // History: closed orders across the last ~5 months, on-time per supplier reliability.
  SUPPLIERS.forEach((s, i) => {
    for (let k = 0; k < 5; k++) {
      const ago = 150 - k * 26 - Math.floor(r() * 8) - s.leadTimeDays;
      pushPo(i, Math.max(s.leadTimeDays + 5, ago), 'closed', { late: r() > s.reliability });
    }
  });
  purchaseOrders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  // Open pipeline: one at every workflow stage, plus overdue orders from the less reliable suppliers.
  pushPo(1, 16, 'confirmed', { late: true }); // Deccan Staples, overdue
  pushPo(3, 26, 'submitted', { late: true }); // Jaipur Craft House, overdue
  pushPo(4, 4, 'confirmed');
  pushPo(5, 16, 'partially_received');
  pushPo(6, 2, 'submitted');
  pushPo(0, 9, 'received');
  pushPo(2, 0, 'draft');

  const movements: StockMovement[] = [];
  const adjustReasons = [
    { reason: 'count' as const, note: 'Weekly cycle count' },
    { reason: 'damage' as const, note: 'Damaged in back room' },
    { reason: 'return' as const, note: 'Customer return, resaleable' },
  ];
  products.slice(0, 12).forEach((p, i) => {
    const a = adjustReasons[i % 3];
    const delta = a.reason === 'damage' ? -(1 + Math.floor(r() * 3)) : a.reason === 'return' ? 1 : Math.round((r() - 0.5) * 6) || 1;
    movements.push({
      id: seededUuid(`mv-${i}`),
      productId: p.id,
      delta,
      resultingQuantity: p.stockOnHand,
      reason: a.reason,
      note: a.note,
      actorName: actor,
      createdAt: iso(new Date(now.getTime() - (i + 1) * 7 * 3600_000)),
    });
  });

  const notifications: AppNotification[] = [];
  const outs = products.filter((p) => p.stockOnHand === 0);
  outs.forEach((p, i) =>
    notifications.push({
      id: seededUuid(`ntf-out-${i}`),
      severity: 'critical',
      title: `${p.name} is out of stock`,
      body: `${p.sku} has no units on hand. Review the reorder recommendation to avoid further lost sales.`,
      href: `/app/inventory?product=${p.id}`,
      actionLabel: 'Review product',
      readAt: null,
      createdAt: iso(new Date(now.getTime() - (i + 1) * 95 * 60_000)),
    }),
  );
  const overdue = purchaseOrders.filter((po) => po.expectedAt && !po.receivedAt && po.status !== 'draft' && new Date(po.expectedAt).getTime() + DAY_MS < now.getTime());
  overdue.forEach((po, i) => {
    const sup = suppliers.find((s) => s.id === po.supplierId)!;
    notifications.push({
      id: seededUuid(`ntf-late-${i}`),
      severity: 'warning',
      title: `${po.poNumber} from ${sup.name} is overdue`,
      body: `Expected ${dayKey(po.expectedAt!)}. Contact ${sup.contactName} to confirm a new delivery date.`,
      href: `/app/procurement?po=${po.id}`,
      actionLabel: 'Open purchase order',
      readAt: null,
      createdAt: iso(new Date(now.getTime() - (i + 3) * 3600_000)),
    });
  });
  notifications.push({
    id: seededUuid('ntf-weekly'),
    severity: 'info',
    title: 'Weekly sales summary is ready',
    body: 'Last week’s revenue, margin and top products are available in Reports.',
    href: '/app/reports',
    actionLabel: 'View reports',
    readAt: iso(new Date(now.getTime() - 20 * 3600_000)),
    createdAt: iso(new Date(now.getTime() - 26 * 3600_000)),
  });

  return {
    organization: ORGANIZATION,
    profiles: DEMO_PROFILES,
    categories,
    suppliers,
    products,
    movements,
    purchaseOrders,
    poEvents,
    notifications: notifications.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    counters: { po: poCounter },
  };
}
