// Renders the v5 hero in both themes (desktop + mobile) and the two presentation boards.
// Run from this folder: NODE_PATH=$(npm root -g) node export_modes.js
const path = require('path');
const { chromium } = require('playwright');
const OUT = path.resolve(__dirname, '../../../02_Explorations/03_Event_Hero_Iterations/event_hero_v5_modes');
const jobs = [
  ['hero_nestgen.html?theme=light', 'hero_nestgen_light_desktop.png', 1920, 1080, 2],
  ['hero_nestgen.html?theme=dark', 'hero_nestgen_dark_desktop.png', 1920, 1080, 2],
  ['hero_nestgen_mobile.html?theme=light', 'hero_nestgen_light_mobile.png', 390, 844, 3],
  ['hero_nestgen_mobile.html?theme=dark', 'hero_nestgen_dark_mobile.png', 390, 844, 3],
  ['modes_board.html?board=side', 'hero_modes_side_by_side_1920x1080.png', 1920, 1080, 2],
  ['modes_board.html?board=split', 'hero_modes_toggle_split_1920x1080.png', 1920, 1080, 2],
];
(async () => {
  const browser = await chromium.launch();
  for (const [src, out, w, h, s] of jobs) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: s });
    await page.goto('file://' + path.join(__dirname, src), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await (await page.$('.canvas')).screenshot({ path: path.join(OUT, out) });
    await page.close();
    console.log('Exported', out);
  }
  await browser.close();
})();
