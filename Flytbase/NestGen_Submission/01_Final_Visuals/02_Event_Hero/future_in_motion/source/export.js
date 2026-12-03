// node source/export.js  (from future_in_motion/) -> 1920x1080 @2x
const path = require('path'); const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: +(process.argv[2] || 2) });
  await p.goto('file://' + path.join(__dirname, 'future_in_motion.html'), { waitUntil: 'networkidle' });
  await p.waitForSelector('body[data-ready]'); await p.waitForTimeout(500);
  await (await p.$('.canvas')).screenshot({ path: path.join(__dirname, '..', process.argv[3] || 'nestgen_future_in_motion_3840x2160.png') });
  await b.close();
})();
