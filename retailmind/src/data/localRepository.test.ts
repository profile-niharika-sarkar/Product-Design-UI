import { LocalRepository, type KeyValueStore } from './localRepository.ts';
import { DEMO_PROFILES } from './seed.ts';

function mem(): KeyValueStore {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}
const fixed = () => new Date('2026-12-10T12:00:00Z');
const manager = DEMO_PROFILES.find((p) => p.role === 'manager')!;
const viewer = DEMO_PROFILES.find((p) => p.role === 'viewer')!;

describe('LocalRepository', () => {
  it('requires a session to read', async () => {
    const repo = new LocalRepository(mem(), fixed);
    await expect(repo.listProducts()).rejects.toThrow(/session/);
  });

  it('persists stock adjustments across instances and records a movement', async () => {
    const store = mem();
    const repo = new LocalRepository(store, fixed);
    await repo.signIn({ kind: 'demo', profileId: manager.id });
    const [p] = await repo.listProducts();
    const { product } = await repo.adjustStock({ productId: p.id, delta: 7, reason: 'count', note: 'test' });
    expect(product.stockOnHand).toBe(p.stockOnHand + 7);
    const again = new LocalRepository(store, fixed);
    expect((await again.listProducts()).find((x) => x.id === p.id)!.stockOnHand).toBe(p.stockOnHand + 7);
    expect((await again.listMovements(p.id))[0]).toMatchObject({ delta: 7, reason: 'count', actorName: manager.fullName });
  });

  it('rejects negative stock and leaves data unchanged', async () => {
    const repo = new LocalRepository(mem(), fixed);
    await repo.signIn({ kind: 'demo', profileId: manager.id });
    const [p] = await repo.listProducts();
    await expect(repo.adjustStock({ productId: p.id, delta: -(p.stockOnHand + 1), reason: 'damage', note: '' })).rejects.toThrow(/at most/);
    expect((await repo.listProducts())[0].stockOnHand).toBe(p.stockOnHand);
  });

  it('enforces role permissions', async () => {
    const repo = new LocalRepository(mem(), fixed);
    await repo.signIn({ kind: 'demo', profileId: viewer.id });
    const [p] = await repo.listProducts();
    await expect(repo.adjustStock({ productId: p.id, delta: 1, reason: 'count', note: '' })).rejects.toThrow(/role does not allow/);
  });

  it('runs a purchase order through the full workflow and receives stock', async () => {
    const repo = new LocalRepository(mem(), fixed);
    await repo.signIn({ kind: 'demo', profileId: manager.id });
    const products = await repo.listProducts();
    const p = products[0];
    const po = await repo.createPurchaseOrder({ supplierId: p.supplierId, lines: [{ productId: p.id, quantity: 10, unitCost: p.unitCost }], notes: '' });
    expect(po.status).toBe('draft');
    await expect(repo.transitionPurchaseOrder({ poId: po.id, to: 'confirmed' })).rejects.toThrow();
    await repo.transitionPurchaseOrder({ poId: po.id, to: 'submitted' });
    await repo.transitionPurchaseOrder({ poId: po.id, to: 'confirmed' });
    const partial = await repo.transitionPurchaseOrder({ poId: po.id, to: 'received', received: { [p.id]: 4 } });
    expect(partial.status).toBe('partially_received');
    const full = await repo.transitionPurchaseOrder({ poId: po.id, to: 'received', received: { [p.id]: 6 } });
    expect(full.status).toBe('received');
    expect((await repo.listProducts()).find((x) => x.id === p.id)!.stockOnHand).toBe(p.stockOnHand + 10);
    const closed = await repo.transitionPurchaseOrder({ poId: po.id, to: 'closed' });
    expect(closed.status).toBe('closed');
    const events = await repo.listPoEvents(po.id);
    expect(events.map((e) => e.toStatus)).toEqual(['draft', 'submitted', 'confirmed', 'partially_received', 'received', 'closed']);
  });

  it('generates stable sales history for the same day', async () => {
    const a = new LocalRepository(mem(), fixed);
    const b = new LocalRepository(mem(), fixed);
    await a.signIn({ kind: 'demo', profileId: manager.id });
    await b.signIn({ kind: 'demo', profileId: manager.id });
    const since = new Date('2026-12-01T00:00:00Z');
    const [oa, ob] = await Promise.all([a.listOrders(since), b.listOrders(since)]);
    expect(oa.length).toBeGreaterThan(300);
    expect(oa.map((o) => o.id)).toEqual(ob.map((o) => o.id));
  });
});
