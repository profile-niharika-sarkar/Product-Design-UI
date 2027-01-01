import { expect, expectAccessible, signIn, test } from './fixtures';

const key = 'practice-intelligence';

test.describe('when a page’s code can’t be loaded', () => {
  test.use({ allowed: [/dynamically imported module|Failed to load resource|ERR_FAILED/] });

  test('the navigation stays and a reload recovers', async ({ page }) => {
    await signIn(page);
    await page.route('**/assets/Assistant-*.js', (route) => route.abort());
    const nav = page.getByRole('navigation', { name: 'Main' });
    await nav.getByRole('link', { name: 'AI Assistant' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'This page needs a refresh' })).toBeVisible();
    await expectAccessible(page);

    await nav.getByRole('link', { name: 'Practice Labs' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Practice Labs' })).toBeVisible();

    await nav.getByRole('link', { name: 'AI Assistant' }).click();
    await page.unroute('**/assets/Assistant-*.js');
    await page.getByRole('button', { name: 'Reload' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'AI Assistant' })).toBeVisible();
  });
});

test.describe('when saved progress breaks a page', () => {
  test.use({ allowed: [/./] });

  test('clearing it starts again', async ({ page }) => {
    await signIn(page);
    await page.evaluate((name) => {
      const saved = JSON.parse(localStorage[name]);
      saved.learners.beginner.events = [{ kind: 'challenge-finished', at: '2026-01-01T00:00:00Z' }];
      localStorage[name] = JSON.stringify(saved);
    }, key);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeVisible();
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Clear saved progress' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Clear progress' }).click();
    await signIn(page);
  });
});

test('unreadable progress starts fresh and says so', async ({ page }) => {
  await page.goto('/login');
  await page.evaluate((name) => localStorage.setItem(name, '{broken'), key);
  await page.reload();
  await expect(page.getByText('Saved progress couldn’t be read').or(page.getByText("Saved progress couldn't be read"))).toBeVisible();
  await signIn(page);
});

test('blocked storage still lets someone explore', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('blocked', 'SecurityError'); } }));
  await signIn(page);
  await expect(page.getByText("Progress isn't being saved")).toBeVisible();
});
