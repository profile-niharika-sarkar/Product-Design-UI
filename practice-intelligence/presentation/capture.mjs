/** Photographs the real app for the case study, and redraws four of its screens as editable vectors for Figma. */
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { commands, media, root, run, serve, signIn, startFlagship } from './lib.mjs';
import { toSvg } from './to-svg.mjs';

await serve('preview', 5201, async (url, browser) => {
  const open = async (width, height, phone = false) =>
    (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' })).newPage();
  const shoot = async (page, name) => {
    await page.mouse.move(0, 0);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${media}${name}.png` });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${media}${name}.png`, '-c:v', 'libwebp', '-quality', '86', '-compression_level', '6', `${media}${name}.webp`]);
    rmSync(`${media}${name}.png`);
  };
  const vector = async (page, name) => {
    await page.evaluate(`window.toSvg = ${toSvg}`);
    writeFileSync(`${root}presentation/figma/${name}.svg`, await page.evaluate('toSvg(document.getElementById("root"))'));
  };

  await Promise.all([
    (async () => {
      const page = await open(1440, 900);
      await signIn(page, url);
      await shoot(page, 'overview');
      await vector(page, 'screen-overview');
      await startFlagship(page, url);
      await run(page, ...commands.breakIt);
      await shoot(page, 'playground');
      await vector(page, 'screen-playground');
      const help = page.getByRole('region', { name: 'Assistant', exact: true });
      await help.getByRole('button', { name: /^Show where to look/ }).click();
      await run(page, 'kubectl describe pods');
      await help.getByRole('button', { name: /^Show what to compare/ }).click();
      await shoot(page, 'hints');
      await vector(page, 'screen-hints');
      await run(page, ...commands.fixImage);
      await page.getByRole('button', { name: 'Validate', exact: true }).click();
      await shoot(page, 'not-yet');
      await page.getByRole('dialog').getByRole('button', { name: 'Back to the terminal' }).click();
      await run(page, ...commands.fixService);
      await page.getByRole('button', { name: 'Validate', exact: true }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'See your score' }).click();
      await shoot(page, 'result');
      await page.goto(url);
      await shoot(page, 'overview-after');
    })(),
    (async () => {
      const page = await open(390, 844, true);
      await signIn(page, url);
      await shoot(page, 'phone-overview');
      await startFlagship(page, url);
      await run(page, ...commands.breakIt);
      await shoot(page, 'phone-terminal');
      await vector(page, 'screen-phone-terminal');
      await page.getByRole('button', { name: 'Explain', exact: true }).click();
      await shoot(page, 'phone-assistant');
    })(),
  ]);
});
