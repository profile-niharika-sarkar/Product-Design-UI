// Prints a summary of the generated demo data. Useful when tuning the seed.
import { analyzeAll } from '../src/domain/inventory.ts';
import { onOrderByProduct } from '../src/domain/procurement.ts';
import { periodFor } from '../src/domain/dates.ts';
import { totals } from '../src/domain/metrics.ts';
import { generateDataset, generateOrders } from '../src/data/seed.ts';

const now = new Date();
const orders = generateOrders(now);
const d = generateDataset(now, orders);
const a = analyzeAll(d.products, d.suppliers, orders, onOrderByProduct(d.purchaseOrders), now);
const counts: Record<string, number> = {};
for (const x of a.values()) counts[x.status] = (counts[x.status] ?? 0) + 1;
const { current, previous } = periodFor('30d', now);
console.log({ orders: orders.length, statuses: counts, reorder: [...a.values()].filter((x) => x.needsReorder).length,
  risk: [...a.values()].filter((x) => x.stockoutRisk).length,
  declining: [...a.values()].filter((x) => (x.demandChange ?? 0) <= -0.15).length,
  last30: totals(orders, current), prev30: totals(orders, previous),
  accuracy: [...a.values()].slice(0, 6).map((x) => x.forecast.model.backtestAccuracy?.toFixed(2)) });
