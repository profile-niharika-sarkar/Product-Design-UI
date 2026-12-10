// The grounded analyst: routes a question to a retrieval function, computes the
// answer from records, and returns structured output with a source for every claim.
// Pure TypeScript with no browser APIs: also runs inside the assistant edge function.

import { periodFor, RANGE_LABELS, type RangePreset } from '../domain/dates.ts';
import { fmt } from '../domain/format.ts';
import { inventoryValuation, STOCK_STATUS_LABELS, type ProductAnalysis } from '../domain/inventory.ts';
import { categoryPerformance, productPerformance, totals } from '../domain/metrics.ts';
import { daysLate, deliveryState, poTotal } from '../domain/procurement.ts';
import type { Category, Order, Product, PurchaseOrder, Supplier } from '../domain/types.ts';
import type { AssistantAction, AssistantAnswer, Insight, Intent, Source } from './schema.ts';

export interface AnalystContext {
  products: Product[];
  suppliers: Supplier[];
  categories: Category[];
  orders: Order[];
  purchaseOrders: PurchaseOrder[];
  analysis: Map<string, ProductAnalysis>;
  now: Date;
}

const RULES: { intent: Intent; patterns: RegExp[] }[] = [
  { intent: 'supplier_delays', patterns: [/supplier/i, /deliver/i, /late|delay|overdue|on[- ]time/i] },
  { intent: 'replenishment', patterns: [/replenish|reorder|restock|re-order|purchase order|need(s)? (to be )?order/i] },
  { intent: 'stockout_risk', patterns: [/stock ?out|run(ning)? out|out of stock|at risk|shortage/i] },
  { intent: 'declining_demand', patterns: [/declin|drop|falling|slow(ing|er)?|decreas|down ?trend|losing/i] },
  { intent: 'best_sellers', patterns: [/best|top|most popular|highest|bestsell|best-sell|selling/i] },
  { intent: 'inventory_valuation', patterns: [/valu|worth|stock value|inventory value|capital/i] },
  { intent: 'category_performance', patterns: [/categor|department|segment/i] },
];

export function detectPeriod(q: string): RangePreset {
  if (/(7|seven)[- ]day|last week|this week|past week/i.test(q)) return '7d';
  if (/90|quarter|three months|3 months/i.test(q)) return '90d';
  return '30d';
}

export function findProduct(q: string, products: Product[]): Product | undefined {
  const lower = q.toLowerCase();
  const bySku = products.find((p) => lower.includes(p.sku.toLowerCase()));
  if (bySku) return bySku;
  // Match on distinctive words of a product name (at least two, or one long word).
  let best: { p: Product; score: number } | undefined;
  for (const p of products) {
    const words = p.name.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 3);
    const score = words.filter((w) => lower.includes(w)).length;
    if (score > (best?.score ?? 0)) best = { p, score };
  }
  return best && (best.score >= 2 || (best.score === 1 && best.p.name.split(' ').some((w) => w.length >= 7 && lower.includes(w.toLowerCase())))) ? best.p : undefined;
}

export function routeQuestion(q: string, products: Product[]): Intent {
  // A supplier question needs the supplier word plus a delivery word.
  const supplierRule = RULES[0];
  if (supplierRule.patterns[0].test(q) && (supplierRule.patterns[1].test(q) || supplierRule.patterns[2].test(q))) return 'supplier_delays';
  if (/(late|delayed|overdue) (deliver|order|purchase)/i.test(q)) return 'supplier_delays';
  for (const r of RULES.slice(1)) if (r.patterns.some((p) => p.test(q))) return r.intent;
  if (findProduct(q, products)) return 'product_lookup';
  return 'help';
}

const productSource = (p: Product): Source => ({ type: 'product', id: p.id, label: `${p.name} (${p.sku})`, href: `/app/inventory?product=${p.id}` });
const supplierSource = (s: Supplier): Source => ({ type: 'supplier', id: s.id, label: s.name, href: `/app/suppliers?supplier=${s.id}` });
const poSource = (po: PurchaseOrder): Source => ({ type: 'purchase_order', id: po.id, label: po.poNumber, href: `/app/procurement?po=${po.id}` });
const ordersSource = (label: string, preset: RangePreset): Source => ({ type: 'orders', id: `orders-${preset}`, label, href: `/app/sales?range=${preset}` });

