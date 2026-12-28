import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
});
test('artwork loads and sections fit', async ({ page }, info) => {
  await expect(page.getByRole('heading', { name: 'Field', exact: true })).toBeVisible();
  const photo = page.locator('.landscape');
  await photo.evaluate((image: HTMLImageElement) => image.decode());
  await expect(photo).toHaveAttribute('src', '/meadow.webp');
  await expect(page.locator('[data-light="Daylight"]')).toHaveCSS(
    'background-image',
    /meadow\.webp/,
  );
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.caption em')).toHaveCSS('font-style', 'italic');
  await page.screenshot({ path: info.outputPath('hero.png') });
  await page.screenshot({ path: info.outputPath('site.png'), fullPage: true });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [2048, 1287],
  ]) {
    await page.setViewportSize({ width, height });
    const layout = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      bottom: document.querySelector('.landscape')!.getBoundingClientRect().bottom,
      next: document.querySelector('#foundations')!.getBoundingClientRect().top,
    }));
    expect(layout.width).toBe(width);
    expect(layout.bottom).toBeCloseTo(height, 0);
    expect(layout.next).toBeCloseTo(height, 0);
  }
});
test('live controls', async ({ page }, info) => {
  if (info.project.name === 'phone') await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('navigation').getByText('Components').click();
  await page.getByText('Save changes', { exact: true }).click();
  await expect(page.getByText('Saved · 1')).toBeVisible();
  await page.getByRole('button', { name: 'Switch', exact: true }).click();
  await page.getByRole('switch', { name: 'Notifications' }).click();
  await expect(page.getByText('Notifications off')).toBeVisible();
  await page.getByRole('button', { name: 'Tabs', exact: true }).click();
  await page.getByRole('button', { name: 'Month' }).click();
  await expect(page.getByText('Viewing this month')).toBeVisible();
});
test('create and filter an issue', async ({ page }) => {
  const backlog = page.getByRole('button', { name: /Backlog/ });
  await expect(page.getByRole('button', { name: /In Progress/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await backlog.click();
  await expect(backlog).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Issue priority').selectOption('Low');
  await page.getByLabel('Issue title').fill('Review glass artwork');
  await page.getByText('Add issue', { exact: true }).click();
  await expect(backlog).toContainText('4');
  await page.getByRole('checkbox', { name: /Review glass artwork.*Low/ }).check();
  await page.getByRole('switch', { name: 'Hide done' }).click();
  await expect(page.getByText('Review glass artwork')).toHaveCount(0);
  await page.getByRole('button', { name: 'Appearance' }).click();
  await page.getByLabel('Cover light').selectOption('Dusk');
  await page.getByRole('switch', { name: 'Compact issue rows' }).click();
  await page.getByRole('button', { name: 'Workspace' }).click();
  await expect(page.locator('.compact').first()).toBeVisible();
});

test('Flow travels, pauses and responds to the shape slider', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const wave = page.locator('.wave').first();
  await page.locator('#foundations').scrollIntoViewIfNeeded();
  const position = () => wave.evaluate((el) => getComputedStyle(el).transform);
  const start = await position();
  await expect.poll(position).not.toBe(start);
  await page.getByRole('button', { name: 'Pause Flow' }).click();
  await expect(wave).toHaveCSS('animation-play-state', 'paused');
  const before = await wave.getAttribute('d');
  await page.getByRole('slider').press('End');
  await expect(wave).not.toHaveAttribute('d', before!);
  await page.getByRole('button', { name: 'Play Flow' }).click();
  await expect(wave).toHaveCSS('animation-play-state', 'running');
});

test('reduced motion pauses Flow until played', async ({ page }) => {
  const wave = page.locator('.wave').first();
  await expect(wave).toHaveCSS('animation-play-state', 'paused');
  await page.getByRole('button', { name: 'Play Flow' }).click();
  await expect(wave).toHaveCSS('animation-play-state', 'running');
});

test('Midnight fades from Dusk and stays selected in the workspace', async ({ page }, info) => {
  await page.getByRole('button', { name: 'Appearance' }).click();
  const select = page.getByLabel('Cover light');
  const night = page.locator('[data-light="Midnight"]');
  const toggle = page.getByRole('switch', { name: 'Compact issue rows' });
  const toggleRight = await toggle
    .locator('span')
    .evaluate((el) => el.getBoundingClientRect().right);
  expect(toggleRight).toBeCloseTo(
    await select.evaluate((el) => el.getBoundingClientRect().right),
    0,
  );
  await select.selectOption('Dusk');
  await expect(night).toHaveCSS('transition-duration', '0s');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(night).toHaveCSS('transition-property', 'opacity');
  await select.selectOption('Midnight');
  await expect
    .poll(() => night.evaluate((el) => Number(getComputedStyle(el).opacity)))
    .toBeGreaterThan(0);
  await expect(night).toHaveCSS('opacity', '1');
  await expect(night).toHaveCSS('background-image', /meadow\.webp/);
  await page.getByRole('button', { name: 'Workspace' }).click();
  await expect(night).toHaveCSS('opacity', '1');
  await expect(night).toHaveCSS('filter', /midnight-tone/);
  await page.locator('.sky').screenshot({ path: info.outputPath('midnight.png') });
  await page.getByRole('button', { name: 'Appearance' }).click();
  await select.selectOption('Daylight');
  await expect(night).toHaveCSS('opacity', '0');
});
