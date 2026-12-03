// Export an HTML artboard to PNG with Playwright.
// Usage: node export.js <input.html> <output.png> [width=1920] [height=1080] [scale=1] [selector=.canvas]
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const [input, output, w = '1920', h = '1080', scale = '1', selector = '.canvas'] = process.argv.slice(2);
  if (!input || !output) { console.error('Usage: node export.js <input.html> <output.png> [w] [h] [scale] [selector]'); process.exit(1); }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +scale });
  await page.goto('file://' + path.resolve(input));
  await page.evaluate(() => document.fonts.ready);
  const missing = await page.evaluate(() => [...document.fonts].filter(f => f.status !== 'loaded' && f.status !== 'unloaded').map(f => f.family));
  if (missing.length) console.warn('Fonts not loaded:', missing);
  const el = await page.$(selector);
  await (el ? el.screenshot({ path: output }) : page.screenshot({ path: output }));
  await browser.close();
  console.log('Exported', output);
})();
