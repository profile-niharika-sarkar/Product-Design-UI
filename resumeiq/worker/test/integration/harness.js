// Runs the real Worker (workerd, through wrangler dev) against a local Supabase.
// OpenAI is the only stand-in, and it lives in this test folder only. --local keeps the AI binding off, so no login is needed.
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../..', import.meta.url));
export const API = 'http://127.0.0.1:8799';

export function supabaseEnv() {
  const out = execFileSync('npx', ['supabase', 'status', '-o', 'env'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return Object.fromEntries([...out.matchAll(/^(\w+)="?([^"\n]*)"?$/gm)].map((m) => [m[1], m[2]]));
}

export const model = { calls: [], reply: {}, failures: [] };
export function startModel() {
  const server = createServer((req, res) => {
    let raw = '';
    req.on('data', (d) => { raw += d; }).on('end', () => {
      const body = JSON.parse(raw);
      const name = body.response_format.json_schema.name;
      model.calls.push({ name, body, auth: req.headers.authorization });
      res.setHeader('Content-Type', 'application/json');
      const fail = model.failures.shift();
      if (fail) { res.statusCode = fail.status; res.end(JSON.stringify({ error: { code: fail.code ?? 'x' } })); return; }
      const r = model.reply[name];
      const data = typeof r === 'function' ? r(body) : r;
      res.end(JSON.stringify({ model: body.model, choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(data) } }], usage: { prompt_tokens: 100, completion_tokens: 50 } }));
    });
  });
  return new Promise((ok) => { server.listen(8798, '127.0.0.1', () => ok(server)); });
}

export async function startWorker(sb, vars = {}) {
  const all = { SUPABASE_URL: sb.API_URL, SUPABASE_PUBLISHABLE_KEY: sb.PUBLISHABLE_KEY, AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test-key', OPENAI_BASE_URL: 'http://127.0.0.1:8798/v1', AI_DAILY_LIMIT: '9', ...vars };
  const child = spawn('npx', ['wrangler', 'dev', '--local', '--port', '8799', '--ip', '127.0.0.1', '--inspector-port', '0', ...Object.entries(all).flatMap(([k, v]) => ['--var', `${k}:${v}`])],
    { cwd: `${root}/worker`, detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } });
  let log = '';
  child.stdout.on('data', (d) => { log += d; });
  child.stderr.on('data', (d) => { log += d; });
  for (let i = 0; i < 120; i += 1) {
    if (await fetch(`${API}/api/health`).then((r) => r.ok, () => false)) return { stop: () => process.kill(-child.pid), log: () => log };
    await new Promise((r) => { setTimeout(r, 250); });
  }
  throw new Error(`Worker did not start:\n${log}`);
}

export async function signUp(sb, label) {
  const email = `${label}-${crypto.randomUUID()}@example.com`;
  const res = await fetch(`${sb.API_URL}/auth/v1/signup`, {
    method: 'POST', headers: { apikey: sb.PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'correct-horse-9', data: { full_name: label } }),
  });
  const s = await res.json();
  if (!s.access_token) throw new Error(JSON.stringify(s));
  const call = async (method, path, body, headers = {}) => {
    const form = body instanceof FormData;
    const r = await fetch(`${API}/api${path}`, {
      method, body: form || body === undefined ? body : JSON.stringify(body),
      headers: { Authorization: `Bearer ${s.access_token}`, ...(!form && { 'Content-Type': 'application/json' }), ...headers },
    });
    const type = r.headers.get('content-type') ?? '';
    return { status: r.status, headers: r.headers, body: type.includes('json') ? await r.json() : new Uint8Array(await r.arrayBuffer()) };
  };
  const direct = (method, path, body, headers = {}) => fetch(`${sb.API_URL}${path}`, {
    method, body: body && JSON.stringify(body), headers: { apikey: sb.PUBLISHABLE_KEY, Authorization: `Bearer ${s.access_token}`, 'Content-Type': 'application/json', ...headers },
  });
  return { id: s.user.id, email, token: s.access_token, call, direct };
}
