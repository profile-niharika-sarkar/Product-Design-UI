import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Boxes, PackageCheck, PoundSterling, Receipt, ShoppingBag, TrendingUp, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { CategoryBars } from '@/components/charts/CategoryBars.tsx';
import { RevenueChart } from '@/components/charts/RevenueChart.tsx';
import { StockDonut, type DonutSlice } from '@/components/charts/StockDonut.tsx';
import { PageHeader } from '@/components/layout/AppShell.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Card, CardBody, CardHeader } from '@/components/ui/card.tsx';
import { Segmented } from '@/components/ui/segmented.tsx';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states.tsx';
import { useCategories, useInventoryAnalysis, useMovements } from '@/data/queries.ts';
import { periodFor, RANGE_LABELS, type RangePreset } from '@/domain/dates.ts';
import { fmt } from '@/domain/format.ts';
import { inventoryValuation, STOCK_STATUS_ORDER } from '@/domain/inventory.ts';
import { categoryPerformance, change, channelSplit, dailySeries, productPerformance, totals } from '@/domain/metrics.ts';
import { KpiCard } from '@/features/dashboard/KpiCard.tsx';
import { StockBadge } from '@/features/inventory/StockBadge.tsx';
import { Stagger, StaggerItem } from '@/motion/primitives.tsx';
import { t } from '@/motion/tokens.ts';

