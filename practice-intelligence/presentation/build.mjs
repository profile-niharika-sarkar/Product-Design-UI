/** Prints the case study PDF, and writes the Figma boards and tokens. Run capture.mjs first. */
import { readFileSync, writeFileSync } from 'node:fs';
import { media, root, serve } from './lib.mjs';
import { toSvg } from './to-svg.mjs';

const figma = `${root}presentation/figma/`;

await serve('dev', 5203, async (url, browser) => {
  const open = async (name, viewport) => {
    // Still pictures: everything has arrived, and nothing is caught halfway.
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    await page.goto(`${url}/presentation/${name}.html`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    return page;
  };

  const book = await open('case-study', { width: 1600, height: 900 });
  const spilled = await book.$$eval('.page', (pages) => pages.flatMap((page, i) => (page.scrollHeight > 900 || page.scrollWidth > 1600 ? [i + 1] : [])));
  // A part that is too tall for its space would lie over its neighbours without making the page any taller.
  spilled.push(...(await book.$$eval('.page', (pages) => pages.flatMap((page, i) => ([...page.querySelectorAll('.fill, .side, .node, .cover')].some((part) => part.scrollHeight > part.clientHeight + 4) ? [i + 1] : [])))));
  if (spilled.length) throw new Error(`These PDF pages don't fit: ${spilled.join(', ')}`);
  await book.pdf({ path: `${media}practice-intelligence-case-study.pdf`, width: '1600px', height: '900px', printBackground: true, tagged: true, outline: true });

  for (const name of ['architecture', 'design-system']) {
    const board = await open(name, { width: 1920, height: 1080 });
    await board.evaluate(`window.toSvg = ${toSvg}`);
    writeFileSync(`${figma}${name}.svg`, await board.evaluate('toSvg(document.getElementById("board"))'));
  }
});

// The W3C design token format, grouped the way the design system names them.
const tokens = { color: { $type: 'color' }, size: { $type: 'dimension' }, radius: { $type: 'dimension' } };
for (const [, name, value] of readFileSync(`${root}src/styles/tokens.css`, 'utf8').matchAll(/--([\w-]+): (#[\da-f]{6}|[\d.]+(?:rem|px));/g)) {
  const [group, ...rest] = name.split('-');
  const target = { color: tokens.color, text: tokens.size, radius: tokens.radius }[group];
  const px = value.endsWith('rem') ? `${parseFloat(value) * 16}px` : value;
  if (target) target[rest.join('-').replace('--', '-')] = { $value: px };
}
writeFileSync(`${figma}tokens.json`, `${JSON.stringify(tokens, null, 2)}\n`);
