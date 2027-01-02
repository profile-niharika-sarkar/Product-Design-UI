import { expect, test as base, type Page } from '@playwright/test';
import axe from 'axe-core';

/** Every test fails if the browser logs an error or a warning it didn't say it expects. */
export const test = base.extend<{ allowed: RegExp[] }>({
  allowed: [[], { option: true }],
  page: async ({ page, allowed }, use) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) problems.push(message.text());
    });
    page.on('pageerror', (error) => problems.push(String(error)));
    await use(page);
    expect(problems.filter((text) => !allowed.some((pattern) => pattern.test(text)))).toEqual([]);
  },
});
export { expect };

declare global {
  interface Window {
    axe: typeof axe;
  }
}

export const signIn = async (page: Page, name = 'Maya') => {
  await page.goto('/login');
  await page.getByRole('button', { name: `Continue as ${name}` }).click();
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(name) })).toBeVisible();
};

export const start = async (page: Page, id: string) => {
  await page.goto(`/challenges/${id}`);
  await page.getByRole('button', { name: /^Start (challenge|anyway)$/ }).click();
  await expect(commandLine(page)).toBeVisible();
};

export const commandLine = (page: Page) => page.getByRole('textbox', { name: 'Command' });
export const output = (page: Page) => page.getByRole('log', { name: 'Terminal output' });

export const run = async (page: Page, ...commands: string[]) => {
  for (const command of commands) {
    await commandLine(page).fill(command);
    await commandLine(page).press('Enter');
  }
};

/** WCAG 2.2 AA, after entrance animations, which would otherwise be measured half transparent. Those that follow the scroll position never end by themselves. */
export const expectAccessible = async (page: Page) => {
  await page.evaluate(() => Promise.allSettled(document.getAnimations().filter((a) => a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)));
  await page.evaluate(axe.source);
  const { violations } = await page.evaluate(() =>
    window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }),
  );
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(', ')}`)).toEqual([]);
};

/** Phones widen the page to fit what sticks out, so this compares with the real screen. */
export const expectNoSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
