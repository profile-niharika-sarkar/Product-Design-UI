// Turns coded mockups into layered Photoshop files.
// Usage: node make_layered_psd.js <jobs.json> [repoRoot=.] [scale=2] [only=<job name>]
// jobs.json: [{ name, html, out, query?, layers: [{ group?, name, show: [sel...], hide?: [sel...], bg?: true }] }]
// Selectors: normal CSS, plus "sel@i" = the i-th match of sel (e.g. "svg.tee@0 image").
// Each layer is rendered alone with a transparent background (except bg layers), trimmed, and stacked bottom-to-top.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { PNG } = require('pngjs');
const { writePsdBuffer } = require('ag-psd');

const [jobsFile, rootArg = '.', scaleArg = '2', only] = process.argv.slice(2);
const ROOT = path.resolve(rootArg), S = +scaleArg;

function trimmed(png) {
  const { width: w0, height: h0, data } = png;
  let l = w0, t = h0, r = -1, b = -1;
  for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) if (data[(y * w0 + x) * 4 + 3]) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  if (r < 0) return null;
  const w = r - l + 1, h = b - t + 1, px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) px.set(data.subarray(((t + y) * w0 + l) * 4, ((t + y) * w0 + l + w) * 4), y * w * 4);
  return { left: l, top: t, right: l + w, bottom: t + h, imageData: { width: w, height: h, data: px } };
}

(async () => {
  const jobs = JSON.parse(fs.readFileSync(jobsFile, 'utf8')).filter(j => !only || j.name === only);
  const browser = await chromium.launch();
  for (const job of jobs) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: S });
    await page.goto('file://' + path.join(ROOT, job.html) + (job.query || ''), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const shot = async () => PNG.sync.read(await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: 1920, height: 1080 } }));
    const composite = await shot();

    // Resolve "sel@i" tokens by tagging the i-th match with a data attribute.
    const resolve = sels => page.evaluate(list => list.map(s => s.replace(/([^\s>]+)@(\d+)/g, (m, sel, i) => {
      const el = document.querySelectorAll(sel)[+i]; if (!el) throw new Error('No match for ' + m);
      const tag = el.getAttribute('data-psd') || 'L' + Math.random().toString(36).slice(2, 8); el.setAttribute('data-psd', tag); return `[data-psd="${tag}"]`;   // reuse: show + hide may tag the same element
    })), sels);

    const top = [], groups = new Map();
    for (const L of job.layers) {
      const show = await resolve(L.show || []), hide = await resolve(L.hide || []);
      const css = `.canvas *, .canvas *::before, .canvas *::after { visibility: hidden !important; }` +
        show.map(s => `${s}, ${s} * { visibility: visible !important; }`).join('') +
        hide.map(s => `${s}, ${s} * { visibility: hidden !important; }`).join('') +
        (L.bg ? '' : `html, body, .canvas { background: transparent !important; } .canvas::before, .canvas::after { display: none !important; }`);
      await page.evaluate(c => { let st = document.getElementById('__psd'); if (!st) { st = document.createElement('style'); st.id = '__psd'; document.head.appendChild(st); } st.textContent = c; }, css);
      const t = trimmed(await shot());
      if (!t) { console.warn(`  [${job.name}] empty layer: ${L.name}`); continue; }
      const layer = { name: L.name, ...t };
      if (!L.group) { top.push(layer); continue; }
      if (!groups.has(L.group)) { const g = { name: L.group, opened: true, children: [] }; groups.set(L.group, g); top.push(g); }
      groups.get(L.group).children.push(layer);
    }
    await page.close();

    const W = 1920 * S, H = 1080 * S;
    const psd = { width: W, height: H, channels: 4, bitsPerChannel: 8, colorMode: 3, children: top,
      imageData: { width: W, height: H, data: new Uint8ClampedArray(composite.data) },
      imageResources: { resolutionInfo: { horizontalResolution: 72 * S, horizontalResolutionUnit: 'PPI', widthUnit: 'Inches',
        verticalResolution: 72 * S, verticalResolutionUnit: 'PPI', heightUnit: 'Inches' } } };
    const out = path.join(ROOT, job.out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, writePsdBuffer(psd, { generateThumbnail: false }));
    fs.writeFileSync(out.replace(/\.psd$/, '_composite.png'), PNG.sync.write(composite));
    const count = top.reduce((n, l) => n + (l.children ? l.children.length : 1), 0);
    console.log(`${job.name}: ${job.out}  ${W}x${H}  ${count} layers  (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
  }
  await browser.close();
})();
