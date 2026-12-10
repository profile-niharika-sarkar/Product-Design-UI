import { addDays, dayKey, startOfDayUTC } from './dates.ts';
import { forecastDemand, sumForecast, type ForecastResult } from './forecast.ts';
import type { Order, Product, Supplier } from './types.ts';

export type StockStatus = 'healthy' | 'low' | 'out' | 'overstock';

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  healthy: 'Healthy',
  low: 'Low stock',
  out: 'Out of stock',
  overstock: 'Overstock',
};

/** Validated categorical order (see docs/DESIGN_SYSTEM.md): adjacent pairs stay distinguishable for CVD. */
export const STOCK_STATUS_ORDER: StockStatus[] = ['healthy', 'low', 'overstock', 'out'];

/** Service level used for safety stock: z for ~95% cycle service. */
export const SERVICE_Z = 1.65;
/** Days between replenishment reviews: orders cover lead time plus this window. */
export const REVIEW_DAYS = 14;
/** Above this many days of cover, stock is flagged as overstock. */
export const OVERSTOCK_DAYS = 120;
/** Days of history used for demand analysis. */
export const HISTORY_DAYS = 120;

export interface ProductAnalysis {
  productId: string;
  avgDailyDemand: number;
  /** Units sold in the last 28 days and the 28 days before. */
  last28: number;
  prior28: number;
  /** Change in demand, last 28 days vs prior 28 days. Null if prior was zero. */
  demandChange: number | null;
  daysOfCover: number | null;
  depletionDate: string | null;
  safetyStock: number;
  reorderPoint: number;
  onOrder: number;
  recommendedQty: number;
  status: StockStatus;
  needsReorder: boolean;
  /** Stockout expected before a new order could arrive. */
  stockoutRisk: boolean;
  forecast: ForecastResult;
}

/** Daily units per product for `days` days ending today (inclusive). */
/**
 * Units sold per product per day over the last `days` complete UTC days
 * (ending yesterday). Today's partial sales are left out: counting them as a
 * full day would drag the forecast and demand averages down.
 */
export function dailyUnitsByProduct(orders: Order[], now: Date, days = HISTORY_DAYS): { start: Date; series: Map<string, number[]> } {
  const start = addDays(startOfDayUTC(now), -days);
  const index = new Map<string, number>();
  for (let i = 0; i < days; i++) index.set(dayKey(addDays(start, i)), i);
  const series = new Map<string, number[]>();
  for (const o of orders) {
    const i = index.get(o.placedAt.slice(0, 10));
    if (i === undefined) continue;
    for (const it of o.items) {
      let arr = series.get(it.productId);
      if (!arr) {
        arr = Array(days).fill(0);
        series.set(it.productId, arr);
      }
      arr[i] += it.quantity;
    }
  }
  return { start, series };
}

export function analyzeProduct(
  product: Product,
  series: number[],
  seriesStart: Date,
  leadTimeDays: number,
  onOrder: number,
  now: Date,
): ProductAnalysis {
  const fc = forecastDemand(series, seriesStart, Math.max(28, leadTimeDays + REVIEW_DAYS));
  const last28 = series.slice(-28).reduce((s, v) => s + v, 0);
  const prior28 = series.slice(-56, -28).reduce((s, v) => s + v, 0);
  const avgDailyDemand = fc.forecast.length ? sumForecast(fc.forecast, 28) / 28 : last28 / 28;

  const lt = Math.max(1, leadTimeDays);
  const demandOverLead = fc.forecast.length ? sumForecast(fc.forecast, lt) : avgDailyDemand * lt;
  const demandOverCycle = fc.forecast.length ? sumForecast(fc.forecast, lt + REVIEW_DAYS) : avgDailyDemand * (lt + REVIEW_DAYS);
  const safetyStock = Math.ceil(SERVICE_Z * fc.model.sigma * Math.sqrt(lt));
  const reorderPoint = Math.ceil(demandOverLead + safetyStock);
  const position = product.stockOnHand + onOrder;
  const needsReorder = product.status === 'active' && avgDailyDemand > 0 && position <= reorderPoint;
  const recommendedQty = needsReorder ? Math.max(0, Math.ceil(demandOverCycle + safetyStock - position)) : 0;

  let depletionDate: string | null = null;
  if (product.stockOnHand <= 0) depletionDate = dayKey(now);
  else if (fc.forecast.length) {
    let remaining = product.stockOnHand;
    for (const p of fc.forecast) {
      remaining -= p.mean;
      if (remaining <= 0) {
        depletionDate = p.date;
        break;
      }
    }
  }
  const daysOfCover = avgDailyDemand > 0 ? product.stockOnHand / avgDailyDemand : null;

  let status: StockStatus = 'healthy';
  if (product.stockOnHand <= 0) status = 'out';
  else if (product.stockOnHand <= reorderPoint) status = 'low';
  else if (daysOfCover !== null && daysOfCover > OVERSTOCK_DAYS) status = 'overstock';

  const stockoutRisk = product.status === 'active' && avgDailyDemand > 0 && product.stockOnHand + onOrder < demandOverLead;

  return {
    productId: product.id,
    avgDailyDemand,
    last28,
    prior28,
    demandChange: prior28 > 0 ? (last28 - prior28) / prior28 : null,
    daysOfCover,
    depletionDate,
    safetyStock,
    reorderPoint,
    onOrder,
    recommendedQty,
    status,
    needsReorder,
    stockoutRisk,
    forecast: fc,
  };
}

export function analyzeAll(
  products: Product[],
  suppliers: Supplier[],
  orders: Order[],
  onOrder: Map<string, number>,
  now: Date,
): Map<string, ProductAnalysis> {
  const { start, series } = dailyUnitsByProduct(orders, now);
  const lead = new Map(suppliers.map((s) => [s.id, s.leadTimeDays]));
  const out = new Map<string, ProductAnalysis>();
  for (const p of products) {
    const s = series.get(p.id) ?? Array(HISTORY_DAYS).fill(0);
    out.set(p.id, analyzeProduct(p, s, start, lead.get(p.supplierId) ?? 14, onOrder.get(p.id) ?? 0, now));
  }
  return out;
}

export function inventoryValuation(products: Product[]): { cost: number; retail: number; units: number } {
  return products
    .filter((p) => p.status === 'active')
    .reduce(
      (acc, p) => ({
        cost: acc.cost + Math.max(0, p.stockOnHand) * p.unitCost,
        retail: acc.retail + Math.max(0, p.stockOnHand) * p.unitPrice,
        units: acc.units + Math.max(0, p.stockOnHand),
      }),
      { cost: 0, retail: 0, units: 0 },
    );
}

export function margin(p: Pick<Product, 'unitCost' | 'unitPrice'>): number {
  return p.unitPrice > 0 ? (p.unitPrice - p.unitCost) / p.unitPrice : 0;
}
