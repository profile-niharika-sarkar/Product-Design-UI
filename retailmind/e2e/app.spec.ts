import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow, openNav, signInAs, watchErrors } from './helpers.ts';

const PAGES = ['', '/inventory', '/forecasting', '/sales', '/suppliers', '/procurement', '/assistant', '/reports', '/settings'];

test('dashboard derives six KPIs from data and every page renders without errors or overflow', async ({ page }) => {
  const errors = watchErrors(page);
  await signInAs(page, 'Leo Brennan');
  await expect(page.getByRole('heading', { level: 1, name: /Good (morning|afternoon|evening), Leo/ })).toBeVisible();
  for (const label of ['Total revenue', 'Gross profit', 'Orders', 'Average order value', 'Inventory valuation', 'Stockout risk']) {
    await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
  }
  // KPI values are computed: switching range changes the revenue figure.
  const revenue = page.getByRole('img', { name: /^£[\d,]+$/ }).first();
  const before = await revenue.getAttribute('aria-label');
  await page.getByRole('radio', { name: '7D' }).click();
  await expect(revenue).not.toHaveAttribute('aria-label', before!);

  for (const p of PAGES) {
    await page.goto(`/app${p}`);
    await expect(page.locator('main h1')).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }
  expect(errors).toEqual([]);
});

test('navigation works from the sidebar or mobile drawer', async ({ page }) => {
  await signInAs(page, 'Leo Brennan');
  await openNav(page);
  await page.getByRole('link', { name: 'Suppliers' }).click();
  await expect(page).toHaveURL(/\/app\/suppliers$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Suppliers' })).toBeVisible();
});

test('stock adjustment updates metrics, confirms with a toast and persists', async ({ page }) => {
  const errors = watchErrors(page);
  await signInAs(page, 'Leo Brennan', '/app/inventory');
  await page.getByText('San Marzano Tomatoes 400g').first().click();
  const drawer = page.getByRole('dialog', { name: /San Marzano Tomatoes 400g/ });
  await expect(drawer).toBeVisible();
  const onHand = drawer.getByText('On hand', { exact: true }).locator('..').getByRole('img');
  const before = Number((await onHand.getAttribute('aria-label'))!.replace(/,/g, ''));

  await drawer.getByLabel('Quantity').fill('12');
  await drawer.getByRole('button', { name: 'Add stock', exact: true }).and(drawer.locator('[type=submit]')).click();
  await expect(page.getByText('Stock updated')).toBeVisible();
  await expect(onHand).toHaveAttribute('aria-label', String(before + 12));

  await page.reload();
  const again = page.getByRole('dialog', { name: /San Marzano Tomatoes 400g/ });
  await expect(again.getByText('On hand', { exact: true }).locator('..').getByRole('img')).toHaveAttribute('aria-label', String(before + 12));
  expect(errors).toEqual([]);
});

test('removing more stock than is on hand is rejected by validation', async ({ page }) => {
  await signInAs(page, 'Leo Brennan', '/app/inventory');
  await page.getByText('Butter Croissant (4 pack)').first().click();
  const drawer = page.getByRole('dialog', { name: /Butter Croissant/ });
  await drawer.getByRole('radio', { name: 'Remove stock' }).click();
  await drawer.getByLabel('Quantity').fill('100000');
  await drawer.locator('[type=submit]').click();
  await expect(drawer.getByText(/only \d+ on hand|more than/i)).toBeVisible();
});

test('purchase order moves to the next status only after it is saved', async ({ page }) => {
  const errors = watchErrors(page);
  await signInAs(page, 'Leo Brennan', '/app/procurement');
  await page.getByRole('radio', { name: 'Drafts' }).click();
  await page.getByRole('row').nth(1).click();
  const drawer = page.getByRole('dialog');
  const title = (await drawer.getByRole('heading').first().textContent())!;
  const poNumber = title.split(' ')[0];
  await drawer.getByRole('button', { name: 'Submit to supplier' }).click();
  const confirm = page.getByRole('alertdialog').or(page.getByRole('dialog', { name: 'Submit to supplier?' }));
  await confirm.getByRole('button', { name: 'Submit to supplier' }).click();
  await expect(page.getByText(`${poNumber}: submitted`)).toBeVisible();
  await expect(page.getByRole('dialog', { name: new RegExp(poNumber) }).locator('[aria-current="step"]')).toContainText('Submitted');

  // The drawer is addressable by URL, so after a reload it reopens with the saved status.
  await page.reload();
  await expect(page.getByRole('dialog', { name: new RegExp(poNumber) }).locator('[aria-current="step"]')).toContainText('Submitted');
  await page.keyboard.press('Escape');
  await page.getByRole('radio', { name: 'All' }).click();
  await expect(page.getByRole('row', { name: new RegExp(poNumber) })).toContainText('Submitted');
  expect(errors).toEqual([]);
});

test('assistant answers from records with sources, and creates drafts only after confirmation', async ({ page }) => {
  const errors = watchErrors(page);
  await signInAs(page, 'Leo Brennan', '/app/assistant');
  await page.getByRole('button', { name: 'Which products need replenishment?' }).click();
  await expect(page.getByText(/products are at or below the reorder point/)).toBeVisible();
  await expect(page.getByText('Computed directly from your records')).toBeVisible();
  await page.getByRole('button', { name: /\d+ sources/ }).click();
  await expect(page.getByText(/Product ·|products/i).first()).toBeVisible();

  await page.getByRole('button', { name: /Create \d+ draft purchase orders?/ }).click();
  const dialog = page.getByRole('alertdialog').or(page.getByRole('dialog'));
  await expect(page.getByText(/^Created PO-/)).toHaveCount(0);
  await dialog.getByRole('button', { name: /Create drafts?/ }).click();
  await expect(page.getByText(/Created PO-\d+/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('assistant abstains instead of guessing', async ({ page }) => {
  await signInAs(page, 'Priya Raman', '/app/assistant');
  await page.getByRole('textbox').fill('What will the weather be in Leeds tomorrow?');
  await page.keyboard.press('Enter');
  await expect(page.getByText(/can’t answer|can't answer|don’t have|outside/i).first()).toBeVisible();
});

test('viewer role cannot change records or reach restricted areas', async ({ page }) => {
  await signInAs(page, 'Sam Whitfield', '/app/inventory');
  await expect(page.getByRole('button', { name: 'Add product' })).toHaveCount(0);
  await page.goto('/app/assistant');
  await expect(page.getByText('Your role doesn’t include this area')).toBeVisible();
  await page.goto('/app/reports');
  await expect(page.getByText('Your role doesn’t include this area')).toBeVisible();
});

test('reports download a CSV built from records', async ({ page }) => {
  await signInAs(page, 'Priya Raman', '/app/reports');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).first().click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^retailmind-daily-30d-\d{4}-\d{2}-\d{2}\.csv$/);
  await expect(page.getByText('Daily sales summary downloaded')).toBeVisible();
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('honours the OS setting and keeps everything usable', async ({ page }) => {
    const errors = watchErrors(page);
    await signInAs(page, 'Leo Brennan');
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    await expect(page.getByText('Total revenue', { exact: true })).toBeVisible();
    await page.goto('/app/forecasting');
    await expect(page.getByText(/Recommendation|Reorder/).first()).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test('in-app motion preference persists', async ({ page }) => {
  await signInAs(page, 'Leo Brennan', '/app/settings');
  await page.getByRole('radio', { name: 'Reduced' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
});
