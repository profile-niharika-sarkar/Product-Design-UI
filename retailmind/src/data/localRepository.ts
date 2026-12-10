import { assertCan } from '../domain/permissions.ts';
import { applyReceipt, canTransition, STATUS_LABELS } from '../domain/procurement.ts';
import { addDays, DAY_MS } from '../domain/dates.ts';
import type {
  AppNotification,
  Order,
  Product,
  ProductInput,
  Profile,
  PurchaseOrder,
  PurchaseOrderInput,
  Role,
  StockAdjustmentInput,
  SupplierInput,
  TransitionInput,
} from '../domain/types.ts';
import { NotFoundError, ValidationError, type Repository, type SignInInput } from './repository.ts';
import { DEMO_PROFILES, generateDataset, generateOrders, type MutableDataset } from './seed.ts';

const STORAGE_KEY = 'retailmind.demo.v1';
const SCHEMA_VERSION = 4; // 4: Navrang Market (INR) dataset

interface Stored {
  version: number;
  data: MutableDataset;
  sessionProfileId: string | null;
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function memoryStore(): KeyValueStore {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

function uid(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
}

const clone = <T,>(v: T): T => structuredClone(v);

/**
 * Demo workspace adapter. Sales history is generated deterministically per day
 * (so it is stable and keeps growing as days pass); every other table lives in
 * localStorage and every write is validated, permission-checked and persisted
 * before the promise resolves.
 */
export class LocalRepository implements Repository {
  readonly mode = 'demo' as const;
  private state: Stored;
  private orderCache: { key: string; orders: Order[] } | null = null;

  constructor(
    private store: KeyValueStore = typeof localStorage !== 'undefined' ? localStorage : memoryStore(),
    private clock: () => Date = () => new Date(),
    private latencyMs = 0,
  ) {
    this.state = this.load();
  }

  private load(): Stored {
    try {
      const raw = this.store.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Stored;
        if (parsed.version === SCHEMA_VERSION) return parsed;
      }
    } catch {
      // Corrupt storage: fall through and reseed.
    }
    return this.fresh(null);
  }

  private fresh(sessionProfileId: string | null): Stored {
    const now = this.clock();
    const data = generateDataset(now, generateOrders(now));
    const s: Stored = { version: SCHEMA_VERSION, data, sessionProfileId };
    this.persist(s);
    return s;
  }

  private persist(s: Stored = this.state) {
    try {
      this.store.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {
      throw new Error('Your browser storage is full, so the change wasn’t saved. Clear site data or reset the demo in Settings.');
    }
  }

  private async tick() {
    if (this.latencyMs > 0) await new Promise((r) => setTimeout(r, this.latencyMs));
  }

  /** Runs a mutation on a copy and commits only if it completes. */
  private async commit<T>(fn: (d: MutableDataset) => T): Promise<T> {
    await this.tick();
    const draft = clone(this.state.data);
    const result = fn(draft);
    const next = { ...this.state, data: draft };
    this.persist(next);
    this.state = next;
    return clone(result);
  }

  private async read<T>(fn: (d: MutableDataset) => T): Promise<T> {
    await this.tick();
    this.me();
    return clone(fn(this.state.data));
  }

  private me(): Profile {
    const p = this.state.data.profiles.find((x) => x.id === this.state.sessionProfileId);
    if (!p) throw new Error('Your session has ended. Sign in again to continue.');
    return p;
  }

  private notify(d: MutableDataset, n: Omit<AppNotification, 'id' | 'createdAt' | 'readAt'>) {
    d.notifications.unshift({ ...n, id: uid(), createdAt: this.clock().toISOString(), readAt: null });
  }

  // ---- Auth ----

  async getSession() {
    await this.tick();
    return clone(this.state.data.profiles.find((p) => p.id === this.state.sessionProfileId) ?? null);
  }

  async signIn(input: SignInInput) {
    await this.tick();
    if (input.kind !== 'demo') throw new ValidationError('The demo workspace signs in with a sample profile. Choose one to continue.');
    const p = this.state.data.profiles.find((x) => x.id === input.profileId);
    if (!p) throw new NotFoundError('That profile');
    this.state = { ...this.state, sessionProfileId: p.id };
    this.persist();
    return clone(p);
  }

  async signOut() {
    this.state = { ...this.state, sessionProfileId: null };
    this.persist();
  }

  demoProfiles() {
    return clone(this.state.data.profiles.length ? this.state.data.profiles : DEMO_PROFILES);
  }

  // ---- Organisation ----

  getOrganization() {
    return this.read((d) => d.organization);
  }

  listTeam() {
    return this.read((d) => d.profiles);
  }

  async updateMemberRole(profileId: string, role: Role) {
    assertCan(this.me().role, 'settings:manage');
    return this.commit((d) => {
      const p = d.profiles.find((x) => x.id === profileId);
      if (!p) throw new NotFoundError('That team member');
      if (p.role === 'admin' && role !== 'admin' && d.profiles.filter((x) => x.role === 'admin').length === 1) {
        throw new ValidationError('A workspace needs at least one admin. Make someone else an admin first.');
      }
      p.role = role;
      return p;
    });
  }

  // ---- Catalogue ----

  listCategories() {
    return this.read((d) => d.categories);
  }

  listSuppliers() {
    return this.read((d) => d.suppliers);
  }

  async createSupplier(input: SupplierInput) {
    assertCan(this.me().role, 'supplier:write');
    return this.commit((d) => {
      if (d.suppliers.some((s) => s.name.toLowerCase() === input.name.trim().toLowerCase())) {
        throw new ValidationError('A supplier with this name already exists.');
      }
      const s = { ...input, name: input.name.trim(), id: uid(), createdAt: this.clock().toISOString() };
      d.suppliers.push(s);
      return s;
    });
  }

  async updateSupplier(id: string, input: SupplierInput) {
    assertCan(this.me().role, 'supplier:write');
    return this.commit((d) => {
      const s = d.suppliers.find((x) => x.id === id);
      if (!s) throw new NotFoundError('That supplier');
      Object.assign(s, input);
      return s;
    });
  }

  listProducts() {
    return this.read((d) => d.products);
  }

  private validateProduct(d: MutableDataset, input: Omit<ProductInput, 'stockOnHand'>, id?: string) {
    if (d.products.some((p) => p.sku.toLowerCase() === input.sku.trim().toLowerCase() && p.id !== id)) {
      throw new ValidationError(`SKU ${input.sku} is already in use. Use a unique SKU.`);
    }
    if (!d.categories.some((c) => c.id === input.categoryId)) throw new NotFoundError('That category');
    if (!d.suppliers.some((s) => s.id === input.supplierId)) throw new NotFoundError('That supplier');
    if (input.unitPrice < input.unitCost) {
      // Allowed (clearance pricing), but never negative.
      if (input.unitPrice < 0) throw new ValidationError('Price can’t be negative.');
    }
  }

  async createProduct(input: ProductInput) {
    assertCan(this.me().role, 'product:write');
    const actor = this.me().fullName;
    return this.commit((d) => {
      this.validateProduct(d, input);
      const now = this.clock().toISOString();
      const p: Product = { ...input, sku: input.sku.trim().toUpperCase(), name: input.name.trim(), id: uid(), status: 'active', createdAt: now, updatedAt: now };
      d.products.push(p);
      if (input.stockOnHand > 0) {
        d.movements.unshift({ id: uid(), productId: p.id, delta: input.stockOnHand, resultingQuantity: input.stockOnHand, reason: 'count', note: 'Opening stock', actorName: actor, createdAt: now });
      }
      return p;
    });
  }

  async updateProduct(id: string, input: Omit<ProductInput, 'stockOnHand'>) {
    assertCan(this.me().role, 'product:write');
    return this.commit((d) => {
      const p = d.products.find((x) => x.id === id);
      if (!p) throw new NotFoundError('That product');
      this.validateProduct(d, input, id);
      Object.assign(p, { ...input, sku: input.sku.trim().toUpperCase(), name: input.name.trim(), updatedAt: this.clock().toISOString() });
      return p;
    });
  }

  async setProductStatus(id: string, status: Product['status']) {
    assertCan(this.me().role, 'product:archive');
    return this.commit((d) => {
      const p = d.products.find((x) => x.id === id);
      if (!p) throw new NotFoundError('That product');
      p.status = status;
      p.updatedAt = this.clock().toISOString();
      return p;
    });
  }

  async adjustStock(input: StockAdjustmentInput) {
    assertCan(this.me().role, 'inventory:adjust');
    const actor = this.me().fullName;
    return this.commit((d) => {
      const p = d.products.find((x) => x.id === input.productId);
      if (!p) throw new NotFoundError('That product');
      if (!Number.isInteger(input.delta) || input.delta === 0) throw new ValidationError('Enter a whole-number change other than zero.');
      const next = p.stockOnHand + input.delta;
      if (next < 0) throw new ValidationError(`Only ${p.stockOnHand} units are on hand, so you can remove at most ${p.stockOnHand}.`);
      const now = this.clock().toISOString();
      p.stockOnHand = next;
      p.updatedAt = now;
      const movement = { id: uid(), productId: p.id, delta: input.delta, resultingQuantity: next, reason: input.reason, note: input.note.trim(), actorName: actor, createdAt: now };
      d.movements.unshift(movement);
      if (next === 0) {
        this.notify(d, {
          severity: 'critical',
          title: `${p.name} is out of stock`,
          body: `${p.sku} reached zero after a stock ${input.reason} by ${actor}.`,
          href: `/app/inventory?product=${p.id}`,
          actionLabel: 'Review product',
        });
      }
      return { product: p, movement };
    });
  }

  listMovements(productId?: string) {
    return this.read((d) => (productId ? d.movements.filter((m) => m.productId === productId) : d.movements));
  }

  // ---- Sales ----

  async listOrders(since: Date) {
    await this.tick();
    this.me();
    const now = this.clock();
    const key = now.toISOString().slice(0, 16); // refresh at most once a minute
    if (this.orderCache?.key !== key) this.orderCache = { key, orders: generateOrders(now) };
    const s = since.toISOString();
    return this.orderCache.orders.filter((o) => o.placedAt >= s);
  }

  // ---- Procurement ----

  listPurchaseOrders() {
    return this.read((d) => [...d.purchaseOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  }

  listPoEvents(poId: string) {
    return this.read((d) => d.poEvents.filter((e) => e.poId === poId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
  }

  async createPurchaseOrder(input: PurchaseOrderInput) {
    assertCan(this.me().role, 'po:create');
    const actor = this.me().fullName;
    return this.commit((d) => {
      if (!d.suppliers.some((s) => s.id === input.supplierId)) throw new NotFoundError('That supplier');
      const lines = input.lines.filter((l) => l.quantity > 0);
      if (!lines.length) throw new ValidationError('Add at least one line with a quantity above zero.');
      for (const l of lines) {
        const p = d.products.find((x) => x.id === l.productId);
        if (!p) throw new NotFoundError('A product on this order');
        if (p.supplierId !== input.supplierId) throw new ValidationError(`${p.name} isn’t supplied by this supplier.`);
        if (!Number.isInteger(l.quantity)) throw new ValidationError('Quantities must be whole numbers.');
      }
      const now = this.clock().toISOString();
      const po: PurchaseOrder = {
        id: uid(),
        poNumber: `PO-${d.counters.po++}`,
        supplierId: input.supplierId,
        status: 'draft',
        lines: lines.map((l) => ({ ...l, receivedQuantity: 0 })),
        notes: input.notes.trim(),
        createdAt: now,
        submittedAt: null,
        confirmedAt: null,
        expectedAt: null,
        receivedAt: null,
        closedAt: null,
        createdBy: actor,
      };
      d.purchaseOrders.push(po);
      d.poEvents.push({ id: uid(), poId: po.id, fromStatus: null, toStatus: 'draft', actorName: actor, note: po.notes, createdAt: now });
      return po;
    });
  }

  async transitionPurchaseOrder(input: TransitionInput) {
    assertCan(this.me().role, 'po:transition');
    const actor = this.me().fullName;
    return this.commit((d) => {
      const po = d.purchaseOrders.find((x) => x.id === input.poId);
      if (!po) throw new NotFoundError('That purchase order');
      const from = po.status;
      let to = input.to;
      const now = this.clock();
      const iso = now.toISOString();
      if (to === 'partially_received' || to === 'received') {
        if (!canTransition(from, 'partially_received') && !canTransition(from, 'received')) {
          throw new ValidationError(`A ${STATUS_LABELS[from].toLowerCase()} order can’t be received.`);
        }
        const result = applyReceipt(po, input.received ?? {});
        // Stock moves with the receipt, in the same commit.
        for (const line of result.lines) {
          const prev = po.lines.find((l) => l.productId === line.productId)!;
          const qty = line.receivedQuantity - prev.receivedQuantity;
          if (qty <= 0) continue;
          const p = d.products.find((x) => x.id === line.productId);
          if (!p) continue;
          p.stockOnHand += qty;
          p.updatedAt = iso;
          d.movements.unshift({ id: uid(), productId: p.id, delta: qty, resultingQuantity: p.stockOnHand, reason: 'receipt', note: `Received on ${po.poNumber}`, actorName: actor, createdAt: iso });
        }
        po.lines = result.lines;
        to = result.status;
        if (to === 'received') po.receivedAt = iso;
      } else {
        if (!canTransition(from, to)) {
          throw new ValidationError(`You can’t move an order from ${STATUS_LABELS[from]} to ${STATUS_LABELS[to]}.`);
        }
        if (to === 'submitted') {
          po.submittedAt = iso;
          const lead = d.suppliers.find((s) => s.id === po.supplierId)?.leadTimeDays ?? 14;
          po.expectedAt = addDays(now, lead).toISOString();
        }
        if (to === 'confirmed') po.confirmedAt = iso;
        if (to === 'closed') po.closedAt = iso;
      }
      po.status = to;
      d.poEvents.push({ id: uid(), poId: po.id, fromStatus: from, toStatus: to, actorName: actor, note: input.note?.trim() ?? '', createdAt: iso });
      if (to === 'received') {
        const late = po.expectedAt && now.getTime() > new Date(po.expectedAt).getTime() + DAY_MS;
        this.notify(d, {
          severity: 'success',
          title: `${po.poNumber} fully received`,
          body: `Stock was added for ${po.lines.length} product${po.lines.length === 1 ? '' : 's'}${late ? '. The delivery arrived after its expected date.' : '.'}`,
          href: `/app/procurement?po=${po.id}`,
          actionLabel: 'Open purchase order',
        });
      }
      return po;
    });
  }

  // ---- Notifications ----

  listNotifications() {
    return this.read((d) => d.notifications);
  }

  async markNotificationRead(id: string, read: boolean) {
    this.me();
    await this.commit((d) => {
      const n = d.notifications.find((x) => x.id === id);
      if (n) n.readAt = read ? this.clock().toISOString() : null;
    });
  }

  async markAllNotificationsRead() {
    this.me();
    await this.commit((d) => {
      const now = this.clock().toISOString();
      d.notifications.forEach((n) => (n.readAt ??= now));
    });
  }

  askAssistant(): null {
    return null;
  }

  async resetDemo() {
    this.orderCache = null;
    this.state = this.fresh(this.state.sessionProfileId);
  }
}
