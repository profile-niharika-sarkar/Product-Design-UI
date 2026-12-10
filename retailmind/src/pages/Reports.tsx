import { AnimatePresence, motion } from 'framer-motion';
import { Boxes, ChartLine, CheckCircle2, ClipboardList, Download, PackageSearch, Truck, Trophy, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/AppShell.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Card } from '@/components/ui/card.tsx';
import { Segmented } from '@/components/ui/segmented.tsx';
import { ErrorState, Skeleton } from '@/components/ui/states.tsx';
import { useToast } from '@/components/ui/toast.tsx';
import { useCategories, useInventoryAnalysis } from '@/data/queries.ts';
import { periodFor, RANGE_LABELS, type RangePreset } from '@/domain/dates.ts';
import { STOCK_STATUS_LABELS } from '@/domain/inventory.ts';
import { dailySeries, productPerformance } from '@/domain/metrics.ts';
import { daysLate, deliveryState, poTotal, STATUS_LABELS } from '@/domain/procurement.ts';
import { downloadFile, toCsv } from '@/lib/csv.ts';
import { Stagger, StaggerItem } from '@/motion/primitives.tsx';
import { duration, ease } from '@/motion/tokens.ts';

type Rows = (string | number)[][];
interface ReportDef {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  usesPeriod: boolean;
  build: (range: RangePreset) => Rows;
}

