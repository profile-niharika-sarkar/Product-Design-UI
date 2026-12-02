// Turns the coded tee mockup into a layered Photoshop file.
// Each element tagged data-layer="..." in tee_mockup.html is rendered alone with a transparent background.
// Usage: node make_mockup_psd.js <mockup.html> <out.psd> [scale=2]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { PNG } = require('pngjs');
const { writePsdBuffer } = require('ag-psd');

const [html, out, scaleArg = '2'] = process.argv.slice(2);
const S = +scaleArg, W = 1920 * S, H = 1080 * S;

// Bottom-to-top. shadow: keep the tee drop-shadow on this layer.
const LAYERS = [
  { group: null, name: 'Background paper', bg: true, show: [] },
  { group: 'Back tee', name: 'Tee body + shadow', show: ['back-tee'], shadow: true },
  { group: 'Back tee', name: 'Back print (artwork: NestGen_tee_back PSD)', show: ['back-print'] },
  { group: 'Back tee', name: 'Sleeve print', show: ['sleeve-print'] },
  { group: 'Front tee', name: 'Tee body + shadow', show: ['front-tee'], shadow: true },
  { group: 'Front tee', name: 'Chest print (artwork: NestGen_tee_front PSD)', show: ['chest-print'] },
  { group: 'Copy', name: 'Eyebrow, headline, lede', show: ['copy'] },
  { group: 'Copy', name: 'Spec labels', show: ['labels'] },
];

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
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: S });
  await page.goto('file://' + path.resolve(html), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const shot = async () => PNG.sync.read(await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: 1920, height: 1080 } }));

  const composite = await shot();
  const groups = [], top = [];
  for (const L of LAYERS) {
    const css = `[data-layer]{visibility:hidden !important}` +
      L.show.map(k => `[data-layer="${k}"]{visibility:visible !important}`).join('') +
      (L.bg ? '' : `html,body,.canvas{background:transparent !important}.canvas::before{display:none !important}`) +
      (L.shadow ? '' : `.tee{filter:none !important}`);
    await page.evaluate(c => { let s = document.getElementById('__layer'); if (!s) { s = document.createElement('style'); s.id = '__layer'; document.head.appendChild(s); } s.textContent = c; }, css);
    const t = trimmed(await shot());
    if (!t) { console.warn('empty layer', L.name); continue; }
    const layer = { name: L.name, ...t };
    if (!L.group) { top.push(layer); continue; }
    let g = groups.find(x => x.name === L.group);
    if (!g) { groups.push(g = { name: L.group, opened: true, children: [] }); top.push(g); }
    g.children.push(layer);
  }
  await browser.close();

  const psd = {
    width: W, height: H, channels: 4, bitsPerChannel: 8, colorMode: 3, children: top,
    imageData: { width: W, height: H, data: new Uint8ClampedArray(composite.data) },
    imageResources: { resolutionInfo: { horizontalResolution: 72 * S, horizontalResolutionUnit: 'PPI', widthUnit: 'Inches',
      verticalResolution: 72 * S, verticalResolutionUnit: 'PPI', heightUnit: 'Inches' } },
  };
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, writePsdBuffer(psd, { generateThumbnail: false }));
  fs.writeFileSync(out.replace(/\.psd$/, '_composite.png'), PNG.sync.write(composite));
  console.log('Wrote', out, `${W}x${H}`, top.map(l => l.children ? `${l.name}(${l.children.length})` : l.name).join(', '));
})();
