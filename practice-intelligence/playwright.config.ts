import { defineConfig } from '@playwright/test';

const port = 4199;

/** Runs against the production build, with the live site's security headers. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://localhost:${port}`, viewport: { width: 1280, height: 800 }, screenshot: 'only-on-failure' },
  webServer: {
    command: `npm run build && npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
});
