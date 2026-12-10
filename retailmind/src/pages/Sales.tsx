import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ChevronRight, Download, Minus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { RevenueChart } from '@/components/charts/RevenueChart.tsx';
import { PageHeader } from '@/components/layout/AppShell.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Card, CardBody, CardHeader } from '@/components/ui/card.tsx';
import { Select } from '@/components/ui/form.tsx';
import { Segmented } from '@/components/ui/segmented.tsx';
import { ErrorState, Skeleton } from '@/components/ui/states.tsx';
import { useToast } from '@/components/ui/toast.tsx';
import { useCategories, useInventoryAnalysis } from '@/data/queries.ts';
import { inPeriod, periodFor, RANGE_LABELS, type RangePreset } from '@/domain/dates.ts';
import { fmt } from '@/domain/format.ts';
import { change, dailySeries, productPerformance, totals } from '@/domain/metrics.ts';
import type { SalesChannel } from '@/domain/types.ts';
import { downloadFile, toCsv } from '@/lib/csv.ts';
import { cn } from '@/lib/cn.ts';
import { AnimatedNumber } from '@/motion/primitives.tsx';
import { duration, ease, t } from '@/motion/tokens.ts';

const PAGE = 20;

export default function Sales() {
  const { can } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const range = (['7d', '30d', '90d'].includes(params.get('range') ?? '') ? params.get('range') : '30d') as RangePreset;
  const [channel, setChannel] = useState<'all' | SalesChannel>('all');
  const [category, setCategory] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState<'idle' | 'working' | 'done'>('idle');
  const inv = useInventoryAnalysis();
  const categories = useCategories();

  const productById = useMemo(() => new Map(inv.products?.map((p) => [p.id, p]) ?? []), [inv.products]);

  const view = useMemo(() => {
    if (!inv.orders || !inv.products) return null;
    const { current, previous } = periodFor(range, new Date());
    const orders = inv.orders.filter((o) => channel === 'all' || o.channel === channel);
    const filter = category ? (id: string) => productById.get(id)?.categoryId === category : undefined;
    const filteredOrders = filter ? orders.filter((o) => o.items.some((i) => filter(i.productId))) : orders;
    const cur = totals(orders, current, filter);
    const prev = totals(orders, previous, filter);
    const daily = dailySeries(orders, current, previous, filter);
    const perf = productPerformance(filteredOrders.map((o) => (filter ? { ...o, items: o.items.filter((i) => filter(i.productId)) } : o)), current, previous);
    const transactions = filteredOrders.filter((o) => inPeriod(o.placedAt, current)).reverse();
    return { cur, prev, daily, perf, transactions, current };
  }, [inv.orders, inv.products, range, channel, category, productById]);

  const exportCsv = async () => {
    if (!view) return;
    setExporting('working');
    // Yield a frame so the busy state paints before the synchronous build of a large file.
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    const rows: (string | number)[][] = [['Order', 'Placed at (UTC)', 'Channel', 'SKU', 'Product', 'Quantity', 'Unit price', 'Line revenue', 'Line gross profit']];
    for (const o of view.transactions) {
      for (const i of o.items) {
        const p = productById.get(i.productId);
        rows.push([o.orderNumber, o.placedAt, o.channel, p?.sku ?? '', p?.name ?? '', i.quantity, i.unitPrice, +(i.quantity * i.unitPrice).toFixed(2), +(i.quantity * (i.unitPrice - i.unitCost)).toFixed(2)]);
      }
    }
    downloadFile(`retailmind-sales-${range}-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows));
    setExporting('done');
    toast.success('Sales report downloaded', `${fmt.int(rows.length - 1)} order lines for the ${RANGE_LABELS[range].toLowerCase()}.`);
    setTimeout(() => setExporting('idle'), 2000);
  };

  const header = (
    <PageHeader
      title="Sales intelligence"
      description="Revenue, product rankings and transactions, compared with the previous period of the same length."
      actions={
        <>
          <Segmented label="Date range" value={range} onChange={(r) => { setParams({ range: r }, { replace: true }); setPage(1); }} options={[{ value: '7d', label: '7D' }, { value: '30d', label: '30D' }, { value: '90d', label: '90D' }]} />
          {can('reports:export') && (
            <Button variant="secondary" onClick={exportCsv} loading={exporting === 'working'} success={exporting === 'done'} disabled={!view}>
              {exporting === 'idle' && <Download />}
              {exporting === 'working' ? 'Preparing…' : exporting === 'done' ? 'Downloaded' : 'Export CSV'}
            </Button>
          )}
        </>
      }
    />
  );

  if (inv.error) return <>{header}<Card><ErrorState error={inv.error} onRetry={inv.refetch} /></Card></>;
  if (!view) return <>{header}<Skeleton className="mb-4 h-24" /><Skeleton className="h-80" /></>;

  const stats = [
    { label: 'Revenue', value: view.cur.revenue, prev: view.prev.revenue, f: fmt.currency },
    { label: 'Gross profit', value: view.cur.grossProfit, prev: view.prev.grossProfit, f: fmt.currency },
    { label: 'Orders', value: view.cur.orders, prev: view.prev.orders, f: fmt.int },
    { label: 'Average order value', value: view.cur.aov, prev: view.prev.aov, f: fmt.currencyExact },
  ];
  const visibleTx = view.transactions.slice(0, page * PAGE);

  return (
    <>
      {header}
      <div className="mb-4 flex flex-wrap gap-2">
        <Segmented label="Channel" value={channel} onChange={(c) => { setChannel(c); setPage(1); }} options={[{ value: 'all', label: 'All channels' }, { value: 'store', label: 'In store' }, { value: 'online', label: 'Online' }]} />
        <Select aria-label="Category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="w-auto min-w-44">
          <option value="">All categories</option>
          {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </div>

      <Card className="mb-4 grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
        {stats.map((s) => {
          const ch = change(s.value, s.prev);
          return (
            <div key={s.label} className="p-5">
              <p className="text-[13px] text-muted">{s.label}</p>
              <AnimatedNumber value={s.value} format={s.f} className="num mt-1.5 block text-xl font-semibold" />
              <p className={cn('num mt-1 text-xs', ch === null ? 'text-muted' : ch >= 0 ? 'text-brand' : 'text-error')}>
                {ch === null ? 'No previous data' : `${fmt.signedPct(ch)} vs previous`}
              </p>
            </div>
          );
        })}
      </Card>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Revenue trend" description={`${RANGE_LABELS[range]} vs the previous ${range.replace('d', '')} days`} />
          <CardBody><RevenueChart key={`${range}-${channel}-${category}`} data={view.daily} /></CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Product ranking" description="By revenue. Arrows show the change in rank." />
          <CardBody className="pt-3">
            <LayoutGroup>
              <ol className="flex flex-col">
                {view.perf.slice(0, 10).map((p) => {
                  const moved = p.previousRank === null ? null : p.previousRank - p.rank;
                  return (
                    <motion.li layout="position" key={p.productId} transition={t.data} className="flex items-center gap-3 border-b border-line py-2 text-[13px] last:border-0">
                      <span className="num w-6 text-muted">{p.rank}</span>
                      <Link to={`/app/inventory?product=${p.productId}`} className="min-w-0 flex-1 truncate font-medium hover:text-brand hover:underline">{productById.get(p.productId)?.name}</Link>
                      <span className="num">{fmt.currency(p.revenue)}</span>
                      <span className="flex w-12 items-center justify-end gap-0.5 text-xs" aria-label={moved === null ? 'New in ranking' : moved === 0 ? 'Rank unchanged' : moved > 0 ? `Up ${moved}` : `Down ${-moved}`}>
                        {moved === null ? <Badge tone="info">New</Badge> : moved === 0 ? <Minus className="size-3.5 text-muted" /> : moved > 0 ? <><ArrowUp className="size-3.5 text-brand" /><span className="num text-brand">{moved}</span></> : <><ArrowDown className="size-3.5 text-error" /><span className="num text-error">{-moved}</span></>}
                      </span>
                    </motion.li>
                  );
                })}
              </ol>
            </LayoutGroup>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4 overflow-hidden">
        <CardHeader title="Transactions" description={`${fmt.int(view.transactions.length)} orders in the ${RANGE_LABELS[range].toLowerCase()}, newest first`} />
        <div className="mt-4 border-t border-line">
          <ul>
            {visibleTx.map((o) => {
              const open = expanded === o.id;
              const total = o.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
              return (
                <li key={o.id} className="border-b border-line last:border-0">
                  <button
                    onClick={() => setExpanded(open ? null : o.id)}
                    aria-expanded={open}
                    className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-5 py-2.5 text-left text-[13px] transition-colors duration-150 hover:bg-canvas"
                  >
                    <ChevronRight className={cn('size-4 text-muted transition-transform duration-200', open && 'rotate-90')} aria-hidden />
                    <span className="num w-36 font-medium">{o.orderNumber}</span>
                    <time className="w-36 text-muted" dateTime={o.placedAt}>{fmt.dateTime(o.placedAt)}</time>
                    <Badge tone={o.channel === 'online' ? 'info' : 'neutral'}>{o.channel === 'online' ? 'Online' : 'In store'}</Badge>
                    <span className="flex-1 text-muted">{o.items.length} line{o.items.length === 1 ? '' : 's'}</span>
                    <span className="num font-medium">{fmt.currencyExact(total)}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: duration.card, ease: ease.inOut }} className="overflow-hidden bg-canvas">
                        <table className="mx-5 mb-3 mt-1 w-[calc(100%-2.5rem)] text-[13px]">
                          <thead className="text-xs text-muted"><tr><th className="py-1 text-left font-medium">Product</th><th className="py-1 text-right font-medium">Qty</th><th className="py-1 text-right font-medium">Price</th><th className="py-1 text-right font-medium">Line total</th></tr></thead>
                          <tbody>
                            {o.items.map((i) => (
                              <tr key={i.productId} className="border-t border-line/70">
                                <td className="py-1.5">{productById.get(i.productId)?.name}</td>
                                <td className="num py-1.5 text-right">{i.quantity}</td>
                                <td className="num py-1.5 text-right">{fmt.currencyExact(i.unitPrice)}</td>
                                <td className="num py-1.5 text-right">{fmt.currencyExact(i.quantity * i.unitPrice)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
          {visibleTx.length < view.transactions.length && (
            <div className="border-t border-line p-3 text-center">
              <Button variant="ghost" size="sm" onClick={() => setPage((p) => p + 1)}>Show {Math.min(PAGE, view.transactions.length - visibleTx.length)} more</Button>
            </div>
          )}
        </div>
      </Card>
    </>
  );
}