function dedupe(sources: Source[]): Source[] {
  const seen = new Set<string>();
  return sources.filter((s) => (seen.has(s.type + s.id) ? false : (seen.add(s.type + s.id), true)));
}

function base(intent: Intent, ctx: AnalystContext, rest: Partial<AssistantAnswer>): AssistantAnswer {
  const insights = rest.insights ?? [];
  return {
    intent,
    summary: rest.summary ?? '',
    insights,
    sources: dedupe([...(rest.sources ?? []), ...insights.flatMap((i) => i.sources)]).slice(0, 24),
    followUps: rest.followUps ?? [],
    action: rest.action,
    generatedBy: 'built-in',
    grounding: rest.grounding ?? 'records',
    asOf: ctx.now.toISOString(),
    period: rest.period,
  };
}

function replenishment(ctx: AnalystContext): AssistantAnswer {
  const byId = new Map(ctx.products.map((p) => [p.id, p]));
  const sup = new Map(ctx.suppliers.map((s) => [s.id, s]));
  const needs = [...ctx.analysis.values()]
    .filter((a) => a.needsReorder && a.recommendedQty > 0)
    .sort((a, b) => (a.daysOfCover ?? 0) - (b.daysOfCover ?? 0));
  if (!needs.length) {
    return base('replenishment', ctx, {
      summary: 'No active product is at or below its reorder point once open purchase orders are counted. Nothing needs ordering today.',
      sources: [{ type: 'inventory', id: 'all', label: 'Inventory analysis, all products', href: '/app/inventory' }],
      followUps: ['Which products are at risk of stocking out?', 'Which products have declining demand?'],
    });
  }
  const insights: Insight[] = needs.slice(0, 6).map((a) => {
    const p = byId.get(a.productId)!;
    const s = sup.get(p.supplierId);
    return {
      id: `rep-${p.id}`,
      title: `${p.name}: order ${fmt.int(a.recommendedQty)} units`,
      detail: `${fmt.int(p.stockOnHand)} on hand${a.onOrder ? ` and ${fmt.int(a.onOrder)} on order` : ''}, against a reorder point of ${fmt.int(a.reorderPoint)}. Forecast demand is ${fmt.dec1(a.avgDailyDemand)} units a day and ${s?.name ?? 'the supplier'} takes ${s?.leadTimeDays ?? '?'} days to deliver.`,
      metric: { label: 'Days of cover', value: a.daysOfCover === null ? '—' : fmt.dec1(a.daysOfCover) },
      sources: [productSource(p), ...(s ? [supplierSource(s)] : [])],
    };
  });
  // Group the recommendation into one draft PO per supplier.
  const groups = new Map<string, AssistantAction['orders'][number]>();
  for (const a of needs) {
    const p = byId.get(a.productId)!;
    const s = sup.get(p.supplierId);
    if (!s) continue;
    const g = groups.get(s.id) ?? { supplierId: s.id, supplierName: s.name, lines: [] };
    g.lines.push({ productId: p.id, productName: p.name, quantity: a.recommendedQty, unitCost: p.unitCost });
    groups.set(s.id, g);
  }
  const orders = [...groups.values()];
  const value = orders.reduce((sum, o) => sum + o.lines.reduce((x, l) => x + l.quantity * l.unitCost, 0), 0);
  return base('replenishment', ctx, {
    summary: `${needs.length} product${needs.length === 1 ? '' : 's'} ${needs.length === 1 ? 'is' : 'are'} at or below the reorder point after counting open purchase orders. Ordering the recommended quantities would cost about ${fmt.currency(value)} at current unit costs, across ${orders.length} supplier${orders.length === 1 ? '' : 's'}.`,
    insights,
    followUps: ['Which suppliers have delayed deliveries?', 'Which products are at risk of stocking out?'],
    action: {
      kind: 'create_draft_pos',
      label: `Create ${orders.length} draft purchase order${orders.length === 1 ? '' : 's'}`,
      description: 'Drafts are not sent to suppliers. You can review and edit them in Procurement before submitting.',
      orders,
    },
  });
}

