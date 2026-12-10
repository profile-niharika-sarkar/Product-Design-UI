import { z } from 'zod';

export const INTENTS = [
  'replenishment',
  'best_sellers',
  'declining_demand',
  'supplier_delays',
  'inventory_valuation',
  'stockout_risk',
  'category_performance',
  'product_lookup',
  'help',
] as const;
export type Intent = (typeof INTENTS)[number];

export const SourceSchema = z.object({
  type: z.enum(['product', 'supplier', 'purchase_order', 'orders', 'inventory']),
  id: z.string(),
  label: z.string(),
  href: z.string(),
});
export type Source = z.infer<typeof SourceSchema>;

export const ChartSchema = z.object({
  kind: z.enum(['bar', 'line']),
  unit: z.enum(['currency', 'units', 'percent', 'days']),
  points: z.array(z.object({ label: z.string(), value: z.number() })).max(12),
});

export const InsightSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(140),
  detail: z.string().max(600),
  metric: z.object({ label: z.string(), value: z.string() }).optional(),
  chart: ChartSchema.optional(),
  sources: z.array(SourceSchema),
});
export type Insight = z.infer<typeof InsightSchema>;

export const DraftPoSchema = z.object({
  supplierId: z.string(),
  supplierName: z.string(),
  lines: z.array(z.object({ productId: z.string(), productName: z.string(), quantity: z.number().int().positive(), unitCost: z.number().nonnegative() })).min(1),
});

export const ActionSchema = z.object({
  kind: z.literal('create_draft_pos'),
  label: z.string(),
  description: z.string(),
  orders: z.array(DraftPoSchema).min(1),
});
export type AssistantAction = z.infer<typeof ActionSchema>;

export const AnswerSchema = z.object({
  intent: z.enum(INTENTS),
  summary: z.string().min(1).max(900),
  insights: z.array(InsightSchema).max(8),
  sources: z.array(SourceSchema),
  followUps: z.array(z.string()).max(4),
  action: ActionSchema.optional(),
  /** How the wording was produced. Numbers always come from records either way. */
  generatedBy: z.enum(['built-in', 'llm']),
  /** 'abstained' when the question is outside what the records can answer. */
  grounding: z.enum(['records', 'abstained']),
  asOf: z.string(),
  period: z.string().optional(),
});
export type AssistantAnswer = z.infer<typeof AnswerSchema>;

/** What an LLM is allowed to change: wording only. Validated before use. */
export const LlmRewriteSchema = z.object({
  summary: z.string().min(1).max(900),
  insights: z.array(z.object({ id: z.string(), title: z.string().min(1).max(140), detail: z.string().max(600) })),
});
export type LlmRewrite = z.infer<typeof LlmRewriteSchema>;

export const SUGGESTED_QUESTIONS = [
  'Which products need replenishment?',
  'What were my best-selling products?',
  'Which products have declining demand?',
  'Which suppliers have delayed deliveries?',
  'What is my current inventory valuation?',
  'Which products are at risk of stocking out?',
];
