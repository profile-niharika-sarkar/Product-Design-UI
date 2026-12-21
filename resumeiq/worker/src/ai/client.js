import { ApiError } from '../lib/errors.js';

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const RETRYABLE = new Set([408, 409, 429, 500, 502, 503, 504]);

export function assertAiConfigured(env) {
  if (!env.OPENAI_API_KEY) {
    throw new ApiError(503, 'ai_not_configured', 'AI features need an OpenAI API key on the server. See docs/DEPLOYMENT.md.');
  }
}

/** One structured-output call. Returns { data, usage }. Retries transient failures twice. */
export async function callModel(env, { name, schema, system, input, maxTokens }) {
  assertAiConfigured(env);
  const url = `${(env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`;
  const body = JSON.stringify({
    model: env.OPENAI_MODEL,
    messages: [{ role: 'system', content: system }, { role: 'user', content: input }],
    response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } },
    max_completion_tokens: maxTokens,
    store: false,
    ...(env.OPENAI_REASONING_EFFORT && { reasoning_effort: env.OPENAI_REASONING_EFFORT }),
  });

  for (let attempt = 0; ; attempt += 1) {
    let res;
    try {
      res = await fetch(url, {
        method: 'POST', body, signal: AbortSignal.timeout(90_000),
        headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      });
    } catch (e) {
      // A timeout is not retried: the user has already waited, and the call may have been billed.
      if (attempt < 2 && e.name !== 'TimeoutError') { await sleep(500 * 2 ** attempt); continue; }
      console.error(JSON.stringify({ at: 'openai', operation: name, error: e.name }));
      throw new ApiError(504, 'ai_unavailable', 'The AI service did not respond. Try again in a moment.');
    }
    if (!res.ok) {
      const { error = {} } = await res.json().catch(() => ({}));
      const noCredit = error.code === 'insufficient_quota';
      if (RETRYABLE.has(res.status) && !noCredit && attempt < 2) {
        const wait = Number(res.headers.get('retry-after')) * 1000;
        await sleep(wait > 0 ? Math.min(wait, 8000) : 500 * 2 ** attempt);
        continue;
      }
      console.error(JSON.stringify({ at: 'openai', operation: name, status: res.status, code: error.code, type: error.type }));
      if (res.status === 401 || res.status === 403) throw new ApiError(502, 'ai_config', 'The OpenAI API key was rejected. Check the server configuration.');
      if (noCredit) throw new ApiError(502, 'ai_no_credit', 'The OpenAI account has no remaining credit.');
      if (res.status === 404) throw new ApiError(502, 'ai_config', 'The configured OpenAI model is not available to this account.');
      throw new ApiError(502, 'ai_error', 'The AI service returned an error. Try again in a moment.');
    }
    const out = await res.json();
    const choice = out.choices?.[0];
    if (choice?.message?.refusal) throw new ApiError(422, 'ai_refused', 'The AI declined to process this content.');
    if (choice?.finish_reason === 'length') throw new ApiError(422, 'ai_too_long', 'The result was too long to complete. Shorten the input and try again.');
    let data;
    try { data = JSON.parse(choice.message.content); } catch {
      console.error(JSON.stringify({ at: 'openai', operation: name, error: 'invalid_json', finish: choice?.finish_reason }));
      throw new ApiError(502, 'ai_error', 'The AI returned an unreadable result. Try again.');
    }
    return { data, model: out.model ?? env.OPENAI_MODEL, usage: { input: out.usage?.prompt_tokens ?? 0, output: out.usage?.completion_tokens ?? 0 } };
  }
}