function bestSellers(ctx: AnalystContext, preset: RangePreset): AssistantAnswer {
  const { current, previous } = periodFor(preset, ctx.now);
  const perf = productPerformance(ctx.orders, current, previous);
  const byId = new Map(ctx.products.map((p) => [p.id, p]));
  const top = perf.slice(0, 5);
  const t = totals(ctx.orders, current);
  if (!top.length) {
    return base('best_sellers', ctx, { summary: `There are no sales recorded in the ${RANGE_LABELS[preset].toLowerCase()}.`, period: RANGE_LABELS[preset] });
  }
  const share = top.reduce((s, p) => s + p.revenue, 0) / (t.revenue || 1);
  return base('best_sellers', ctx, {
    period: RANGE_LABELS[preset],
    summary: `Your top product in the ${RANGE_LABELS[preset].toLowerCase()} was ${byId.get(top[0].productId)?.name ?? 'unknown'} with ${fmt.currency(top[0].revenue)} in revenue. The top five together made ${fmt.pct(share)} of total revenue (${fmt.currency(t.revenue)}).`,
    insights: [
      {
        id: 'top-chart',
        title: `Top 5 products by revenue, ${RANGE_LABELS[preset].toLowerCase()}`,
        detail: top
          .map((p) => {
            const move = p.previousRank === null ? 'new to the ranking' : p.previousRank === p.rank ? 'same rank as before' : p.previousRank > p.rank ? `up from #${p.previousRank}` : `down from #${p.previousRank}`;
            return `#${p.rank} ${byId.get(p.productId)?.name}: ${fmt.currency(p.revenue)}, ${fmt.int(p.units)} units (${move}).`;
          })
          .join(' '),
        chart: { kind: 'bar', unit: 'currency', points: top.map((p) => ({ label: byId.get(p.productId)?.name ?? p.productId, value: p.revenue })) },
        sources: [ordersSource(`Orders, ${RANGE_LABELS[preset].toLowerCase()}`, preset), ...top.map((p) => productSource(byId.get(p.productId)!))],
      },
    ],
    followUps: ['Which products have declining demand?', 'How are categories performing?'],
  });
}

function declining(ctx: AnalystContext): AssistantAnswer {
  const byId = new Map(ctx.products.map((p) => [p.id, p]));
  const rows = [...ctx.analysis.values()]
    .filter((a) => a.demandChange !== null && a.demandChange <= -0.15 && a.prior28 >= 20 && byId.get(a.productId)?.status === 'active')
    .sort((a, b) => (a.demandChange ?? 0) - (b.demandChange ?? 0));
  if (!rows.length) {
    return base('declining_demand', ctx, {
      summary: 'No active product sold 15% or more fewer units in the last 28 days than in the 28 days before.',
      sources: [ordersSource('Orders, last 56 days', '90d')],
      followUps: ['What were my best-selling products?'],
    });
  }
  return base('declining_demand', ctx, {
    period: 'Last 28 days vs the 28 days before',
    summary: `${rows.length} product${rows.length === 1 ? ' has' : 's have'} declining demand: unit sales in the last 28 days fell by 15% or more against the previous 28 days. ${rows.filter((r) => ctx.analysis.get(r.productId)?.status === 'overstock').length} of them are also overstocked, which ties up cash.`,
    insights: rows.slice(0, 6).map((a) => {
      const p = byId.get(a.productId)!;
      return {
        id: `dec-${p.id}`,
        title: `${p.name}: ${fmt.signedPct(a.demandChange!)}`,
        detail: `${fmt.int(a.last28)} units in the last 28 days, down from ${fmt.int(a.prior28)}. ${fmt.int(p.stockOnHand)} on hand (${STOCK_STATUS_LABELS[a.status].toLowerCase()})${a.daysOfCover !== null ? `, about ${fmt.int(a.daysOfCover)} days of cover at the forecast rate` : ''}.`,
        metric: { label: 'Change in units', value: fmt.signedPct(a.demandChange!) },
        chart: { kind: 'bar', unit: 'units', points: [{ label: 'Prior 28 days', value: a.prior28 }, { label: 'Last 28 days', value: a.last28 }] },
        sources: [productSource(p)],
      };
    }),
    sources: [ordersSource('Orders, last 56 days', '90d')],
    followUps: ['What is my current inventory valuation?', 'What were my best-selling products?'],
  });
}