export default function Reports() {
  const inv = useInventoryAnalysis();
  const cats = useCategories();
  const toast = useToast();
  const [range, setRange] = useState<RangePreset>('30d');
  const [state, setState] = useState<Record<string, 'working' | 'done' | undefined>>({});

  if (inv.error) return <><PageHeader title="Reports" /><Card><ErrorState error={inv.error} onRetry={inv.refetch} /></Card></>;
  if (!inv.analysis || !inv.products || !inv.orders || !inv.suppliers || !inv.purchaseOrders || !cats.data) {
    return <><PageHeader title="Reports" /><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-44" />)}</div></>;
  }
  const { analysis, products, orders, suppliers, purchaseOrders } = inv;
  const catName = new Map(cats.data.map((c) => [c.id, c.name]));
  const supName = new Map(suppliers.map((s) => [s.id, s.name]));
  const prodById = new Map(products.map((p) => [p.id, p]));
  const now = new Date();

  const reports: ReportDef[] = [
    {
      id: 'daily', title: 'Daily sales summary', icon: ChartLine, usesPeriod: true,
      description: 'Revenue, gross profit and orders for each day, with the matching day of the previous period.',
      build: (r) => {
        const { current, previous } = periodFor(r, now);
        return [['Date', 'Revenue', 'Gross profit', 'Orders', 'Previous period revenue'], ...dailySeries(orders, current, previous).map((d) => [d.date, d.revenue, d.grossProfit, d.orders, d.previous])];
      },
    },
    {
      id: 'products', title: 'Product performance', icon: Trophy, usesPeriod: true,
      description: 'Every product ranked by revenue, with units, profit and rank in the previous period.',
      build: (r) => {
        const { current, previous } = periodFor(r, now);
        return [['Rank', 'SKU', 'Product', 'Category', 'Units', 'Revenue', 'Gross profit', 'Previous revenue', 'Previous rank'],
          ...productPerformance(orders, current, previous).map((p) => { const pr = prodById.get(p.productId); return [p.rank, pr?.sku ?? '', pr?.name ?? '', catName.get(pr?.categoryId ?? '') ?? '', p.units, p.revenue, p.grossProfit, p.previousRevenue, p.previousRank ?? '']; })];
      },
    },
    {
      id: 'valuation', title: 'Inventory valuation', icon: Boxes, usesPeriod: false,
      description: 'Stock on hand, value at cost and retail, and stock status for every active product, as of now.',
      build: () => [['SKU', 'Product', 'Category', 'On hand', 'Unit cost', 'Value at cost', 'Value at retail', 'Status', 'Days of cover'],
        ...products.filter((p) => p.status === 'active').map((p) => { const a = analysis.get(p.id)!; return [p.sku, p.name, catName.get(p.categoryId) ?? '', p.stockOnHand, p.unitCost, +(p.stockOnHand * p.unitCost).toFixed(2), +(p.stockOnHand * p.unitPrice).toFixed(2), STOCK_STATUS_LABELS[a.status], a.daysOfCover === null ? '' : +a.daysOfCover.toFixed(1)]; })],
    },
    {
      id: 'reorder', title: 'Reorder recommendations', icon: PackageSearch, usesPeriod: false,
      description: 'Products at or below their reorder point, with forecast demand and the recommended quantity.',
      build: () => [['SKU', 'Product', 'Supplier', 'On hand', 'On order', 'Reorder point', 'Safety stock', 'Forecast per day', 'Recommended quantity', 'Estimated cost'],
        ...[...analysis.values()].filter((a) => a.needsReorder).map((a) => { const p = prodById.get(a.productId)!; return [p.sku, p.name, supName.get(p.supplierId) ?? '', p.stockOnHand, a.onOrder, a.reorderPoint, a.safetyStock, +a.avgDailyDemand.toFixed(2), a.recommendedQty, +(a.recommendedQty * p.unitCost).toFixed(2)]; })],
    },
    {
      id: 'suppliers', title: 'Supplier performance', icon: Truck, usesPeriod: false,
      description: 'On-time delivery rate, average lateness, open and overdue orders for each supplier.',
      build: () => [['Supplier', 'Lead time (days)', 'Deliveries', 'On time', 'On-time rate', 'Open orders', 'Overdue orders'],
        ...suppliers.map((s) => { const pos = purchaseOrders.filter((p) => p.supplierId === s.id); const del = pos.filter((p) => p.receivedAt && p.expectedAt); const onTime = del.filter((p) => deliveryState(p, now) === 'on_time').length; return [s.name, s.leadTimeDays, del.length, onTime, del.length ? +(onTime / del.length).toFixed(3) : '', pos.filter((p) => ['draft', 'submitted', 'confirmed', 'partially_received'].includes(p.status)).length, pos.filter((p) => deliveryState(p, now) === 'overdue').length]; })],
    },
    {
      id: 'pos', title: 'Purchase order register', icon: ClipboardList, usesPeriod: false,
      description: 'Every purchase order with status, dates, value and delivery performance.',
      build: () => [['PO', 'Supplier', 'Status', 'Created', 'Expected', 'Received', 'Value', 'Days late'],
        ...purchaseOrders.map((p) => [p.poNumber, supName.get(p.supplierId) ?? '', STATUS_LABELS[p.status], p.createdAt.slice(0, 10), p.expectedAt?.slice(0, 10) ?? '', p.receivedAt?.slice(0, 10) ?? '', +poTotal(p).toFixed(2), daysLate(p, now)])],
    },
  ];

  const generate = async (r: ReportDef) => {
    setState((s) => ({ ...s, [r.id]: 'working' }));
    await new Promise((res) => requestAnimationFrame(() => res(null)));
    const rows = r.build(range);
    downloadFile(`retailmind-${r.id}${r.usesPeriod ? `-${range}` : ''}-${now.toISOString().slice(0, 10)}.csv`, toCsv(rows));
    setState((s) => ({ ...s, [r.id]: 'done' }));
    toast.success(`${r.title} downloaded`, `${rows.length - 1} rows, generated from current records.`);
    setTimeout(() => setState((s) => ({ ...s, [r.id]: undefined })), 2500);
  };

  return (
    <>
      <PageHeader
        title="Reports"
        description="Download CSV reports built from live records. Period-based reports use the range you choose."
        actions={<Segmented label="Report period" value={range} onChange={setRange} options={[{ value: '7d', label: '7D' }, { value: '30d', label: '30D' }, { value: '90d', label: '90D' }]} />}
      />
      <Stagger step={0.05} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {reports.map((r) => {
          const st = state[r.id];
          return (
            <StaggerItem key={r.id}>
              <Card interactive className="flex h-full flex-col p-5">
                <span className="grid size-9 place-items-center rounded-lg bg-soft text-brand"><r.icon className="size-[18px]" aria-hidden /></span>
                <h2 className="mt-4 text-[15px] font-semibold">{r.title}</h2>
                <p className="mt-1 flex-1 text-[13px] text-muted">{r.description}</p>
                <p className="mt-3 text-xs text-muted">{r.usesPeriod ? RANGE_LABELS[range] : 'As of now'} · CSV</p>
                <div className="mt-4 flex items-center gap-3">
                  <Button variant="secondary" size="sm" onClick={() => generate(r)} loading={st === 'working'} disabled={st === 'working'}>
                    {st !== 'working' && <Download />} {st === 'working' ? 'Generating…' : 'Download'}
                  </Button>
                  <AnimatePresence>
                    {st === 'done' && (
                      <motion.span role="status" className="flex items-center gap-1 text-xs font-medium text-brand" initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: duration.card, ease: ease.out }}>
                        <CheckCircle2 className="size-4" aria-hidden /> Ready
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </Card>
            </StaggerItem>
          );
        })}
      </Stagger>
    </>
  );
}
