import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
});
test('artwork loads and sections fit', async ({ page }, info) => {
  await expect(page.getByRole('heading', { name: 'Field', exact: true })).toBeVisible();
  await page.locator('picture img').evaluate((image: HTMLImageElement) => image.decode());
  const edge = await page.locator('picture').evaluate((el) => {
    const layer = getComputedStyle(el, '::after');
    return { startsAt: parseFloat(layer.top) / el.clientHeight, opacity: layer.opacity };
  });
  expect(edge.opacity).toBe('1');
  expect(edge.startsAt).toBeCloseTo(info.project.name === 'phone' ? 0.77 : 0.68, 2);
  await page.screenshot({ path: info.outputPath('site.png'), fullPage: true });
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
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
  await page.getByLabel('Issue title').fill('Review glass artwork');
  await page.getByText('Add issue', { exact: true }).click();
  await page.getByRole('checkbox', { name: /Review glass artwork/ }).check();
  await page.getByRole('switch', { name: 'Hide done' }).click();
  await expect(page.getByText('Review glass artwork')).toHaveCount(0);
  await page.getByRole('button', { name: 'Appearance' }).click();
  await page.getByLabel('Cover light').selectOption('Dusk');
  await page.getByRole('switch', { name: 'Compact issue rows' }).click();
  await page.getByRole('button', { name: 'Workspace' }).click();
  await expect(page.locator('.compact').first()).toBeVisible();
});

test('tablet artwork preserves its proportions', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  const art = page.locator('picture img');
  await expect(art).toHaveCSS('object-fit', 'cover');
  await expect
    .poll(() => art.evaluate((el: HTMLImageElement) => el.currentSrc))
    .toContain('tall.webp');
});
