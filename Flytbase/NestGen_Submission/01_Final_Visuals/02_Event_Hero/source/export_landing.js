// Renders the v6 landing hero for every device x theme, then the presentation boards.
// Run from this folder's parent: NODE_PATH=$(npm root -g) node source/export_landing.js
const path = require('path');
const { chromium } = require('playwright');
const OUT = path.resolve(__dirname, '../landing');
const dev = { desktop: [1920, 1080, 2], tablet: [834, 1194, 2], mobile: [390, 844, 3] };
const jobs = [];
for (const [d, [w, h, s]] of Object.entries(dev)) for (const t of ['light', 'dark'])
  jobs.push([`landing_nestgen.html?device=${d}&theme=${t}`, `landing_${d}_${t}.png`, w, h, s]);
for (const b of (process.argv[2] || 'light,dark,split').split(','))
  jobs.push([`landing_board.html?board=${b}`, `landing_board_${b}_1920x1080.png`, 1920, 1080, 2]);
(async () => {
  const browser = await chromium.launch();
  for (const [src, out, w, h, s] of jobs) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: s });
    await page.goto('file://' + path.join(__dirname, src), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await (await page.$('.canvas')).screenshot({ path: path.join(OUT, out) });
    await page.close(); console.log('Exported', out);
  }
  await browser.close();
})();
