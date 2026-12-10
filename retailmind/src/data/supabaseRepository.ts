import type { SupabaseClient } from '@supabase/supabase-js';
import { assertCan } from '../domain/permissions.ts';
import type {
  AppNotification,
  Category,
  Order,
  Organization,
  Product,
  ProductInput,
  Profile,
  PurchaseOrder,
  PurchaseOrderEvent,
  PurchaseOrderInput,
  Role,
  StockAdjustmentInput,
  StockMovement,
  Supplier,
  SupplierInput,
  TransitionInput,
} from '../domain/types.ts';
import { ValidationError, type Repository, type SignInInput } from './repository.ts';

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>;

const toProfile = (r: Row): Profile => ({ id: r.id, orgId: r.org_id, fullName: r.full_name, email: r.email, role: r.role });
const toSupplier = (r: Row): Supplier => ({
  id: r.id, name: r.name, contactName: r.contact_name, email: r.email, phone: r.phone,
  leadTimeDays: r.lead_time_days, terms: r.terms, country: r.country, createdAt: r.created_at,
});
const toProduct = (r: Row): Product => ({
  id: r.id, sku: r.sku, name: r.name, categoryId: r.category_id, supplierId: r.supplier_id,
  unitCost: Number(r.unit_cost), unitPrice: Number(r.unit_price), stockOnHand: r.stock_on_hand,
  status: r.status, createdAt: r.created_at, updatedAt: r.updated_at,
});
const toMovement = (r: Row): StockMovement => ({
  id: r.id, productId: r.product_id, delta: r.delta, resultingQuantity: r.resulting_quantity,
  reason: r.reason, note: r.note, actorName: r.actor_name, createdAt: r.created_at,
});
const toPo = (r: Row): PurchaseOrder => ({
  id: r.id, poNumber: r.po_number, supplierId: r.supplier_id, status: r.status, notes: r.notes,
  createdAt: r.created_at, submittedAt: r.submitted_at, confirmedAt: r.confirmed_at, expectedAt: r.expected_at,
  receivedAt: r.received_at, closedAt: r.closed_at, createdBy: r.created_by,
  lines: (r.purchase_order_lines ?? []).map((l: Row) => ({
    productId: l.product_id, quantity: l.quantity, receivedQuantity: l.received_quantity, unitCost: Number(l.unit_cost),
  })),
});
const toNotification = (r: Row): AppNotification => ({
  id: r.id, severity: r.severity, title: r.title, body: r.body, href: r.href, actionLabel: r.action_label,
  readAt: r.read_at, createdAt: r.created_at,
});

function check<T = any>(res: { data: T | null; error: { message: string; code?: string } | null }): NonNullable<T> {
  if (res.error) {
    const msg = res.error.message || 'Something went wrong talking to the database. Try again.';
    throw res.error.code === '22023' || res.error.code === '23505' ? new ValidationError(msg) : new Error(msg);
  }
  return res.data as NonNullable<T>;
}

const PO_SELECT = '*, purchase_order_lines(product_id, quantity, received_quantity, unit_cost)';

/**
 * Supabase adapter. Reads go through RLS-protected tables; guarded writes go
 * through SECURITY DEFINER functions (supabase/migrations/0003_functions.sql).
 * The client-side assertCan() calls only give faster, friendlier errors.
 * Also imported by the assistant edge function with a per-request client.
 */
export class SupabaseRepository implements Repository {
  readonly mode = 'supabase' as const;
  private profile: Profile | null = null;

  constructor(private sb: SupabaseClient) {}

  private async me(): Promise<Profile> {
    if (this.profile) return this.profile;
    const s = await this.getSession();
    if (!s) throw new Error('Your session has ended. Sign in again to continue.');
    return s;
  }

  async getSession() {
    const { data } = await this.sb.auth.getUser();
    if (!data.user) {
      this.profile = null;
      return null;
    }
    const row = check(await this.sb.from('profiles').select('*').eq('id', data.user.id).maybeSingle());
    this.profile = row ? toProfile(row) : null;
    return this.profile;
  }

  async signIn(input: SignInInput) {
    if (input.kind !== 'password') throw new ValidationError('Sign in with your email and password.');
    const { error } = await this.sb.auth.signInWithPassword({ email: input.email, password: input.password });
    if (error) throw new ValidationError('That email and password don’t match an account. Check them and try again.');
    const p = await this.getSession();
    if (!p) throw new Error('Your account isn’t linked to a workspace yet. Ask an admin to invite you.');
    return p;
  }

  async signOut() {
    this.profile = null;
    await this.sb.auth.signOut();
  }

  demoProfiles() {
    return [];
  }

  async getOrganization(): Promise<Organization> {
    const me = await this.me();
    return check(await this.sb.from('organizations').select('id, name').eq('id', me.orgId).single());
  }

  async listTeam() {
    return check(await this.sb.from('profiles').select('*').order('full_name')).map(toProfile);
  }

  async updateMemberRole(profileId: string, role: Role) {
    assertCan((await this.me()).role, 'settings:manage');
    return toProfile(check(await this.sb.from('profiles').update({ role }).eq('id', profileId).select().single()));
  }

  async listCategories(): Promise<Category[]> {
    return check(await this.sb.from('categories').select('id, name').order('name'));
  }

  async listSuppliers() {
    return check(await this.sb.from('suppliers').select('*').order('name')).map(toSupplier);
  }

  private supplierRow(i: SupplierInput) {
    return { name: i.name.trim(), contact_name: i.contactName, email: i.email, phone: i.phone, lead_time_days: i.leadTimeDays, terms: i.terms, country: i.country };
  }

