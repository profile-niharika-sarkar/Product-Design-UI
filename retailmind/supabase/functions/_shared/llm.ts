// Provider-independent LLM access. The assistant only asks a model for two
// narrow things: pick an intent from a fixed list, or reword an answer that
// was already computed from records. Both outputs are validated before use.
import Anthropic from 'npm:@anthropic-ai/sdk@^1';

export interface LlmProvider {
  readonly name: string;
  /** Returns the model's text reply. Throws on transport errors or refusals. */
  complete(system: string, user: string): Promise<string>;
}

class AnthropicProvider implements LlmProvider {
  readonly name = 'anthropic';
  private client: Anthropic;
  constructor(apiKey: string, private model: string) {
    this.client = new Anthropic({ apiKey });
  }
  async complete(system: string, user: string): Promise<string> {
    // Server-side fallbacks re-run a declined request on a fallback model in the same call.
    const res = await this.client.beta.messages.create({
      model: this.model,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system,
      messages: [{ role: 'user', content: user }],
    } as Parameters<typeof this.client.beta.messages.create>[0]) as Anthropic.Beta.BetaMessage;
    if (res.stop_reason === 'refusal') throw new Error('The model declined this request.');
    return res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  }
}

/** Any OpenAI-compatible chat completions endpoint (self-hosted or other vendors). */
class OpenAiCompatibleProvider implements LlmProvider {
  readonly name = 'openai-compatible';
  constructor(private baseUrl: string, private apiKey: string, private model: string) {}
  async complete(system: string, user: string): Promise<string> {
    const res = await fetch(`${this.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model: this.model,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
    });
    if (!res.ok) throw new Error(`LLM request failed with status ${res.status}`);
    const json = await res.json();
    return json.choices?.[0]?.message?.content ?? '';
  }
}

/**
 * LLM_PROVIDER = anthropic | openai-compatible | none (default none).
 * A provider also needs LLM_API_KEY and LLM_MODEL (and LLM_BASE_URL for
 * openai-compatible). If any is missing the assistant falls back to the
 * built-in analyst's wording rather than guessing a model.
 */
export function providerFromEnv(): LlmProvider | null {
  const provider = Deno.env.get('LLM_PROVIDER') ?? 'none';
  const key = Deno.env.get('LLM_API_KEY') ?? '';
  const model = Deno.env.get('LLM_MODEL') ?? '';
  if (!key || !model) return null;
  if (provider === 'anthropic') return new AnthropicProvider(key, model);
  const baseUrl = Deno.env.get('LLM_BASE_URL');
  if (provider === 'openai-compatible' && baseUrl) return new OpenAiCompatibleProvider(baseUrl, key, model);
  return null;
}

/** Pulls the first JSON object out of a reply (models sometimes wrap it in a code fence). */
export function extractJson(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('No JSON object in model reply');
  return JSON.parse(text.slice(start, end + 1));
}
