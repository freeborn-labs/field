import { expect, test } from '@playwright/test';

test('Expression cycles through five contours and responds to the slider', async ({ page }) => {
  await page.goto('/#foundations');
  const button = page.getByRole('button', { name: /Change shape/ });
  const mark = button.locator('.mark');
  const contour = () => mark.evaluate((el) => getComputedStyle(el).clipPath);
  const original = await contour();
  const shapes = new Set<string>();
  for (const name of ['Bloom', 'Glint', 'Sunburst', 'Clover', 'Orbit']) {
    await expect(button).toHaveAccessibleName('Change shape, currently ' + name);
    await expect(mark).toHaveCSS('background-image', 'none');
    await expect(mark).toHaveCSS('background-color', 'rgb(172, 160, 247)');
    shapes.add(await contour());
    await button.click();
  }
  expect(shapes.size).toBe(5);
  expect(await contour()).toBe(original);
  await page.getByRole('slider').press('End');
  await expect.poll(contour).not.toBe(original);
  await button.press('Enter');
  await expect(button).toHaveAccessibleName(/Glint/);
  await button.screenshot({
    path: 'test-results/expression-' + page.viewportSize()?.width + '.png',
  });
});
