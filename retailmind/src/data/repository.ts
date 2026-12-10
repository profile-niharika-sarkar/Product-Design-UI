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

export type DataMode = 'demo' | 'supabase';

export type SignInInput = { kind: 'demo'; profileId: string } | { kind: 'password'; email: string; password: string };

/**
 * The single data boundary of the app. Pages talk to TanStack Query hooks,
 * hooks talk to this interface, and one of two adapters implements it:
 *  - LocalRepository: a self-contained demo workspace persisted in the browser.
 *  - SupabaseRepository: Postgres + Auth, with RLS and RPC functions as the guard.
 * Both enforce the same permission matrix and procurement state machine.
 */
export interface Repository {
  readonly mode: DataMode;

  getSession(): Promise<Profile | null>;
  signIn(input: SignInInput): Promise<Profile>;
  signOut(): Promise<void>;
  /** Demo workspace only: the sample people you can sign in as. */
  demoProfiles(): Profile[];

  getOrganization(): Promise<Organization>;
  listTeam(): Promise<Profile[]>;
  updateMemberRole(profileId: string, role: Role): Promise<Profile>;

  listCategories(): Promise<Category[]>;
  listSuppliers(): Promise<Supplier[]>;
  createSupplier(input: SupplierInput): Promise<Supplier>;
  updateSupplier(id: string, input: SupplierInput): Promise<Supplier>;

  listProducts(): Promise<Product[]>;
  createProduct(input: ProductInput): Promise<Product>;
  updateProduct(id: string, input: Omit<ProductInput, 'stockOnHand'>): Promise<Product>;
  setProductStatus(id: string, status: Product['status']): Promise<Product>;
  adjustStock(input: StockAdjustmentInput): Promise<{ product: Product; movement: StockMovement }>;
  listMovements(productId?: string): Promise<StockMovement[]>;

  /** Orders placed on or after `since`. */
  listOrders(since: Date): Promise<Order[]>;

  listPurchaseOrders(): Promise<PurchaseOrder[]>;
  listPoEvents(poId: string): Promise<PurchaseOrderEvent[]>;
  createPurchaseOrder(input: PurchaseOrderInput): Promise<PurchaseOrder>;
  transitionPurchaseOrder(input: TransitionInput): Promise<PurchaseOrder>;

  listNotifications(): Promise<AppNotification[]>;
  markNotificationRead(id: string, read: boolean): Promise<void>;
  markAllNotificationsRead(): Promise<void>;

  /**
   * Server-side assistant (Supabase edge function). Returns null when the
   * adapter has no server: the app then runs the same grounded analyst locally.
   */
  askAssistant(question: string): Promise<unknown> | null;

  /** Demo workspace only: restore the original sample data. */
  resetDemo(): Promise<void>;
}

export class NotFoundError extends Error {
  constructor(what: string) {
    super(`${what} could not be found. It may have been removed; refresh and try again.`);
    this.name = 'NotFoundError';
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