function supplierDelays(ctx: AnalystContext): AssistantAnswer {
  const sup = new Map(ctx.suppliers.map((s) => [s.id, s]));
  const overdue = ctx.purchaseOrders.filter((po) => deliveryState(po, ctx.now) === 'overdue');
  const delivered = ctx.purchaseOrders.filter((po) => po.receivedAt && po.expectedAt);
  const stats = ctx.suppliers
    .map((s) => {
      const d = delivered.filter((po) => po.supplierId === s.id);
      const late = d.filter((po) => deliveryState(po, ctx.now) === 'late');
      return { s, delivered: d.length, late: late.length, onTime: d.length ? (d.length - late.length) / d.length : null, avgLate: late.length ? late.reduce((x, po) => x + daysLate(po, ctx.now), 0) / late.length : 0 };
    })
    .filter((x) => x.delivered > 0)
    .sort((a, b) => (a.onTime ?? 1) - (b.onTime ?? 1));
  const insights: Insight[] = overdue.map((po) => {
    const s = sup.get(po.supplierId);
    return {
      id: `od-${po.id}`,
      title: `${po.poNumber} from ${s?.name ?? 'supplier'} is ${daysLate(po, ctx.now)} days overdue`,
      detail: `Expected ${fmt.date(po.expectedAt!)}, currently ${po.status.replace('_', ' ')}. Order value ${fmt.currency(poTotal(po))}.${s ? ` Contact ${s.contactName} (${s.email}).` : ''}`,
      metric: { label: 'Days overdue', value: String(daysLate(po, ctx.now)) },
      sources: [poSource(po), ...(s ? [supplierSource(s)] : [])],
    };
  });
  insights.push({
    id: 'ontime',
    title: 'On-time delivery rate by supplier',
    detail: stats.map((x) => `${x.s.name}: ${x.onTime === null ? 'no deliveries' : fmt.pct(x.onTime, 0)} on time across ${x.delivered} deliveries${x.late ? `, late ones averaged ${fmt.dec1(x.avgLate)} days` : ''}.`).join(' '),
    chart: { kind: 'bar', unit: 'percent', points: stats.map((x) => ({ label: x.s.name, value: Math.round((x.onTime ?? 0) * 100) })) },
    sources: stats.map((x) => supplierSource(x.s)),
  });
  const worst = stats[0];
  return base('supplier_delays', ctx, {
    summary: `${overdue.length ? `${overdue.length} open purchase order${overdue.length === 1 ? ' is' : 's are'} overdue.` : 'No open purchase orders are overdue.'} ${worst && worst.onTime !== null && worst.onTime < 1 ? `${worst.s.name} has the weakest record: ${fmt.pct(worst.onTime, 0)} of its ${worst.delivered} deliveries arrived on time.` : 'Every supplier has delivered on time so far.'}`,
    insights,
    followUps: ['Which products need replenishment?', 'Which products are at risk of stocking out?'],
  });
}

function valuation(ctx: AnalystContext): AssistantAnswer {
  const v = inventoryValuation(ctx.products);
  const byCat = ctx.categories
    .map((c) => ({ c, v: inventoryValuation(ctx.products.filter((p) => p.categoryId === c.id)).cost }))
    .sort((a, b) => b.v - a.v);
  const overstock = ctx.products.filter((p) => ctx.analysis.get(p.id)?.status === 'overstock' && p.status === 'active');
  const overstockValue = inventoryValuation(overstock).cost;
  return base('inventory_valuation', ctx, {
    summary: `Your inventory is worth ${fmt.currency(v.cost)} at cost (${fmt.currency(v.retail)} at retail prices), across ${fmt.int(v.units)} units of active products. ${overstock.length ? `${fmt.currency(overstockValue)} of that (${fmt.pct(overstockValue / (v.cost || 1))}) sits in ${overstock.length} overstocked product${overstock.length === 1 ? '' : 's'}.` : ''}`,
    insights: [
      {
        id: 'val-cat',
        title: 'Inventory value at cost by category',
        detail: byCat.map((x) => `${x.c.name}: ${fmt.currency(x.v)}.`).join(' '),
        chart: { kind: 'bar', unit: 'currency', points: byCat.map((x) => ({ label: x.c.name, value: Math.round(x.v) })) },
        sources: [{ type: 'inventory', id: 'all', label: 'Stock on hand × unit cost, all active products', href: '/app/inventory' }],
      },
      ...(overstock.length
        ? [{
            id: 'val-over',
            title: 'Overstocked products',
            detail: overstock.map((p) => `${p.name}: ${fmt.int(p.stockOnHand)} units, ${fmt.currency(p.stockOnHand * p.unitCost)} at cost.`).join(' '),
            sources: overstock.map(productSource),
          }]
        : []),
    ],
    followUps: ['Which products have declining demand?', 'Which products need replenishment?'],
  });
}

