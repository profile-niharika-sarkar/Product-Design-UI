import { analyzeAll } from '@/domain/inventory.ts';
import { onOrderByProduct } from '@/domain/procurement.ts';
import { generateDataset, generateOrders } from '@/data/seed.ts';
import { answerQuestion, isGroundedRewrite, routeQuestion, type AnalystContext } from './analyst.ts';
import { AnswerSchema, SUGGESTED_QUESTIONS } from './schema.ts';

const now = new Date('2026-12-10T12:00:00Z');
const orders = generateOrders(now);
const d = generateDataset(now, orders);
const ctx: AnalystContext = {
  products: d.products, suppliers: d.suppliers, categories: d.categories, orders, purchaseOrders: d.purchaseOrders, now,
  analysis: analyzeAll(d.products, d.suppliers, orders, onOrderByProduct(d.purchaseOrders), now),
};

describe('grounded analyst', () => {
  it('routes the example questions to the right intents', () => {
    const intents = SUGGESTED_QUESTIONS.map((q) => routeQuestion(q, d.products));
    expect(intents).toEqual(['replenishment', 'best_sellers', 'declining_demand', 'supplier_delays', 'inventory_valuation', 'stockout_risk']);
  });

  it('produces schema-valid answers with sources for every suggested question', () => {
    for (const q of SUGGESTED_QUESTIONS) {
      const a = AnswerSchema.parse(answerQuestion(q, ctx));
      expect(a.grounding).toBe('records');
      expect(a.summary.length).toBeGreaterThan(20);
      a.insights.forEach((i) => expect(i.sources.length).toBeGreaterThan(0));
    }
  });

  it('finds replenishment needs, declining products and overdue POs in the demo data', () => {
    const rep = answerQuestion('Which products need replenishment?', ctx);
    expect(rep.action?.orders.length).toBeGreaterThan(0);
    expect(answerQuestion('Which products have declining demand?', ctx).insights.length).toBeGreaterThan(1);
    expect(answerQuestion('Which suppliers have delayed deliveries?', ctx).summary).toMatch(/overdue/);
  });

  it('matches the inventory valuation to stock × cost', () => {
    const expected = d.products.reduce((s, p) => s + p.stockOnHand * p.unitCost, 0);
    const a = answerQuestion('What is my current inventory valuation?', ctx);
    expect(a.summary).toContain(new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(expected));
  });

  it('abstains on questions the records cannot answer', () => {
    const a = answerQuestion('What will the weather be tomorrow?', ctx);
    expect(a.grounding).toBe('abstained');
    expect(a.insights).toEqual([]);
  });

  it('looks up a product by name', () => {
    expect(answerQuestion('How is the sourdough loaf doing?', ctx).intent).toBe('product_lookup');
  });

  it('rejects rewrites that introduce new numbers', () => {
    const a = answerQuestion('What is my current inventory valuation?', ctx);
    expect(isGroundedRewrite(a, a.summary)).toBe(true);
    expect(isGroundedRewrite(a, 'Your inventory is worth £999,999,123.')).toBe(false);
  });
});
