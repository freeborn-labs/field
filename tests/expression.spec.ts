import { expect, test } from '@playwright/test';

test('Expression cycles through five contours and responds to the slider', async ({ page }) => {
  await page.goto('/#foundations');
  const button = page.getByRole('button', { name: /Change shape/ });
  const mark = button.locator('.mark');
  const contour = () => mark.evaluate((el) => getComputedStyle(el).clipPath);
  const original = await contour();
  const shapes = new Set<string>();
  const colors = new Set<string>();
  for (const name of ['Bloom', 'Glint', 'Sunburst', 'Clover', 'Orbit']) {
    await expect(button).toHaveAccessibleName('Change shape, currently ' + name);
    await expect(mark).toHaveCSS('background-image', 'none');
    colors.add(await mark.evaluate((el) => getComputedStyle(el).backgroundColor));
    shapes.add(await contour());
    await button.click();
  }
  expect(shapes.size).toBe(5);
  expect(colors.size).toBe(5);
  expect(await contour()).toBe(original);
  await page.getByRole('slider', { name: 'Adjust the shapes' }).press('End');
  await expect.poll(contour).not.toBe(original);
  await button.press('Enter');
  await expect(button).toHaveAccessibleName(/Glint/);
  await button.screenshot({
    path: 'test-results/expression-' + page.viewportSize()?.width + '.png',
  });
});

test('workspace marks reflect selection and completion', async ({ page }) => {
  await page.goto('/#examples');
  await page.waitForLoadState('networkidle');
  const groups = page.locator('.group');
  const first = groups.first().locator('.mark');
  const second = groups.last().locator('.mark');
  await expect(first).toHaveAttribute('data-shape', 'Bloom');
  await expect(second).toHaveAttribute('data-shape', 'Sunburst');
  const previous = await second.evaluate((el) => getComputedStyle(el).clipPath);
  await groups.last().locator('h4 button').click();
  await expect(second).not.toHaveCSS('clip-path', previous);
  for (const box of await groups.first().getByRole('checkbox').all()) await box.check();
  await expect(first).toHaveAttribute('data-shape', 'Clover');
  const wave = page.locator('#examples .indicator path');
  await wave.scrollIntoViewIfNeeded();
  await expect(wave.locator('..')).toHaveAttribute('data-paused', 'true');
  await expect(wave).toHaveCSS('transform', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const position = () => wave.getAttribute('d');
  const initial = await position();
  await expect.poll(position).not.toBe(initial);
});

test('Expression holds its hover pose after morphing', async ({ page }) => {
  await page.goto('/#foundations');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const button = page.getByRole('button', { name: /Change shape/ });
  const figure = button.locator('.mark');
  await button.hover();
  await button.click();
  await expect(button).toHaveAccessibleName(/Glint/);
  await figure.evaluate(async (el) => {
    await Promise.all(
      el
        .getAnimations({ subtree: true })
        .filter((a) => a instanceof CSSTransition)
        .map((a) => a.finished),
    );
  });
  await expect(figure).not.toHaveCSS('transform', 'none');
  await page.mouse.move(0, 0);
  await expect(figure).toHaveCSS('transform', 'none');
});
