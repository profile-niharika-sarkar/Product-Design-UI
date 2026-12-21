import { ApiError } from '../lib/errors.js';
import { conform, looksRight } from './conform.js';

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const RETRYABLE = new Set([408, 409, 429, 500, 502, 503, 504]);

const isOpenAi = (env) => env.AI_PROVIDER === 'openai';
export const aiConfigured = (env) => Boolean(isOpenAi(env) ? env.OPENAI_API_KEY : env.AI);

export function assertAiConfigured(env) {
  if (!aiConfigured(env)) throw new ApiError(503, 'ai_not_configured', 'AI features are not set up on the server. See docs/DEPLOYMENT.md.');
}

/**
 * One structured-output call. Returns { data, model, usage }.
 * AI_PROVIDER picks the service: "workers-ai" (default) or "openai".
 */
export async function callModel(env, request) {
  assertAiConfigured(env);
  return isOpenAi(env) ? callOpenAi(env, request) : callWorkersAi(env, request);
}

async function callWorkersAi(env, { name, schema, system, input, maxTokens }) {
  const model = env.WORKERS_AI_MODEL;
  // The model's context window covers the input and the reply together. Three characters per token is a cautious estimate.
  const room = (Number(env.WORKERS_AI_CONTEXT) || 24000) - Math.ceil((system.length + input.length + JSON.stringify(schema).length) / 3);
  if (room < 1000) throw new ApiError(422, 'ai_too_long', 'This is too long for the AI model. Shorten the text and try again.');
  const limit = Math.min(maxTokens, room);
  const usage = { input: 0, output: 0 };
  let unreadable = 0;

  for (let attempt = 0; ; attempt += 1) {
    let out;
    try {
      out = await env.AI.run(model, {
        messages: [{ role: 'system', content: `${system}\n\nReply with JSON only.` }, { role: 'user', content: input }],
        response_format: { type: 'json_schema', json_schema: schema },
        max_tokens: limit,
        temperature: 0.2,
      }, { signal: AbortSignal.timeout(90_000) });
    } catch (e) {
      const message = String(e?.message);
      console.error(JSON.stringify({ at: 'workers-ai', operation: name, error: e?.name, code: message.match(/\b\d{4}\b/)?.[0] }));
      if (/\b(3036|4006)\b|daily free allocation/i.test(message)) {
        throw new ApiError(429, 'ai_allowance_used', "Today's free AI allowance for ResumeIQ is used up. It resets at 00:00 UTC. Editing, scoring and exports still work.");
      }
      if (e?.name === 'TimeoutError' || e?.name === 'AbortError') throw new ApiError(504, 'ai_unavailable', 'The AI service took too long. Try again in a moment.');
      if (attempt < 2) { await sleep(500 * 2 ** attempt); continue; }
      throw new ApiError(502, 'ai_error', 'The AI service returned an error. Try again in a moment.');
    }
    // Most models answer in "response"; newer ones use the chat-completions shape.
    const raw = out?.response ?? out?.choices?.[0]?.message?.content;
    usage.input += out?.usage?.prompt_tokens ?? 0;
    usage.output += out?.usage?.completion_tokens ?? 0;
    const data = typeof raw === 'string' ? parseJson(raw) : raw;
    if (looksRight(data, schema)) return { data: conform(data, schema), model, usage };

    if (out?.choices?.[0]?.finish_reason === 'length' || out?.usage?.completion_tokens >= limit) {
      throw new ApiError(422, 'ai_too_long', 'The result was too long to complete. Shorten the input and try again.');
    }
    console.error(JSON.stringify({ at: 'workers-ai', operation: name, error: 'invalid_json' }));
    // Each repeat spends the shared allowance, so an unusable reply is retried only once.
    unreadable += 1;
    if (unreadable > 1) throw new ApiError(502, 'ai_error', 'The AI returned an unreadable result. Try again.');
  }
}

/** Reads JSON that may be wrapped in a code fence or a sentence. */
function parseJson(text) {
  try { return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { return null; }
}

async function callOpenAi(env, { name, schema, system, input, maxTokens }) {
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
