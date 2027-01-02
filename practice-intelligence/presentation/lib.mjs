/** Shared by the scripts in this folder: one preview server, and the steps through the flagship challenge. */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const media = `${root}public/case-study/`;

/** Starts Vite (`preview` for the built app, `dev` for the boards), and stops it when the work is done. */
export async function serve(mode, port, work) {
  const args = mode === 'dev' ? ['--port', port, '--strictPort'] : ['preview', '--port', port, '--strictPort'];
  const server = spawn(process.execPath, [`${root}node_modules/vite/bin/vite.js`, ...args.map(String)], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] });
  const browser = await chromium.launch();
  try {
    await new Promise((resolve, reject) => {
      server.stdout.on('data', (text) => String(text).includes('Local') && resolve());
      server.on('exit', () => reject(new Error(`The server on port ${port} did not start.`)));
    });
    await work(`http://localhost:${port}`, browser);
  } finally {
    await browser.close();
    server.kill();
  }
}

export const signIn = async (page, url) => {
  await page.goto(`${url}/login`);
  await page.getByRole('button', { name: 'Continue as Maya' }).click();
  await page.getByRole('heading', { level: 1, name: /Maya/ }).waitFor();
};

export const run = async (page, ...commands) => {
  const line = page.getByRole('textbox', { name: 'Command' });
  for (const command of commands) {
    await line.fill(command);
    await line.press('Enter');
  }
};

export const startFlagship = async (page, url) => {
  await page.goto(`${url}/learning/connecting-applications/services`);
  await page.getByRole('button', { name: 'Mark as complete' }).click();
  await page.getByRole('link', { name: 'Practise now' }).click();
  await page.getByRole('button', { name: 'Start challenge' }).click();
};

export const commands = {
  breakIt: ['kubectl apply -f .', 'kubectl rollout status deployment/web-frontend --timeout=10s', 'kubectl get pods'],
  fixImage: ["sed -i 's/alpnie/alpine/' deployment.yaml", 'kubectl apply -f .', 'kubectl rollout status deployment/web-frontend', 'kubectl get pods'],
  fixService: ['kubectl get endpoints', "sed -i 's/app: web$/app: web-frontend/' service.yaml", 'kubectl apply -f service.yaml', 'curl web-frontend'],
};
