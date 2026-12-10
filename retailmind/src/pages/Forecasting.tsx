import { motion } from 'framer-motion';
import { ClipboardPlus, Info, PackageCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '@/auth/AuthProvider.tsx';
import { AXIS, ChartFrame, ChartTooltip, GRID } from '@/components/charts/common.tsx';
import { ForecastChart } from '@/components/charts/ForecastChart.tsx';
import { PageHeader } from '@/components/layout/AppShell.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Card, CardBody, CardHeader } from '@/components/ui/card.tsx';
import { Field, Select } from '@/components/ui/form.tsx';
import { ErrorState, PermissionNote, Skeleton } from '@/components/ui/states.tsx';
import { useCategories, useInventoryAnalysis } from '@/data/queries.ts';
import { fmt } from '@/domain/format.ts';
import { REVIEW_DAYS, SERVICE_Z } from '@/domain/inventory.ts';
import { StockBadge } from '@/features/inventory/StockBadge.tsx';
import { DraftPoConfirm } from '@/features/procurement/DraftPoConfirm.tsx';
import { useAnimationsEnabled } from '@/motion/MotionProvider.tsx';
import { chartMs, t } from '@/motion/tokens.ts';
import { color, viz } from '@/theme/colors.ts';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Forecasting() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const animate = useAnimationsEnabled();
  const [params, setParams] = useSearchParams();
  const inv = useInventoryAnalysis();
  const categories = useCategories();
  const [ordering, setOrdering] = useState(false);

  const defaultId = useMemo(() => {
    if (!inv.analysis) return null;
    const needing = [...inv.analysis.values()].filter((a) => a.needsReorder).sort((a, b) => (a.daysOfCover ?? 0) - (b.daysOfCover ?? 0));
    return needing[0]?.productId ?? inv.products?.[0]?.id ?? null;
  }, [inv.analysis, inv.products]);
  const productId = params.get('product') ?? defaultId;
  const product = inv.products?.find((p) => p.id === productId);
  const a = productId ? inv.analysis?.get(productId) : undefined;
  const supplier = product ? inv.suppliers?.find((s) => s.id === product.supplierId) : undefined;

  const projection = useMemo(() => {
    if (!a || !product) return [];
    let stock = product.stockOnHand;
    return a.forecast.forecast.map((f) => {
      stock = Math.max(0, stock - f.mean);
      return { date: f.date, stock: Math.round(stock * 10) / 10 };
    });
  }, [a, product]);

  if (inv.error) return <><PageHeader title="Demand forecasting" /><Card><ErrorState error={inv.error} onRetry={inv.refetch} /></Card></>;
  if (!inv.analysis || !inv.products) {
    return (
      <>
        <PageHeader title="Demand forecasting" />
        <Skeleton className="mb-4 h-10 w-80" />
        <Skeleton className="h-96" />
      </>
    );
  }

  const byCategory = (categories.data ?? []).map((c) => ({ c, products: inv.products!.filter((p) => p.categoryId === c.id && p.status === 'active') }));
  const model = a?.forecast.model;
  const seasonality = model?.seasonality.map((v, i) => ({ day: DAYS[i], index: Math.round(v * 100) })) ?? [];

  return (
    <>
      <PageHeader
        title="Demand forecasting"
        description="Observed demand, the model’s forecast with an 80% prediction interval, and what it means for stock."
        actions={
          <Field label="Product" className="w-full min-w-72 sm:w-auto">
            {(ids) => (
              <Select {...ids} value={productId ?? ''} onChange={(e) => setParams({ product: e.target.value }, { replace: true })}>
                {byCategory.map(({ c, products }) => (
                  <optgroup key={c.id} label={c.name}>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </optgroup>
                ))}
              </Select>
            )}
          </Field>
        }
      />

      {product && a && model && (
        <div className="grid gap-4 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader
              title={product.name}
              description={<span className="flex flex-wrap items-center gap-2"><span className="num">{product.sku}</span> · Daily units sold <StockBadge status={a.status} /></span>}
            />
            <CardBody>
              {/* Keyed by product so the reveal sequence replays for each new selection. */}
              <ForecastChart key={product.id} result={a.forecast} />
              <p className="mt-3 flex items-start gap-2 text-xs text-muted">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                Solid line: units actually sold. Dashed line and band: model output. The forecast was computed when this page loaded; the reveal is only a visual sequence.
              </p>
            </CardBody>
          </Card>

          <motion.div
            key={`rec-${product.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...t.page, delay: animate ? 1.3 : 0 }}
          >
            <Card className={a.needsReorder ? 'h-full border-warning/40' : 'h-full'}>
              <CardHeader title="Replenishment recommendation" description={supplier ? `${supplier.name} · ${supplier.leadTimeDays}-day lead time` : undefined} />
              <CardBody>
                {a.needsReorder ? (
                  <>
                    <p className="num text-4xl font-medium text-ink">{fmt.int(a.recommendedQty)}<span className="ml-1.5 font-sans text-base font-normal text-muted">units</span></p>
                    <p className="mt-2 text-[13px] text-ink/80">
                      Stock plus open orders ({fmt.int(product.stockOnHand + a.onOrder)}) is at or below the reorder point ({fmt.int(a.reorderPoint)}). This quantity covers forecast demand for the lead time plus a {REVIEW_DAYS}-day review window, with safety stock.
                    </p>
                    {can('po:create') ? (
                      <Button className="mt-4 w-full" onClick={() => setOrdering(true)}><ClipboardPlus /> Create draft purchase order</Button>
                    ) : (
                      <div className="mt-4"><PermissionNote>Only managers and admins can raise purchase orders.</PermissionNote></div>
                    )}
                  </>
                ) : (
                  <div className="flex items-start gap-3">
                    <PackageCheck className="mt-0.5 size-5 text-brand" aria-hidden />
                    <p className="text-[13px] text-ink/80">No order needed. Stock plus open orders ({fmt.int(product.stockOnHand + a.onOrder)}) is above the reorder point ({fmt.int(a.reorderPoint)}).</p>
                  </div>
                )}
                <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 text-[13px]">
                  <div><dt className="text-muted">On hand</dt><dd className="num font-medium">{fmt.int(product.stockOnHand)}</dd></div>
                  <div><dt className="text-muted">On order</dt><dd className="num font-medium">{fmt.int(a.onOrder)}</dd></div>
                  <div><dt className="text-muted">Forecast per day</dt><dd className="num font-medium">{fmt.dec1(a.avgDailyDemand)}</dd></div>
                  <div><dt className="text-muted">Safety stock</dt><dd className="num font-medium">{fmt.int(a.safetyStock)}</dd></div>
                  <div><dt className="text-muted">Runs out around</dt><dd className="num font-medium">{a.depletionDate ? fmt.date(a.depletionDate) : 'Beyond forecast'}</dd></div>
                  <div><dt className="text-muted">Days of cover</dt><dd className="num font-medium">{a.daysOfCover === null ? '—' : fmt.dec1(a.daysOfCover)}</dd></div>
                </dl>
              </CardBody>
            </Card>
          </motion.div>

          <Card className="xl:col-span-2">
            <CardHeader title="Projected stock without a new order" description="On-hand units drawn down by forecast demand" />
            <CardBody>
              <ChartFrame
                height={220}
                summary={`Projected stock falls from ${fmt.int(product.stockOnHand)} units${a.depletionDate ? `, reaching zero around ${fmt.date(a.depletionDate)}` : ''}. Reorder point is ${fmt.int(a.reorderPoint)}.`}
                table={{ columns: ['Date', 'Projected stock'], rows: projection.map((r) => [fmt.shortDate(r.date), fmt.dec1(r.stock)]) }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart key={product.id} data={projection} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                    <CartesianGrid {...GRID} />
                    <XAxis dataKey="date" {...AXIS} tickFormatter={(d: string) => fmt.shortDate(d)} minTickGap={16} />
                    <YAxis {...AXIS} width={40} allowDecimals={false} />
                    <Tooltip content={({ active, payload, label }) => active && payload?.length ? <ChartTooltip title={fmt.date(String(label))} rows={[{ label: 'Projected stock', value: fmt.dec1(Number(payload[0].value)), color: color.info }]} /> : null} />
                    <ReferenceLine y={a.reorderPoint} stroke={color.warning} strokeDasharray="4 3" label={{ value: `Reorder point ${a.reorderPoint}`, position: 'insideTopRight', fill: '#8A5A12', fontSize: 11 }} />
                    <Area type="monotone" dataKey="stock" stroke={viz.series} strokeWidth={2} fill={viz.band} fillOpacity={0.4} isAnimationActive={animate} animationDuration={chartMs} />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartFrame>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Model" description="Linear trend × day-of-week seasonality" />
            <CardBody>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
                <div>
                  <dt className="text-muted">Backtest accuracy</dt>
                  <dd className="num font-medium">{model.backtestAccuracy === null ? 'Not enough history' : fmt.pct(model.backtestAccuracy, 0)}</dd>
                </div>
                <div><dt className="text-muted">Trend</dt><dd className="num font-medium">{model.trendPerDay >= 0 ? '+' : '−'}{fmt.dec1(Math.abs(model.trendPerDay * 7))} units/week</dd></div>
                <div><dt className="text-muted">Days of history</dt><dd className="num font-medium">{model.observations}</dd></div>
                <div><dt className="text-muted">Service level</dt><dd className="num font-medium">{SERVICE_Z === 1.65 ? '95%' : SERVICE_Z}</dd></div>
              </dl>
              <p className="mt-2 text-xs text-muted">Accuracy compares weekly totals over the last 14 days with a model trained only on earlier days.</p>
              <h3 className="mt-5 text-[13px] font-semibold">Weekly pattern</h3>
              <ChartFrame
                height={130}
                summary={`Demand index by weekday, 100 is average: ${seasonality.map((s) => `${s.day} ${s.index}`).join(', ')}.`}
                table={{ columns: ['Day', 'Index (100 = average)'], rows: seasonality.map((s) => [s.day, s.index]) }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={seasonality} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                    <XAxis dataKey="day" {...AXIS} />
                    <YAxis hide domain={[0, 'dataMax']} />
                    <ReferenceLine y={100} stroke={viz.axis} strokeDasharray="2 3" />
                    <Tooltip cursor={{ fill: viz.cursor, fillOpacity: 0.04 }} content={({ active, payload }) => active && payload?.length ? <ChartTooltip title={String(payload[0].payload.day)} rows={[{ label: 'Index', value: String(payload[0].value) }]} /> : null} />
                    <Bar dataKey="index" fill={viz.series} radius={[4, 4, 0, 0]} isAnimationActive={animate} animationDuration={chartMs} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartFrame>
            </CardBody>
          </Card>
        </div>
      )}

      {product && supplier && a && (
        <DraftPoConfirm
          open={ordering}
          onOpenChange={setOrdering}
          plans={[{ supplierId: supplier.id, supplierName: supplier.name, lines: [{ productId: product.id, productName: product.name, quantity: a.recommendedQty, unitCost: product.unitCost }] }]}
          onCreated={(pos) => navigate(`/app/procurement?po=${pos[0].id}`)}
        />
      )}
    </>
  );
}
