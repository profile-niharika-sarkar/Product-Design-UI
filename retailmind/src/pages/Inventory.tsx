import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ChevronsUpDown, ClipboardPlus, PackageSearch, Plus, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { PageHeader } from '@/components/layout/AppShell.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Card } from '@/components/ui/card.tsx';
import { Input, Select } from '@/components/ui/form.tsx';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states.tsx';
import { useCategories, useInventoryAnalysis } from '@/data/queries.ts';
import { fmt } from '@/domain/format.ts';
import { STOCK_STATUS_LABELS, STOCK_STATUS_ORDER, type StockStatus } from '@/domain/inventory.ts';
import { ProductDrawer } from '@/features/inventory/ProductDrawer.tsx';
import { ProductForm } from '@/features/inventory/ProductForm.tsx';
import { StockBadge, StockStatusIcon } from '@/features/inventory/StockBadge.tsx';
import { DraftPoConfirm, type DraftPlan } from '@/features/procurement/DraftPoConfirm.tsx';
import { cn } from '@/lib/cn.ts';
import { AnimatedNumber, Flash } from '@/motion/primitives.tsx';
import { t } from '@/motion/tokens.ts';

type SortKey = 'name' | 'stock' | 'cover' | 'value' | 'reorder';

export default function Inventory() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const inv = useInventoryAnalysis();
  const categories = useCategories();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'cover', dir: 1 });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [creating, setCreating] = useState(false);
  const [ordering, setOrdering] = useState(false);

  const status = (params.get('status') as StockStatus | null) ?? null;
  const openId = params.get('product');
  const setParam = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: k !== 'product' });
  };

  const rows = useMemo(() => {
    if (!inv.products || !inv.analysis) return [];
    const q = query.trim().toLowerCase();
    const list = inv.products
      .filter((p) => (showArchived ? true : p.status === 'active'))
      .filter((p) => !category || p.categoryId === category)
      .filter((p) => !status || inv.analysis!.get(p.id)?.status === status)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
      .map((p) => ({ p, a: inv.analysis!.get(p.id)! }));
    const val = (r: (typeof list)[number]) => {
      switch (sort.key) {
        case 'name': return r.p.name;
        case 'stock': return r.p.stockOnHand;
        case 'cover': return r.a.daysOfCover ?? Number.POSITIVE_INFINITY;
        case 'value': return r.p.stockOnHand * r.p.unitCost;
        case 'reorder': return r.a.recommendedQty;
      }
    };
    return list.sort((x, y) => {
      const a = val(x);
      const b = val(y);
      return (typeof a === 'string' ? a.localeCompare(b as string) : (a as number) - (b as number)) * sort.dir;
    });
  }, [inv.products, inv.analysis, query, category, status, showArchived, sort]);

  const counts = useMemo(() => {
    const c: Record<StockStatus, number> = { healthy: 0, low: 0, out: 0, overstock: 0 };
    inv.products?.filter((p) => p.status === 'active').forEach((p) => {
      const s = inv.analysis?.get(p.id)?.status;
      if (s) c[s]++;
    });
    return c;
  }, [inv.products, inv.analysis]);

  const supplierById = new Map(inv.suppliers?.map((s) => [s.id, s]) ?? []);
  const categoryById = new Map(categories.data?.map((c) => [c.id, c]) ?? []);
  const openProduct = inv.products?.find((p) => p.id === openId);

  const plans: DraftPlan[] = useMemo(() => {
    const groups = new Map<string, DraftPlan>();
    for (const id of selected) {
      const p = inv.products?.find((x) => x.id === id);
      const a = inv.analysis?.get(id);
      const s = p && supplierById.get(p.supplierId);
      if (!p || !a || !s) continue;
      const qty = a.recommendedQty || Math.max(1, Math.ceil(a.avgDailyDemand * (s.leadTimeDays + 14)));
      const g = groups.get(s.id) ?? { supplierId: s.id, supplierName: s.name, lines: [] };
      g.lines.push({ productId: p.id, productName: p.name, quantity: qty, unitCost: p.unitCost });
      groups.set(s.id, g);
    }
    return [...groups.values()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, inv.products, inv.analysis, inv.suppliers]);

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: key === 'name' ? 1 : -1 }));
  const allVisibleSelected = rows.length > 0 && rows.every((r) => selected.has(r.p.id));

  const SortHeader = ({ k, children, className }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <th scope="col" className={cn('px-3 py-2.5 font-medium', className)} aria-sort={sort.key === k ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 rounded hover:text-ink">
        {children}
        {sort.key === k ? sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : <ChevronsUpDown className="size-3 opacity-50" />}
      </button>
    </th>
  );

  return (
    <>
      <PageHeader
        title="Inventory"
        description="Stock positions, cover and reorder points for every product, from live sales and open orders."
        actions={can('product:write') && <Button onClick={() => setCreating(true)}><Plus /> Add product</Button>}
      />

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by stock status">
        <button
          onClick={() => setParam('status', null)}
          aria-pressed={!status}
          className="rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
        >
          All active <span className="num ml-1 opacity-70">{inv.products?.filter((p) => p.status === 'active').length ?? '–'}</span>
        </button>
        {STOCK_STATUS_ORDER.map((s) => (
          <button
            key={s}
            onClick={() => setParam('status', status === s ? null : s)}
            aria-pressed={status === s}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
          >
            <StockStatusIcon status={s} className="size-3.5" />
            {STOCK_STATUS_LABELS[s]} <span className="num opacity-70">{counts[s]}</span>
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
          <div className="relative min-w-48 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input aria-label="Search products" placeholder="Search by name or SKU" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
          </div>
          <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-auto min-w-40">
            <option value="">All categories</option>
            {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <label className="flex items-center gap-2 px-1 text-[13px] text-muted">
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="size-4 accent-[#176B52]" />
            Include archived
          </label>
        </div>

        <AnimatePresence initial={false}>
          {selected.size > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={t.card}
              className="overflow-hidden border-b border-line bg-soft/60"
            >
              <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-[13px]">
                <span className="font-medium"><span className="num">{selected.size}</span> selected</span>
                {can('po:create') && (
                  <Button size="sm" onClick={() => setOrdering(true)}><ClipboardPlus /> Create draft purchase orders</Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}><X /> Clear selection</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {inv.error ? (
          <ErrorState error={inv.error} onRetry={inv.refetch} />
        ) : inv.isLoading ? (
          <div className="flex flex-col gap-2 p-4" aria-busy="true" aria-label="Loading inventory">
            {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-11" />)}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="No products match"
            description="Try a different search or clear the filters."
            action={<Button variant="secondary" size="sm" onClick={() => { setQuery(''); setCategory(''); setParam('status', null); }}>Clear filters</Button>}
          />
        ) : (
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[13px]">
              <caption className="sr-only">Products with stock on hand, days of cover, status and reorder recommendation</caption>
              <thead className="bg-canvas text-xs text-muted">
                <tr>
                  <th scope="col" className="w-10 px-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label="Select all visible products"
                      checked={allVisibleSelected}
                      onChange={() => setSelected(allVisibleSelected ? new Set() : new Set(rows.map((r) => r.p.id)))}
                      className="size-4 accent-[#176B52]"
                    />
                  </th>
                  <SortHeader k="name">Product</SortHeader>
                  <th scope="col" className="px-3 py-2.5 font-medium">Category</th>
                  <SortHeader k="stock" className="text-right">On hand</SortHeader>
                  <SortHeader k="cover" className="text-right">Days of cover</SortHeader>
                  <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                  <SortHeader k="reorder" className="text-right">Reorder qty</SortHeader>
                  <SortHeader k="value" className="text-right">Value at cost</SortHeader>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ p, a }) => {
                  const isSel = selected.has(p.id);
                  return (
                    <tr
                      key={p.id}
                      className={cn(
                        'group cursor-pointer border-t border-line transition-colors duration-150',
                        isSel ? 'bg-soft/70' : 'hover:bg-canvas',
                        p.status === 'archived' && 'opacity-60',
                      )}
                      onClick={() => setParam('product', p.id)}
                    >
                      <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.name}`}
                          checked={isSel}
                          onChange={() => setSelected((s) => { const n = new Set(s); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; })}
                          className="size-4 accent-[#176B52]"
                        />
                      </td>
                      <td className="max-w-72 px-3 py-2.5">
                        <button
                          className="block w-full truncate text-left font-medium text-ink group-hover:text-brand"
                          onClick={(e) => { e.stopPropagation(); setParam('product', p.id); }}
                        >
                          {p.name}
                        </button>
                        <span className="num text-xs text-muted">{p.sku}</span>
                      </td>
                      <td className="px-3 py-2.5 text-muted">{categoryById.get(p.categoryId)?.name}</td>
                      <td className="px-3 py-2.5 text-right">
                        <Flash trigger={p.stockOnHand}>
                          <AnimatedNumber value={p.stockOnHand} format={fmt.int} className="num" />
                        </Flash>
                      </td>
                      <td className="num px-3 py-2.5 text-right">{a.daysOfCover === null ? '—' : fmt.dec1(a.daysOfCover)}</td>
                      <td className="px-3 py-2.5"><StockBadge status={a.status} /></td>
                      <td className="num px-3 py-2.5 text-right">{a.needsReorder ? <span className="font-semibold text-warning">{fmt.int(a.recommendedQty)}</span> : <span className="text-muted">—</span>}</td>
                      <td className="num px-3 py-2.5 text-right">{fmt.currency(p.stockOnHand * p.unitCost)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-line px-4 py-2.5 text-xs text-muted" aria-live="polite">
          Showing <span className="num">{rows.length}</span> products. Days of cover and reorder quantities use the demand forecast and each supplier’s lead time.
        </p>
      </Card>

      <ProductDrawer
        open={!!openId}
        onOpenChange={(o) => !o && setParam('product', null)}
        product={openProduct}
        analysis={openProduct ? inv.analysis?.get(openProduct.id) : undefined}
        supplier={openProduct ? supplierById.get(openProduct.supplierId) : undefined}
        category={openProduct ? categoryById.get(openProduct.categoryId) : undefined}
      />
      <ProductForm open={creating} onOpenChange={setCreating} />
      <DraftPoConfirm
        open={ordering}
        onOpenChange={setOrdering}
        plans={plans}
        onCreated={(pos) => {
          setSelected(new Set());
          navigate(pos.length === 1 ? `/app/procurement?po=${pos[0].id}` : '/app/procurement?status=draft');
        }}
      />
    </>
  );
}
