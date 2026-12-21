import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { ApiError } from './lib/errors.js';
import { aiConfigured } from './ai/client.js';
import { requireUser } from './lib/auth.js';
import { master } from './routes/master.js';
import { jobs } from './routes/jobs.js';
import { resumes } from './routes/resumes.js';
import { exports_ } from './routes/exports.js';
import { applications } from './routes/applications.js';
import { account } from './routes/account.js';

const app = new Hono();

app.use(secureHeaders({ crossOriginResourcePolicy: 'cross-origin' }));
app.use(async (c, next) => {
  const allowed = (c.env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return cors({
    origin: (origin) => (allowed.includes(origin) ? origin : null),
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowHeaders: ['Authorization', 'Content-Type'],
    exposeHeaders: ['Content-Disposition'],
    maxAge: 86400,
  })(c, next);
});
app.use(async (c, next) => {
  c.header('Cache-Control', 'no-store');
  if (c.env.IP_LIMITER) {
    const { success } = await c.env.IP_LIMITER.limit({ key: c.req.header('CF-Connecting-IP') ?? 'local' });
    if (!success) throw new ApiError(429, 'rate_limited', 'Too many requests. Wait a minute and try again.');
  }
  await next();
});

const tooLarge = () => { throw new ApiError(413, 'too_large', 'The request is too large.'); };
const json = bodyLimit({ maxSize: 512 * 1024, onError: tooLarge });
const upload = bodyLimit({ maxSize: 5 * 1024 * 1024, onError: tooLarge });
app.use('/api/*', (c, next) => (['/api/resume/upload', '/api/document/extract'].includes(c.req.path) ? upload : json)(c, next));

app.get('/api/health', (c) => c.json({
  ok: true,
  database: Boolean(c.env.SUPABASE_URL && c.env.SUPABASE_PUBLISHABLE_KEY),
  ai: aiConfigured(c.env),
}));

app.use('/api/*', requireUser);
app.route('/api', master);
app.route('/api', jobs);
app.route('/api', exports_); // before resumes: /resume/export/* must not be read as /resume/:id
app.route('/api', resumes);
app.route('/api', applications);
app.route('/api', account);

app.notFound((c) => c.json({ error: { code: 'not_found', message: 'There is nothing at this address.' } }, 404));
app.onError((e, c) => {
  if (e instanceof ApiError) return c.json({ error: { code: e.code, message: e.message, details: e.details } }, e.status);
  if (e.name === 'TimeoutError') return c.json({ error: { code: 'timeout', message: 'The request took too long. Try again.' } }, 504);
  // Log where it failed, never request contents: they hold personal data.
  console.error(JSON.stringify({ at: 'unhandled', method: c.req.method, route: c.req.path, error: e.name, stack: e.stack }));
  return c.json({ error: { code: 'server_error', message: 'Something went wrong on our side. Try again.' } }, 500);
});

export default app;
