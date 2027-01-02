/** Records the 90 second walkthrough: the real app, driven live inside stage.html, with the voice from voiceover.py. Needs ffmpeg. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { media, root, serve } from './lib.mjs';

const length = 90;

await serve('dev', 5204, async (url, browser) => {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`${url}/presentation/stage.html`);
  const app = page.frameLocator('iframe');
  const main = app.getByRole('main');

  const card = (title, text) =>
    page.evaluate(
      ([title, text]) => {
        const element = document.getElementById('card');
        element.style.opacity = title ? 1 : 0;
        if (title) [element.querySelector('h1').textContent, element.querySelector('p').textContent] = [title, text];
      },
      [title, text],
    );
  const say = async (text) => {
    await page.evaluate(() => (document.getElementById('caption').style.opacity = 0));
    await page.waitForTimeout(200);
    await page.evaluate((text) => Object.assign(document.getElementById('caption'), { textContent: text }).style.removeProperty('opacity'), text);
  };
  /** Fills the window with the part of the app around x, y (in the app's own pixels). */
  const look = (scale = 1, x = 720, y = 400) =>
    page.evaluate(
      ([scale, x, y]) => {
        const keep = (value, size) => Math.min(0, Math.max(size - size * scale, size / 2 - value * 1.15 * scale));
        document.getElementById('zoom').style.transform = `translate(${keep(x, 1656)}px, ${keep(y, 920)}px) scale(${scale})`;
      },
      [scale, x, y],
    );
  const point = async (target) => {
    await target.waitFor();
    await target.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const x = (box.left + Math.min(box.width * 0.6, 160)) * 1.15;
      parent.document.getElementById('pointer').style.transform = `translate(${x}px, ${(box.top + box.height / 2) * 1.15}px)`;
    });
    await page.waitForTimeout(650);
  };
  const click = async (target) => {
    await point(target);
    await target.click();
  };
  const type = async (command, delay = 32) => {
    const line = app.getByRole('textbox', { name: 'Command' });
    await line.focus();
    await page.keyboard.type(command, { delay });
    await page.waitForTimeout(250);
    await page.keyboard.press('Enter');
  };

  // Ready behind the title card. Development code is compiled on first use, so each screen is opened once beforehand.
  await card('Practice Intelligence', 'You finished the lesson. Now something is broken.');
  const visit = (path) => page.evaluate((path) => new Promise((done) => Object.assign(document.querySelector('iframe'), { onload: done, src: path })), path);
  await visit('/login');
  await app.getByRole('button', { name: 'Continue as Maya' }).click();
  await main.getByRole('link', { name: 'Continue learning' }).waitFor();
  await page.waitForTimeout(600); // Until the choice is saved.
  for (const path of ['/challenges/release-never-live', '/labs/kubernetes-sandbox', '/learning/connecting-applications/services', '/']) {
    await visit(path);
    await page.waitForTimeout(900);
  }

  const folder = mkdtempSync(join(tmpdir(), 'walkthrough-'));
  const frames = [];
  const camera = await page.context().newCDPSession(page);
  camera.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = `${String(frames.length).padStart(5, '0')}.jpg`;
    writeFileSync(join(folder, file), Buffer.from(data, 'base64'));
    frames.push({ file, at: metadata.timestamp });
    camera.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await camera.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080 });

  const began = Date.now();
  const until = async (second) => {
    const left = began + second * 1000 - Date.now();
    if (left < -700) console.warn(`Running ${(-left / 1000).toFixed(1)}s late at ${second}s`);
    if (left > 0) await page.waitForTimeout(left);
  };

  await until(4);
  await card('');
  await say('The overview starts with one next step.');
  await until(8);
  await say('The whole road to her goal: walked, ready to try, still ahead.');
  await look(1.25, 850, 560);
  await until(13);
  await look(1.5, 620, 520);
  await app.locator('html').evaluate((html) => html.ownerDocument.defaultView.scrollTo({ top: 640, behavior: 'smooth' }));
  await say('Amber: ideas Maya has learned, but never proven.');
  await until(18);
  await say('A short lesson leads straight to a system that needs it.');
  await app.locator('html').evaluate((html) => html.ownerDocument.defaultView.scrollTo({ top: 0, behavior: 'smooth' }));
  await look();
  await page.waitForTimeout(700);
  await click(main.getByRole('link', { name: 'Continue learning' }));
  await page.waitForTimeout(700);
  await click(app.getByRole('button', { name: 'Mark as complete' }));
  await page.waitForTimeout(900);
  await click(app.getByRole('link', { name: 'Practise now' }));
  await page.waitForTimeout(1300);
  await click(app.getByRole('button', { name: 'Start challenge' }));
  await until(28);
  await say('A colleague left this release half finished.');
  await type('kubectl apply -f .');
  await page.waitForTimeout(700);
  await type('kubectl rollout status deployment/web-frontend --timeout=10s', 16);
  await until(34);
  await look(1.3, 720, 420);
  await type('kubectl get pods');
  await say('The map shows what broke. The terminal marks where.');
  await until(40);
  await look(1.4, 1300, 420);
  await click(app.getByRole('button', { name: 'See why' }).last());
  await say('The assistant explains it. It doesn’t give away the fix.');
  await until(46);
  await click(app.getByRole('button', { name: /^Show where to look/ }));
  await say('Hints go one step at a time, and show their price.');
  await until(50);
  await look();
  await say('She looks where it pointed, finds the typing mistake and fixes it.');
  await type('kubectl describe pods', 20);
  await page.waitForTimeout(900);
  await type("sed -i 's/alpnie/alpine/' deployment.yaml", 24);
  await type('kubectl apply -f .', 24);
  await type('kubectl rollout status deployment/web-frontend', 16);
  await until(58.5);
  await say('The release reports success. So she checks.');
  await click(app.getByRole('button', { name: 'Validate', exact: true }));
  await until(63);
  await look(1.35, 720, 330);
  await say('A second fault was hiding. It costs nothing to find out.');
  await until(67.5);
  await look();
  await click(app.getByRole('dialog').getByRole('button', { name: 'Back to the terminal' }));
  await say('The Service was looking for the wrong label.');
  await type('kubectl get endpoints', 20);
  await type("sed -i 's/app: web$/app: web-frontend/' service.yaml", 16);
  await type('kubectl apply -f service.yaml', 18);
  await until(75);
  await click(app.getByRole('button', { name: 'Validate', exact: true }));
  await page.waitForTimeout(700);
  await click(app.getByRole('dialog').getByRole('button', { name: 'See your score' }));
  await say('Solved, with every point explained.');
  await until(80);
  await click(app.getByRole('link', { name: 'Overview' }).first());
  await app.getByRole('heading', { level: 1, name: /Maya/ }).waitFor();
  await app.locator('html').evaluate((html) => html.ownerDocument.defaultView.scrollTo({ top: 640, behavior: 'smooth' }));
  await look(1.5, 620, 520);
  await say('What she learned is now proven.');
  await until(85.5);
  await card('Learn it. Break it. Prove it.', 'practice-intelligence.vercel.app. An independent concept, not a KodeKloud product. The cluster and the assistant are simulated.');
  await until(length);
  camera.removeAllListeners('Page.screencastFrame'); // A late one would arrive after the folder is gone.
  await camera.send('Page.stopScreencast');

  const start = frames[0].at;
  const inTime = frames.filter(({ at }) => at - start < length);
  const list = inTime.map(({ file, at }, i) => `file '${file}'\nduration ${((inTime[i + 1]?.at ?? start + length) - at).toFixed(4)}`).join('\n');
  writeFileSync(join(folder, 'list.txt'), `${list}\nfile '${inTime.at(-1).file}'\n`);
  const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
  ffmpeg('-f', 'concat', '-i', join(folder, 'list.txt'), '-i', `${root}presentation/voiceover.m4a`, '-map', '0:v', '-map', '1:a', '-c:a', 'copy', '-vf', 'fps=30,scale=1920:1080,format=yuv420p', '-t', String(length), '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-movflags', '+faststart', `${media}walkthrough.mp4`);
  ffmpeg('-ss', '39', '-i', `${media}walkthrough.mp4`, '-frames:v', '1', '-q:v', '3', `${media}poster.jpg`);
  rmSync(folder, { recursive: true });
  console.log(`${inTime.length} frames, about ${Math.round(inTime.length / length)} a second while recording`);
});