const RANGES: { value: RangePreset; label: string }[] = [
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: '90d', label: '90D' },
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [range, setRange] = useState<RangePreset>('30d');
  const [metric, setMetric] = useState<'revenue' | 'grossProfit'>('revenue');
  const [category, setCategory] = useState<string | null>(null);
  const inv = useInventoryAnalysis();
  const cats = useCategories();
  const movements = useMovements();

  const view = useMemo(() => {
    if (!inv.orders || !inv.products || !inv.analysis || !cats.data) return null;
    const now = new Date();
    const { current, previous } = periodFor(range, now);
    const cur = totals(inv.orders, current);
    const prev = totals(inv.orders, previous);
    const daily = dailySeries(inv.orders, current, previous);
    const perf = productPerformance(inv.orders, current, previous);
    const catPerf = categoryPerformance(perf, inv.products, cats.data);
    const valuation = inventoryValuation(inv.products);
    const active = inv.products.filter((p) => p.status === 'active');
    const analyses = active.map((p) => inv.analysis!.get(p.id)!).filter(Boolean);
    const risk = analyses.filter((a) => a.stockoutRisk);
    const reorder = analyses.filter((a) => a.needsReorder).sort((a, b) => (a.daysOfCover ?? 0) - (b.daysOfCover ?? 0));
    const donut: DonutSlice[] = STOCK_STATUS_ORDER.map((status) => {
      const ps = active.filter((p) => inv.analysis!.get(p.id)?.status === status);
      return { status, count: ps.length, value: inventoryValuation(ps).cost };
    });
    const split = channelSplit(inv.orders, current);
    return { cur, prev, daily, perf, catPerf, valuation, risk, reorder, donut, split };
  }, [inv.orders, inv.products, inv.analysis, cats.data, range]);

  const productName = (id: string) => inv.products?.find((p) => p.id === id)?.name ?? 'Unknown product';
  const topInCategory = useMemo(() => {
    if (!view || !category || !inv.products) return [];
    const ids = new Set(inv.products.filter((p) => p.categoryId === category).map((p) => p.id));
    return view.perf.filter((p) => ids.has(p.productId)).slice(0, 5);
  }, [view, category, inv.products]);

  const header = (
    <PageHeader
      title={`${greeting()}, ${profile?.fullName.split(' ')[0] ?? 'there'}`}
      description={`Here’s how Northfield Market is performing over the ${RANGE_LABELS[range].toLowerCase()}.`}
      actions={<Segmented label="Date range" value={range} onChange={setRange} options={RANGES} />}
    />
  );

  if (inv.error) return <>{header}<Card><ErrorState error={inv.error} onRetry={inv.refetch} /></Card></>;
  if (!view) {
    return (
      <>
        {header}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading dashboard">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      </>
    );
  }

  const spark = (k: 'revenue' | 'grossProfit' | 'orders') => {
    // Weekly buckets read more calmly than daily noise in a 36px sparkline.
    const step = range === '7d' ? 1 : range === '30d' ? 3 : 7;
    const out: number[] = [];
    for (let i = 0; i < view.daily.length; i += step) out.push(view.daily.slice(i, i + step).reduce((s, d) => s + d[k], 0));
    return out;
  };

  return (
    <>
      {header}
      <Stagger step={0.05} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StaggerItem>
          <KpiCard
            label="Total revenue" icon={PoundSterling} value={view.cur.revenue} format={fmt.currency}
            change={change(view.cur.revenue, view.prev.revenue)} spark={spark('revenue')}
            details={[
              { label: 'This period', value: fmt.currencyExact(view.cur.revenue) },
              { label: 'Previous period', value: fmt.currencyExact(view.prev.revenue) },
              { label: 'In store', value: fmt.currency(view.split.store) },
              { label: 'Online', value: fmt.currency(view.split.online) },
            ]}
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            label="Gross profit" icon={Wallet} value={view.cur.grossProfit} format={fmt.currency}
            change={change(view.cur.grossProfit, view.prev.grossProfit)} spark={spark('grossProfit')}
            details={[
              { label: 'Gross margin', value: fmt.pct(view.cur.revenue ? view.cur.grossProfit / view.cur.revenue : 0) },
              { label: 'Previous margin', value: fmt.pct(view.prev.revenue ? view.prev.grossProfit / view.prev.revenue : 0) },
              { label: 'Cost of goods sold', value: fmt.currency(view.cur.cost) },
            ]}
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            label="Orders" icon={Receipt} value={view.cur.orders} format={fmt.int}
            change={change(view.cur.orders, view.prev.orders)} spark={spark('orders')}
            details={[
              { label: 'Previous period', value: fmt.int(view.prev.orders) },
              { label: 'Units sold', value: fmt.int(view.cur.units) },
              { label: 'Orders per day', value: fmt.dec1(view.cur.orders / view.daily.length) },
            ]}
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            label="Average order value" icon={ShoppingBag} value={view.cur.aov} format={fmt.currencyExact}
            change={change(view.cur.aov, view.prev.aov)}
            details={[
              { label: 'Previous period', value: fmt.currencyExact(view.prev.aov) },
              { label: 'Units per order', value: fmt.dec1(view.cur.orders ? view.cur.units / view.cur.orders : 0) },
            ]}
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            label="Inventory valuation" icon={Boxes} value={view.valuation.cost} format={fmt.currency}
            footnote="At cost, as of now"
            details={[
              { label: 'At retail price', value: fmt.currency(view.valuation.retail) },
              { label: 'Units on hand', value: fmt.int(view.valuation.units) },
              { label: 'In overstocked products', value: fmt.currency(view.donut.find((d) => d.status === 'overstock')?.value ?? 0) },
            ]}
          />
        </StaggerItem>
        <StaggerItem>
          <KpiCard
            label="Stockout risk" icon={AlertTriangle} value={view.risk.length} format={(n) => `${fmt.int(n)} products`}
            footnote="Expected to run out before a delivery can arrive"
            goodWhenUp={false}
            details={
              view.risk.length
                ? view.risk.slice(0, 5).map((a) => ({ label: productName(a.productId), value: a.daysOfCover === null ? '—' : `${fmt.dec1(a.daysOfCover)} days` }))
                : [{ label: 'No products at risk', value: '✓' }]
            }
          />
        </StaggerItem>
      </Stagger>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <motion.div className="xl:col-span-2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...t.page, delay: 0.15 }}>
          <Card className="h-full">
            <CardHeader
              title={metric === 'revenue' ? 'Revenue' : 'Gross profit'}
              description={`${RANGE_LABELS[range]}, by day`}
              action={
                <Segmented
                  label="Metric"
                  value={metric}
                  onChange={setMetric}
                  options={[{ value: 'revenue', label: 'Revenue' }, { value: 'grossProfit', label: 'Profit' }]}
                />
              }
            />
            <CardBody>
              <RevenueChart key={`${range}-${metric}`} data={view.daily} metric={metric} />
            </CardBody>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...t.page, delay: 0.22 }}>
          <Card className="h-full">
            <CardHeader title="Inventory health" description="Active products by stock status" action={<Button variant="link" size="sm" asChild><Link to="/app/inventory">Inventory <ArrowRight /></Link></Button>} />
            <CardBody>
              <StockDonut data={view.donut} onSelect={(s) => s && navigate(`/app/inventory?status=${s}`)} />
            </CardBody>
          </Card>
        </motion.div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <motion.div className="xl:col-span-2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...t.page, delay: 0.28 }}>
          <Card className="h-full">
            <CardHeader title="Category performance" description="Select a category to see its top products" />
            <CardBody>
              <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                <CategoryBars data={view.catPerf} selected={category} onSelect={setCategory} height={300} />
                <div aria-live="polite">
                  {category ? (
                    <motion.div key={category} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={t.card}>
                      <h3 className="text-sm font-semibold">Top products in {view.catPerf.find((c) => c.categoryId === category)?.name}</h3>
                      <ol className="mt-3 flex flex-col gap-2">
                        {topInCategory.map((p) => (
                          <li key={p.productId} className="flex items-center gap-3 text-[13px]">
                            <span className="num w-5 text-muted">#{p.rank}</span>
                            <Link to={`/app/inventory?product=${p.productId}`} className="min-w-0 flex-1 truncate hover:text-brand hover:underline">{productName(p.productId)}</Link>
                            <span className="num">{fmt.currency(p.revenue)}</span>
                          </li>
                        ))}
                      </ol>
                    </motion.div>
                  ) : (
                    <EmptyState icon={TrendingUp} title="Drill into a category" description="Choose a bar or a category chip to list its best sellers for this period." className="py-6" />
                  )}
                </div>
              </div>
            </CardBody>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...t.page, delay: 0.34 }}>
          <Card className="h-full">
            <CardHeader title="Reorder recommendations" description="At or below reorder point, counting open orders" action={<Button variant="link" size="sm" asChild><Link to="/app/forecasting">Forecasts <ArrowRight /></Link></Button>} />
            <CardBody className="pt-3">
              {view.reorder.length ? (
                <ul className="flex flex-col divide-y divide-line">
                  {view.reorder.slice(0, 6).map((a) => (
                    <li key={a.productId} className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <Link to={`/app/inventory?product=${a.productId}`} className="block truncate text-[13px] font-medium hover:text-brand hover:underline">{productName(a.productId)}</Link>
                        <p className="text-xs text-muted">
                          Order <span className="num">{fmt.int(a.recommendedQty)}</span> · <span className="num">{a.daysOfCover === null ? '—' : fmt.dec1(a.daysOfCover)}</span> days of cover
                        </p>
                      </div>
                      <StockBadge status={a.status} />
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState icon={PackageCheck} title="Nothing to reorder" description="Every active product is above its reorder point." className="py-6" />
              )}
            </CardBody>
          </Card>
        </motion.div>
      </div>

      <motion.div className="mt-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...t.page, delay: 0.4 }}>
        <Card>
          <CardHeader title="Recent activity" description="Latest stock movements across the catalogue" />
          <CardBody className="pt-2">
            {movements.isLoading ? (
              <Skeleton className="h-40" />
            ) : movements.error ? (
              <ErrorState error={movements.error} onRetry={() => movements.refetch()} />
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {(movements.data ?? []).slice(0, 6).map((m, i) => (
                  <motion.li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-[13px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 + i * 0.03 }}>
                    <span className={`num w-12 font-medium ${m.delta > 0 ? 'text-brand' : 'text-error'}`}>{m.delta > 0 ? '+' : '−'}{Math.abs(m.delta)}</span>
                    <Link to={`/app/inventory?product=${m.productId}`} className="min-w-0 flex-1 truncate font-medium hover:text-brand hover:underline">{productName(m.productId)}</Link>
                    <span className="capitalize text-muted">{m.reason}</span>
                    <span className="text-muted">{m.actorName}</span>
                    <time className="w-24 text-right text-muted" dateTime={m.createdAt}>{fmt.relative(m.createdAt)}</time>
                  </motion.li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </motion.div>
    </>
  );
}
