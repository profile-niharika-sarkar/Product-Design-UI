// Builds layered, print-ready Photoshop files from the layer manifests written by make_tee.js.
// Usage: node make_psd.js <layers-dir> <out-dir> [dpi=300]
// Needs: playwright (Chromium), ag-psd, pngjs.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { PNG } = require('pngjs');
const { writePsdBuffer } = require('ag-psd');

const [layersDir, outDir, dpiArg = '300'] = process.argv.slice(2);
const DPI = +dpiArg;

async function render(page, svgPath, W, H) {
  const html = `<html style="background:transparent"><body style="margin:0;background:transparent">
    <img src="file://${svgPath}" style="display:block;width:${W}px;height:${H}px"></body></html>`;
  const tmp = path.join(path.dirname(svgPath), '_render.html');
  fs.writeFileSync(tmp, html);
  await page.setViewportSize({ width: W, height: H });
  await page.goto('file://' + tmp, { waitUntil: 'load' });
  fs.unlinkSync(tmp);
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
  return PNG.sync.read(await page.screenshot({ omitBackground: true, type: 'png', clip: { x: 0, y: 0, width: W, height: H } }));
}

// Trim to the non-transparent bounds so each layer is only as big as its artwork.
function trimmed(png) {
  const { width: W, height: H, data } = png;
  let l = W, t = H, r = -1, b = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3]) {
    if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y;
  }
  if (r < 0) return null;
  const w = r - l + 1, h = b - t + 1, out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) out.set(data.subarray(((t + y) * W + l) * 4, ((t + y) * W + l + w) * 4), y * w * 4);
  return { left: l, top: t, right: l + w, bottom: t + h, imageData: { width: w, height: h, data: out } };
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const f of fs.readdirSync(layersDir).filter(n => n.endsWith('.json'))) {
    const m = JSON.parse(fs.readFileSync(path.join(layersDir, f), 'utf8'));
    const W = Math.round(m.inches[0] * DPI), H = Math.round(m.inches[1] * DPI);

    // Layers grouped in order of first appearance; ag-psd lists children bottom-to-top.
    const groups = [];
    for (const L of m.layers) {
      const t = trimmed(await render(page, path.resolve(layersDir, L.file), W, H));
      if (!t) continue;
      let g = groups.find(x => x.name === L.group);
      if (!g) groups.push(g = { name: L.group, opened: true, children: [] });
      g.children.push({ name: L.name, ...t });
    }

    // Hidden reference layer at the very bottom: shows the tee colour, must stay hidden for print.
    const black = new Uint8ClampedArray(W * H * 4); for (let i = 3; i < black.length; i += 4) black[i] = 255;
    const ref = { name: 'Tee colour reference (keep hidden for print)', hidden: true, left: 0, top: 0, right: W, bottom: H, imageData: { width: W, height: H, data: black } };

    // Composite (transparent) for previews and apps that read the flattened image.
    const fullSvg = path.resolve(layersDir, '..', { back: 'tee_back_print.svg', front: 'tee_front_chest_print.svg', sleeve: 'tee_sleeve_print.svg' }[m.key]);
    const comp = await render(page, fullSvg, W, H);

    const psd = {
      width: W, height: H, channels: 4, bitsPerChannel: 8, colorMode: 3, // RGB
      children: [ref, ...groups],
      imageData: { width: W, height: H, data: new Uint8ClampedArray(comp.data) },
      imageResources: { resolutionInfo: {
        horizontalResolution: DPI, horizontalResolutionUnit: 'PPI', widthUnit: 'Inches',
        verticalResolution: DPI, verticalResolutionUnit: 'PPI', heightUnit: 'Inches' } },
    };
    const name = `NestGen_tee_${m.key}_${m.inches[0]}x${m.inches[1]}in_${DPI}dpi`;
    fs.writeFileSync(path.join(outDir, name + '.psd'), writePsdBuffer(psd, { generateThumbnail: false }));
    fs.writeFileSync(path.join(outDir, name + '.png'), PNG.sync.write(comp));
    console.log(`${name}.psd  ${W}x${H}px  ${groups.map(g => `${g.name}(${g.children.length})`).join(', ')}`);
  }
  await browser.close();
})();
