import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow, watchErrors } from './helpers.ts';

test.describe('landing page', () => {
  test('shows the hero, both CTAs and every section', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Turn Retail Data Into Smarter Decisions.' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Explore Dashboard/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Discover Features' }).first()).toBeVisible();
    // Ten sections: hero, connects strip, problem, features, how, forecast, assistant, workflow, security, CTA.
    await expect(page.locator('main > section')).toHaveCount(10);
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test('Discover Features jumps to the features section', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Discover Features' }).first().click();
    await expect(page).toHaveURL(/#features$/);
    await expect(page.getByRole('heading', { name: /Everything a store team needs/ })).toBeInViewport();
  });

  test('Explore Dashboard asks a signed-out visitor to pick a demo profile', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Explore Dashboard/ }).first().click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign in to RetailMind' })).toBeVisible();
  });

  test('unknown public URLs show a not-found page', async ({ page }) => {
    await page.goto('/nope');
    await expect(page.getByText('This page doesn’t exist')).toBeVisible();
  });
});
