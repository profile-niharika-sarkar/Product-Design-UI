import { commandLine, expect, expectAccessible, expectNoSidewaysScroll, output, run, signIn, start, test } from './fixtures';

test('from a lesson, through two faults, to a score that shows up everywhere', async ({ page }) => {
  await signIn(page);

  // Whatever the overview says about the gap has to change once the challenge is solved.
  const map = page.getByRole('main').getByRole('link', { name: /^Networking/ });
  await expect(map).toContainText('Services and endpoints: not started');
  const road = page.getByRole('region', { name: 'Your journey' });
  await expect(road.locator('[aria-current=step]')).toContainText(/Services.*You are here/);

  await test.step('finish the lesson and accept the practice it offers', async () => {
    await page.goto('/learning/connecting-applications/services');
    await page.getByRole('button', { name: 'Mark as complete' }).click();
    await page.getByRole('link', { name: 'Practise now' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'The release that never went live' })).toBeVisible();
    await page.getByRole('button', { name: 'Start challenge' }).click();
  });

  const help = page.getByRole('region', { name: 'Assistant', exact: true });
  const dialog = page.getByRole('dialog');
  const live = page.getByRole('region', { name: 'Live map' });

  await test.step('meet the first fault, get a hint and fix it in the editor', async () => {
    await run(page, 'kubectl apply -f deployment.yaml');
    await expect(live).toContainText('Something isn’t ready. Why?');
    await live.getByRole('button', { name: /^Inspect pod/ }).first().click();
    await expect(commandLine(page)).toHaveValue(/^kubectl describe pod web-frontend-/);
    await commandLine(page).press('Enter');
    await expect(live).toContainText('The pods can’t get their image.');
    await expect(help.getByRole('heading', { name: 'The image can’t be downloaded' })).toBeVisible();
    const where = page.getByRole('list', { name: 'Where you are' }).locator('[aria-current=step]');
    await expect(where).toHaveText('Fix it');
    await output(page).getByRole('button', { name: 'See why' }).click();
    await expect(help.getByRole('region', { name: 'Current problem' })).toBeFocused();
    await expectAccessible(page);
    await help.getByRole('button', { name: /^Show where to look/ }).click();

    await page.getByRole('button', { name: 'Edit deployment.yaml' }).click();
    const editor = page.getByRole('textbox', { name: 'Contents of deployment.yaml' });
    await editor.fill((await editor.inputValue()).replace('alpnie', 'alpine'));
    await page.getByRole('button', { name: 'Save' }).click();
    await run(page, 'kubectl apply -f .', 'kubectl rollout status deployment/web-frontend');
    await expect(output(page)).toContainText('successfully rolled out');
  });

  await test.step('validation finds the second fault, and a refresh loses nothing', async () => {
    await page.getByRole('button', { name: 'Validate', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'Not there yet' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Back to the terminal' }).click();
    await run(page, 'kubectl get endpoints');
    await expect(live).toContainText('Visitors can’t reach the pods.');
    await page.reload();
    await expect(output(page)).toContainText('kubectl get endpoints');
    await run(page, "sed -i 's/app: web$/app: web-frontend/' service.yaml", 'kubectl apply -f service.yaml', 'curl web-frontend');
    await expect(output(page)).toContainText('Welcome to nginx!');
    await expect(live).toContainText('Visitors are getting through.');
  });

  await test.step('pass, and see the score explained', async () => {
    await page.getByRole('button', { name: 'Validate', exact: true }).click();
    await expect(dialog.getByRole('heading', { name: 'It works' })).toBeVisible();
    await dialog.getByRole('button', { name: 'See your score' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Challenge solved' })).toBeVisible();
    await expect(page.getByText('You opened 1 hint.')).toBeVisible();
    await expectAccessible(page);
  });

  await test.step('the attempt reaches the other pages', async () => {
    await page.goto('/analytics?days=7');
    await expect(page.getByRole('main').getByRole('link', { name: 'The release that never went live' }).first()).toBeVisible();
    await page.goto('/assessment?skill=networking');
    await expect(page.getByRole('main').getByRole('link', { name: 'The release that never went live' }).first()).toBeVisible();
    await page.goto('/');
    await expect(page.getByRole('main').getByRole('link', { name: /The release that never went live.*Solved with/ })).toBeVisible();
    await expect(map).toContainText('Services and endpoints: proven');
    await expect(road.getByRole('link', { name: /^The release that never went live/ })).toContainText('done');
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

  test('a challenge can be solved by touch', async ({ page }) => {
    await signIn(page);
    await start(page, 'crash-loop');
    for (const part of ['kubectl', 'get', 'pods']) await page.getByRole('group', { name: 'Command parts' }).getByRole('button', { name: part, exact: true }).tap();
    await commandLine(page).press('Enter');
    await page.getByRole('button', { name: 'Explain', exact: true }).tap();
    await expect(page.getByRole('heading', { name: 'The container keeps stopping' })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('tab', { name: /^Task/ }).tap();
    await page.getByRole('button', { name: 'Edit worker.yaml' }).tap();
    const editor = page.getByRole('textbox', { name: 'Contents of worker.yaml' });
    await editor.fill((await editor.inputValue()).replace('QUEUE_URI', 'QUEUE_URL'));
    await page.getByRole('button', { name: 'Save' }).tap();
    await run(page, 'kubectl apply -f worker.yaml', 'kubectl rollout status deploy/orders-worker');
    await expect(output(page)).toContainText('successfully rolled out');

    // The check wants a pod that stays up, so it passes only once some time has gone by.
    const dialog = page.getByRole('dialog');
    await expect(async () => {
      await page.getByRole('button', { name: 'Validate', exact: true }).tap();
      await dialog.getByRole('button', { name: /Back to the terminal|See your score/ }).waitFor();
      const passed = await dialog.getByRole('button', { name: 'See your score' }).isVisible();
      if (!passed) await dialog.getByRole('button', { name: 'Back to the terminal' }).tap();
      expect(passed).toBe(true);
    }).toPass({ timeout: 25_000, intervals: [3000] });
    await dialog.getByRole('button', { name: 'See your score' }).tap();
    await expect(page.getByRole('heading', { level: 1, name: 'Challenge solved' })).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});

test('the assistant explains a command and keeps the conversation', async ({ page }) => {
  await signIn(page);
  await page.goto('/assistant');
  const question = page.getByRole('textbox', { name: 'Ask a question' });
  await question.fill('What is a Service?');
  await question.press('Enter');
  await expect(page.getByText('stable address in front of changing pods')).toBeVisible();
  await expect(page.getByText('Prepared answers, not a live AI model.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('stable address in front of changing pods')).toBeVisible();
});
