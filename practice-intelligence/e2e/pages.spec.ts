import { expect, expectAccessible, expectNoSidewaysScroll, signIn, test } from './fixtures';

const pages = [
  '/',
  '/learning',
  '/learning/connecting-applications/services',
  '/challenges',
  '/challenges?view=all',
  '/challenges/release-never-live',
  '/challenges/dns-lookup/result/seed-dns-lookup-11',
  '/labs',
  '/labs/kubernetes-sandbox',
  '/assistant',
  '/assessment',
  '/analytics',
  '/settings',
  '/design-system',
  '/nowhere',
];

for (const [width, height] of [
  [375, 812],
  [768, 1024],
  [1280, 800],
  [1440, 900],
] as const) {
  test.describe(`${width} wide`, () => {
    test.use({ viewport: { width, height }, isMobile: width < 1024, hasTouch: width < 1024 });

    test('every page opens from its address, fits and is accessible', async ({ page }) => {
      test.slow();
      await signIn(page);
      for (const path of pages) {
        await test.step(path, async () => {
          await page.goto(path);
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
          await expect(page.getByText('Something went wrong')).toBeHidden();
          await expectNoSidewaysScroll(page);
          await expectAccessible(page);
        });
      }
    });
  });
}

test('says it is not an official product, before and after signing in', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByText('Not an official KodeKloud product', { exact: false })).toBeVisible();
  await expect(page).toHaveTitle(/Practice Intelligence/);
  await signIn(page);
  await expect(page.getByText('Not an official KodeKloud product', { exact: false })).toBeVisible();
});

test('a link opened while signed out is where signing in leads', async ({ page }) => {
  await page.goto('/analytics');
  await page.getByRole('button', { name: 'Continue as Daniel' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Learning Analytics' })).toBeVisible();
});

for (const width of [375, 1440]) {
  test(`the case study opens from the login page, and everything it links to exists, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/login');
    await page.getByRole('link', { name: 'Read the case study' }).click();
    await expect(page.getByRole('heading', { level: 1, name: /^Practice Intelligence: Designing the Missing Link/ })).toBeVisible();
    await expect(page.getByText('isn’t affiliated with')).toBeVisible();
    const files = await page.$$eval('main a, main img, video, source, track', (items) => [...new Set(items.flatMap((item) => ['href', 'src', 'poster'].map((name) => item.getAttribute(name)).filter((path) => path !== null)))]);
    for (const file of files) {
      const response = await page.request.head(file);
      // An address that doesn't exist gets the app's page instead of a 404.
      expect(response.headers()['content-type'], file).toMatch({ webp: /image\/webp/, jpg: /image\/jpeg/, mp4: /video\/mp4/, vtt: /text\/vtt/, pdf: /application\/pdf/ }[file.split('.').at(-1)!] ?? /text\/html/);
    }
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });
}