function stockoutRisk(ctx: AnalystContext): AssistantAnswer {
  const byId = new Map(ctx.products.map((p) => [p.id, p]));
  const out = ctx.products.filter((p) => p.status === 'active' && p.stockOnHand <= 0);
  const risk = [...ctx.analysis.values()].filter((a) => a.stockoutRisk && (byId.get(a.productId)?.stockOnHand ?? 0) > 0).sort((a, b) => (a.daysOfCover ?? 0) - (b.daysOfCover ?? 0));
  return base('stockout_risk', ctx, {
    summary: `${out.length} product${out.length === 1 ? ' is' : 's are'} out of stock now, and ${risk.length} more ${risk.length === 1 ? 'is' : 'are'} expected to run out before a new delivery could arrive, even counting open purchase orders.`,
    insights: [
      ...out.map((p) => ({
        id: `out-${p.id}`,
        title: `${p.name} is out of stock`,
        detail: `Forecast demand is ${fmt.dec1(ctx.analysis.get(p.id)?.avgDailyDemand ?? 0)} units a day, so each day without stock loses about ${fmt.currency((ctx.analysis.get(p.id)?.avgDailyDemand ?? 0) * p.unitPrice)} in sales.`,
        metric: { label: 'On hand', value: '0' },
        sources: [productSource(p)],
      })),
      ...risk.slice(0, 5).map((a) => {
        const p = byId.get(a.productId)!;
        return {
          id: `risk-${p.id}`,
          title: `${p.name}: about ${fmt.dec1(a.daysOfCover ?? 0)} days of cover`,
          detail: `${fmt.int(p.stockOnHand)} on hand${a.onOrder ? ` and ${fmt.int(a.onOrder)} on order` : ''}; expected to run out around ${a.depletionDate ? fmt.date(a.depletionDate) : 'soon'}.`,
          metric: { label: 'Days of cover', value: fmt.dec1(a.daysOfCover ?? 0) },
          sources: [productSource(p)],
        };
      }),
    ].slice(0, 8),
    followUps: ['Which products need replenishment?', 'Which suppliers have delayed deliveries?'],
  });
}

function categories(ctx: AnalystContext, preset: RangePreset): AssistantAnswer {
  const { current, previous } = periodFor(preset, ctx.now);
  const cats = categoryPerformance(productPerformance(ctx.orders, current, previous), ctx.products, ctx.categories);
  const growth = cats.filter((c) => c.previousRevenue > 0).map((c) => ({ ...c, change: (c.revenue - c.previousRevenue) / c.previousRevenue })).sort((a, b) => b.change - a.change);
  return base('category_performance', ctx, {
    period: RANGE_LABELS[preset],
    summary: `${cats[0]?.name ?? 'No category'} led revenue in the ${RANGE_LABELS[preset].toLowerCase()} with ${fmt.currency(cats[0]?.revenue ?? 0)}. ${growth[0] ? `${growth[0].name} grew fastest (${fmt.signedPct(growth[0].change)}) and ${growth[growth.length - 1].name} changed least (${fmt.signedPct(growth[growth.length - 1].change)}) against the previous period.` : ''}`,
    insights: [{
      id: 'cat',
      title: `Revenue by category, ${RANGE_LABELS[preset].toLowerCase()}`,
      detail: cats.map((c) => `${c.name}: ${fmt.currency(c.revenue)}, margin ${fmt.pct(c.revenue ? c.grossProfit / c.revenue : 0)}.`).join(' '),
      chart: { kind: 'bar', unit: 'currency', points: cats.map((c) => ({ label: c.name, value: Math.round(c.revenue) })) },
      sources: [ordersSource(`Orders, ${RANGE_LABELS[preset].toLowerCase()}`, preset)],
    }],
    followUps: ['What were my best-selling products?', 'Which products have declining demand?'],
  });
}

