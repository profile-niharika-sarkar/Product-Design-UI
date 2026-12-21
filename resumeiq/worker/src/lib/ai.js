import { ApiError } from './errors.js';
import { assertAiConfigured } from '../ai/client.js';

/** Runs one AI operation under the per-minute limit and the per-day quota, and records its token use. */
export async function withAi(c, operation, run) {
  assertAiConfigured(c.env);
  const db = c.get('db');
  if (c.env.AI_LIMITER) {
    const { success } = await c.env.AI_LIMITER.limit({ key: db.userId });
    if (!success) throw new ApiError(429, 'rate_limited', 'Too many AI requests at once. Wait a minute and try again.');
  }
  const usageId = await db.rpc('consume_ai_quota', { p_operation: operation, p_daily_limit: Number(c.env.AI_DAILY_LIMIT) || 40 });
  if (!usageId) throw new ApiError(429, 'daily_limit', "You have reached today's AI limit. It frees up over the next 24 hours.");
  const { usage, model, ...result } = await run();
  c.executionCtx.waitUntil(db.rpc('record_ai_tokens', { p_id: usageId, p_model: model, p_input: usage.input, p_output: usage.output })
    .catch(() => {}));
  return result;
}
