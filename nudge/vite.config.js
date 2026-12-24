import { defineConfig, loadEnv } from 'vite';

/** `npm run dev` serves the pages and the API together, like Vercel does. */
function api() {
  const addApi = server => {
    let app = null;
    server.middlewares.use(async (req, res, next) => {
      if (/^\/app\/?(\?|$)/.test(req.url)) req.url = req.url.replace(/^\/app\/?/, '/app.html');
      req.url = req.url.replace(/^\/(enquire|privacy|terms)\/?(?=\?|$)/, '/$1.html');
      if (!req.url.startsWith('/api/')) return next();
      try {
        const mode = server.config.mode;
        app ||= (await import('./server/app.js')).createApp({ env: (await import('./server/env.js')).readEnv({ ...process.env, ...loadEnv(mode, process.cwd(), '') }) });
        const chunks = []; for await (const c of req) chunks.push(c);
        const r = await app.handle(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }));
        res.statusCode = r.status;
        r.headers.forEach((v, k) => { if (k !== 'set-cookie') res.setHeader(k, v); });
        if (r.headers.getSetCookie().length) res.setHeader('Set-Cookie', r.headers.getSetCookie());
        res.end(Buffer.from(await r.arrayBuffer()));
      } catch (e) { next(e); }
    });
  };
  return { name: 'nudge-api', configureServer: addApi, configurePreviewServer: addApi };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [api()],
  build: { rollupOptions: { input: { index: 'index.html', app: 'app.html', enquire: 'enquire.html', privacy: 'privacy.html', terms: 'terms.html' } } },
});