function productLookup(ctx: AnalystContext, p: Product): AssistantAnswer {
  const a = ctx.analysis.get(p.id);
  const s = ctx.suppliers.find((x) => x.id === p.supplierId);
  const { current, previous } = periodFor('30d', ctx.now);
  const t = totals(ctx.orders, current, (id) => id === p.id);
  const tp = totals(ctx.orders, previous, (id) => id === p.id);
  return base('product_lookup', ctx, {
    period: 'Last 30 days',
    summary: `${p.name} (${p.sku}) sold ${fmt.int(t.units)} units for ${fmt.currency(t.revenue)} in the last 30 days${tp.revenue ? `, ${fmt.signedPct((t.revenue - tp.revenue) / tp.revenue)} on the previous 30` : ''}. It has ${fmt.int(p.stockOnHand)} units on hand and is ${a ? STOCK_STATUS_LABELS[a.status].toLowerCase() : 'not analysed'}.`,
    insights: a
      ? [{
          id: `p-${p.id}`,
          title: a.needsReorder ? `Reorder ${fmt.int(a.recommendedQty)} units` : 'No reorder needed',
          detail: `Forecast demand ${fmt.dec1(a.avgDailyDemand)} a day; reorder point ${fmt.int(a.reorderPoint)} including ${fmt.int(a.safetyStock)} safety stock. ${s ? `${s.name} lead time is ${s.leadTimeDays} days.` : ''}`,
          metric: { label: 'Days of cover', value: a.daysOfCover === null ? '—' : fmt.dec1(a.daysOfCover) },
          chart: { kind: 'line', unit: 'units', points: a.forecast.history.slice(-12).map((h) => ({ label: fmt.shortDate(h.date), value: h.actual })) },
          sources: [productSource(p), ...(s ? [supplierSource(s)] : [])],
        }]
      : [],
    followUps: ['Which products need replenishment?'],
  });
}

function help(ctx: AnalystContext): AssistantAnswer {
  return base('help', ctx, {
    grounding: 'abstained',
    summary:
      'I can only answer questions your RetailMind records can support, and I couldn’t match this one to them. Try asking about replenishment, best sellers, declining demand, supplier delays, inventory value, stockout risk, category performance, or a specific product by name or SKU.',
    followUps: ['Which products need replenishment?', 'What were my best-selling products?', 'Which suppliers have delayed deliveries?'],
  });
}

export function answerWithIntent(intent: Intent, question: string, ctx: AnalystContext): AssistantAnswer {
  const preset = detectPeriod(question);
  switch (intent) {
    case 'replenishment': return replenishment(ctx);
    case 'best_sellers': return bestSellers(ctx, preset);
    case 'declining_demand': return declining(ctx);
    case 'supplier_delays': return supplierDelays(ctx);
    case 'inventory_valuation': return valuation(ctx);
    case 'stockout_risk': return stockoutRisk(ctx);
    case 'category_performance': return categories(ctx, preset);
    case 'product_lookup': {
      const p = findProduct(question, ctx.products);
      return p ? productLookup(ctx, p) : help(ctx);
    }
    default: return help(ctx);
  }
}

export function answerQuestion(question: string, ctx: AnalystContext): AssistantAnswer {
  return answerWithIntent(routeQuestion(question, ctx.products), question, ctx);
}

/** Every number that appears in a piece of text, normalised (commas and currency stripped). */
export function numbersIn(text: string): string[] {
  return (text.match(/-?\d[\d,]*(\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, '').replace(/\.0+$/, ''));
}

/**
 * Grounding check for LLM-reworded answers: every number in the new wording
 * must already appear in the record-derived answer. Otherwise we reject it.
 */
export function isGroundedRewrite(original: AssistantAnswer, rewrittenText: string): boolean {
  const allowed = new Set(numbersIn(JSON.stringify({ s: original.summary, i: original.insights })));
  return numbersIn(rewrittenText).every((n) => allowed.has(n));
}
