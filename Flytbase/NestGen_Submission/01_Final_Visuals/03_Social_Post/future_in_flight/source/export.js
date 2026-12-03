// node source/export.js  (from future_in_flight/): light + dark at 1920x1080 (and @2x)
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const theme of ['light', 'dark']) for (const s of [1, 2]) {
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: s });
    await p.goto('file://' + path.join(__dirname, 'future_in_flight.html') + '?theme=' + theme, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await (await p.$('.canvas')).screenshot({ path: path.join(__dirname, '..', `nestgen_future_in_flight_${theme}_${s === 1 ? '1920x1080' : '3840x2160'}.png`) });
    await p.close();
  }
  await b.close();
})();
