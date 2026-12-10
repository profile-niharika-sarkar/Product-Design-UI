import { expect, type Page } from '@playwright/test';

/** Collects console errors and uncaught exceptions; assert it's empty at the end of a test. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

export async function signInAs(page: Page, name: 'Amara Okafor' | 'Leo Brennan' | 'Priya Raman' | 'Sam Whitfield', path = '/app') {
  await page.goto(path);
  await expect(page).toHaveURL(/\/login/);
  await page.getByRole('button', { name: new RegExp(name) }).click();
  await expect(page).toHaveURL(new RegExp(path.replace(/[?]/g, '\\?') + '$'));
}

/** Opens the mobile navigation drawer when the sidebar is hidden. */
export async function openNav(page: Page) {
  // Wait for the shell first, or the visibility check can run before the header exists.
  await expect(page.getByRole('button', { name: /Notifications/ })).toBeVisible();
  const menu = page.getByRole('button', { name: 'Open navigation' });
  if (await menu.isVisible()) await menu.click();
}

export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'page scrolls horizontally').toBeLessThanOrEqual(0);
}
