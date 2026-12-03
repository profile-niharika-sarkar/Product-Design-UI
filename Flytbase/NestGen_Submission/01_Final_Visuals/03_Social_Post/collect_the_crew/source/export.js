// node source/export.js  (from collect_the_crew/): 1920x1080 and 3840x2160
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const s of [1, 2]) {
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: s });
    await p.goto('file://' + path.join(__dirname, 'collect_the_crew.html'), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await (await p.$('.canvas')).screenshot({ path: path.join(__dirname, '..', `nestgen_collect_the_crew_${s === 1 ? '1920x1080' : '3840x2160'}.png`) });
    await p.close();
  }
  await b.close();
})();
