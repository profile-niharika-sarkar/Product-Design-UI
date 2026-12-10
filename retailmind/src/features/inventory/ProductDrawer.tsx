import { Archive, ArchiveRestore, ClipboardPlus, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { Sparkline } from '@/components/charts/Sparkline.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Drawer } from '@/components/ui/overlay.tsx';
import { PermissionNote, Skeleton } from '@/components/ui/states.tsx';
import { useMovements, useSetProductStatus } from '@/data/queries.ts';
import { fmt } from '@/domain/format.ts';
import { margin, REVIEW_DAYS, type ProductAnalysis } from '@/domain/inventory.ts';
import type { Category, Product, Supplier } from '@/domain/types.ts';
import { AnimatedNumber, Flash } from '@/motion/primitives.tsx';
import { DraftPoConfirm } from '@/features/procurement/DraftPoConfirm.tsx';
import { ProductForm } from './ProductForm.tsx';
import { StockAdjustForm } from './StockAdjustForm.tsx';
import { StockBadge } from './StockBadge.tsx';

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-md)] bg-canvas px-3 py-2.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="num mt-0.5 text-[15px] font-semibold text-ink">{children}</dd>
    </div>
  );
}

export function ProductDrawer({
  product,
  analysis,
  supplier,
  category,
  open,
  onOpenChange,
}: {
  product: Product | undefined;
  analysis: ProductAnalysis | undefined;
  supplier: Supplier | undefined;
  category: Category | undefined;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { can } = useAuth();
  const navigate = useNavigate();
  const movements = useMovements(product?.id);
  const setStatus = useSetProductStatus();
  const [editing, setEditing] = useState(false);
  const [ordering, setOrdering] = useState(false);

  return (
    <>
      <Drawer
        open={open && !!product}
        onOpenChange={onOpenChange}
        title={product?.name ?? ''}
        description={
          product && (
            <span className="flex flex-wrap items-center gap-2">
              <span className="num">{product.sku}</span>·<span>{category?.name}</span>
              {analysis && <StockBadge status={analysis.status} />}
              {product.status === 'archived' && <Badge>Archived</Badge>}
            </span>
          )
        }
        footer={
          product && (
            <>
              {can('product:archive') && (
                <Button variant="ghost" loading={setStatus.isPending} onClick={() => setStatus.mutate({ id: product.id, status: product.status === 'active' ? 'archived' : 'active' })}>
                  {product.status === 'active' ? <Archive /> : <ArchiveRestore />}
                  {product.status === 'active' ? 'Archive' : 'Restore'}
                </Button>
              )}
              {can('product:write') && (
                <Button variant="secondary" onClick={() => setEditing(true)}>
                  <Pencil /> Edit details
                </Button>
              )}
            </>
          )
        }
      >
        {product && (
          <div className="flex flex-col gap-6">
            <section aria-labelledby="pd-stock">
              <h3 id="pd-stock" className="sr-only">Stock position</h3>
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Stat label="On hand">
                  <Flash trigger={product.stockOnHand}>
                    <AnimatedNumber value={product.stockOnHand} format={fmt.int} />
                  </Flash>
                </Stat>
                <Stat label="On order">{fmt.int(analysis?.onOrder ?? 0)}</Stat>
                <Stat label="Days of cover">{analysis?.daysOfCover == null ? '—' : fmt.dec1(analysis.daysOfCover)}</Stat>
                <Stat label="Reorder point">{fmt.int(analysis?.reorderPoint ?? 0)}</Stat>
                <Stat label="Safety stock">{fmt.int(analysis?.safetyStock ?? 0)}</Stat>
                <Stat label="Forecast / day">{fmt.dec1(analysis?.avgDailyDemand ?? 0)}</Stat>
                <Stat label="Unit cost">{fmt.currencyExact(product.unitCost)}</Stat>
                <Stat label="Price">{fmt.currencyExact(product.unitPrice)}</Stat>
                <Stat label="Margin">{fmt.pct(margin(product))}</Stat>
              </dl>
            </section>

            {analysis && (
              <section aria-labelledby="pd-demand" className="rounded-[var(--radius-lg)] border border-line p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 id="pd-demand" className="text-sm font-semibold">Demand, last 8 weeks</h3>
                  <Button variant="link" size="sm" onClick={() => navigate(`/app/forecasting?product=${product.id}`)}>Open forecast</Button>
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  {fmt.int(analysis.last28)} units in the last 28 days
                  {analysis.demandChange !== null && <> ({fmt.signedPct(analysis.demandChange)} vs the 28 days before)</>}
                </p>
                <div className="mt-2">
                  <Sparkline id={`pd-${product.id}`} height={56} values={weekly(analysis.forecast.history.slice(-56).map((h) => h.actual))} />
                </div>
              </section>
            )}

            {analysis && analysis.needsReorder && (
              <section aria-labelledby="pd-reorder" className="rounded-[var(--radius-lg)] border border-warning/30 bg-warning-soft/60 p-4">
                <h3 id="pd-reorder" className="text-sm font-semibold">Reorder recommended</h3>
                <p className="mt-1 text-[13px] text-ink/80">
                  Order <span className="num font-semibold">{fmt.int(analysis.recommendedQty)}</span> units from {supplier?.name}. That covers the {supplier?.leadTimeDays}-day lead time plus a {REVIEW_DAYS}-day review window at the forecast rate, with safety stock.
                </p>
                {can('po:create') ? (
                  <Button size="sm" className="mt-3" onClick={() => setOrdering(true)}>
                    <ClipboardPlus /> Create draft purchase order
                  </Button>
                ) : (
                  <div className="mt-3"><PermissionNote>Only managers and admins can raise purchase orders.</PermissionNote></div>
                )}
              </section>
            )}

            <section aria-labelledby="pd-adjust">
              <h3 id="pd-adjust" className="mb-3 text-sm font-semibold">Adjust stock</h3>
              {can('inventory:adjust') ? (
                <StockAdjustForm product={product} />
              ) : (
                <PermissionNote>Your role can view stock but not change it.</PermissionNote>
              )}
            </section>

            <section aria-labelledby="pd-history">
              <h3 id="pd-history" className="mb-2 text-sm font-semibold">Movement history</h3>
              {movements.isLoading ? (
                <Skeleton className="h-24" />
              ) : movements.data?.length ? (
                <ol className="flex flex-col divide-y divide-line text-[13px]">
                  {movements.data.slice(0, 12).map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-2">
                      <span className={`num w-12 font-medium ${m.delta > 0 ? 'text-brand' : 'text-error'}`}>{m.delta > 0 ? '+' : '−'}{Math.abs(m.delta)}</span>
                      <span className="capitalize">{m.reason}</span>
                      <span className="min-w-0 flex-1 truncate text-muted">{m.note}</span>
                      <span className="num text-muted">→ {m.resultingQuantity}</span>
                      <span className="w-full text-xs text-muted sm:w-auto">{m.actorName} · {fmt.dateTime(m.createdAt)}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-[13px] text-muted">No stock movements recorded yet.</p>
              )}
            </section>
          </div>
        )}
      </Drawer>
      {product && <ProductForm open={editing} onOpenChange={setEditing} product={product} />}
      {product && supplier && analysis && (
        <DraftPoConfirm
          open={ordering}
          onOpenChange={setOrdering}
          plans={[{ supplierId: supplier.id, supplierName: supplier.name, lines: [{ productId: product.id, productName: product.name, quantity: analysis.recommendedQty, unitCost: product.unitCost }] }]}
          onCreated={(pos) => navigate(`/app/procurement?po=${pos[0].id}`)}
        />
      )}
    </>
  );
}

function weekly(values: number[]) {
  const out: number[] = [];
  for (let i = 0; i < values.length; i += 7) out.push(values.slice(i, i + 7).reduce((s, v) => s + v, 0));
  return out;
}