  async createSupplier(input: SupplierInput) {
    const me = await this.me();
    assertCan(me.role, 'supplier:write');
    return toSupplier(check(await this.sb.from('suppliers').insert({ ...this.supplierRow(input), org_id: me.orgId }).select().single()));
  }

  async updateSupplier(id: string, input: SupplierInput) {
    assertCan((await this.me()).role, 'supplier:write');
    return toSupplier(check(await this.sb.from('suppliers').update(this.supplierRow(input)).eq('id', id).select().single()));
  }

  async listProducts() {
    return check(await this.sb.from('products').select('*').order('name')).map(toProduct);
  }

  async createProduct(input: ProductInput) {
    const me = await this.me();
    assertCan(me.role, 'product:write');
    const row = check<Row>(
      await this.sb.from('products').insert({
        org_id: me.orgId, sku: input.sku.trim().toUpperCase(), name: input.name.trim(), category_id: input.categoryId,
        supplier_id: input.supplierId, unit_cost: input.unitCost, unit_price: input.unitPrice, stock_on_hand: 0,
      }).select().single(),
    );
    if (input.stockOnHand > 0) {
      await this.adjustStock({ productId: row.id, delta: input.stockOnHand, reason: 'count', note: 'Opening stock' });
      return { ...toProduct(row), stockOnHand: input.stockOnHand };
    }
    return toProduct(row);
  }

  async updateProduct(id: string, input: Omit<ProductInput, 'stockOnHand'>) {
    assertCan((await this.me()).role, 'product:write');
    return toProduct(check(await this.sb.from('products').update({
      sku: input.sku.trim().toUpperCase(), name: input.name.trim(), category_id: input.categoryId, supplier_id: input.supplierId,
      unit_cost: input.unitCost, unit_price: input.unitPrice, updated_at: new Date().toISOString(),
    }).eq('id', id).select().single()));
  }

  async setProductStatus(id: string, status: Product['status']) {
    assertCan((await this.me()).role, 'product:archive');
    return toProduct(check(await this.sb.from('products').update({ status }).eq('id', id).select().single()));
  }

  async adjustStock(input: StockAdjustmentInput) {
    assertCan((await this.me()).role, 'inventory:adjust');
    const mv = check(await this.sb.rpc('adjust_stock', { p_product_id: input.productId, p_delta: input.delta, p_reason: input.reason, p_note: input.note }));
    const product = toProduct(check(await this.sb.from('products').select('*').eq('id', input.productId).single()));
    return { product, movement: toMovement(mv as Row) };
  }

  async listMovements(productId?: string) {
    let q = this.sb.from('stock_movements').select('*').order('created_at', { ascending: false }).limit(200);
    if (productId) q = q.eq('product_id', productId);
    return check(await q).map(toMovement);
  }

  async listOrders(since: Date): Promise<Order[]> {
    const pageSize = 1000;
    const out: Order[] = [];
    for (let from = 0; ; from += pageSize) {
      const rows = check(
        await this.sb.from('orders')
          .select('id, order_number, placed_at, channel, order_items(product_id, quantity, unit_price, unit_cost)')
          .gte('placed_at', since.toISOString())
          .order('placed_at')
          .range(from, from + pageSize - 1),
      ) as Row[];
      for (const r of rows) {
        out.push({
          id: r.id, orderNumber: r.order_number, placedAt: r.placed_at, channel: r.channel,
          items: r.order_items.map((i: Row) => ({ productId: i.product_id, quantity: i.quantity, unitPrice: Number(i.unit_price), unitCost: Number(i.unit_cost) })),
        });
      }
      if (rows.length < pageSize) break;
    }
    return out;
  }

  async listPurchaseOrders() {
    return check(await this.sb.from('purchase_orders').select(PO_SELECT).order('created_at', { ascending: false })).map(toPo);
  }

  async listPoEvents(poId: string): Promise<PurchaseOrderEvent[]> {
    return check(await this.sb.from('po_events').select('*').eq('po_id', poId).order('created_at')).map((r: Row) => ({
      id: r.id, poId: r.po_id, fromStatus: r.from_status, toStatus: r.to_status, actorName: r.actor_name, note: r.note, createdAt: r.created_at,
    }));
  }

  private async getPo(id: string) {
    return toPo(check(await this.sb.from('purchase_orders').select(PO_SELECT).eq('id', id).single()));
  }

  async createPurchaseOrder(input: PurchaseOrderInput) {
    assertCan((await this.me()).role, 'po:create');
    const po = check(await this.sb.rpc('create_purchase_order', { p_supplier_id: input.supplierId, p_lines: input.lines.filter((l) => l.quantity > 0), p_notes: input.notes })) as Row;
    return this.getPo(po.id);
  }

  async transitionPurchaseOrder(input: TransitionInput) {
    assertCan((await this.me()).role, 'po:transition');
    check(await this.sb.rpc('transition_purchase_order', { p_po_id: input.poId, p_to: input.to, p_received: input.received ?? {}, p_note: input.note ?? '' }));
    return this.getPo(input.poId);
  }

  async listNotifications() {
    return check(await this.sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(100)).map(toNotification);
  }

  async markNotificationRead(id: string, read: boolean) {
    check(await this.sb.from('notifications').update({ read_at: read ? new Date().toISOString() : null }).eq('id', id));
  }

  async markAllNotificationsRead() {
    check(await this.sb.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null));
  }

  async askAssistant(question: string): Promise<unknown> {
    const { data, error } = await this.sb.functions.invoke('assistant', { body: { question } });
    if (error) throw new Error('The assistant service didn’t respond. Try again in a moment.');
    return data;
  }

  async resetDemo() {
    throw new ValidationError('Resetting data is only available in the demo workspace.');
  }
}
