import { test, expect } from '@playwright/test';
import { compile } from 'svelte/compiler';

test('toggle shapes follow each control and the copied example', async ({ page }, info) => {
  await page.goto('/#components');
  await page.waitForLoadState('networkidle');
  const panel = page.locator('#components');
  const choose = (name: string) => panel.getByRole('button', { name, exact: true }).click();
  const toggle = (name: string) => panel.getByRole('switch', { name, exact: true }).click();
  const slider = (name: string) => panel.getByRole('slider', { name, exact: true });
  const code = panel.locator('code');
  for (const name of ['Switch', 'Checkbox', 'Chips']) {
    await choose(name);
    await toggle('Superellipse');
    await toggle('Separate states');
    await slider('Toggled exponent').press('End');
    await slider('Untoggled exponent').press('Home');
    const target =
      name === 'Chips'
        ? panel.getByRole('button', { name: 'Design' })
        : panel.locator('.stage span').first();
    const click = () =>
      name === 'Switch'
        ? toggle('Notifications')
        : name === 'Chips'
          ? target.click()
          : panel.getByRole('checkbox').click();
    if (name === 'Checkbox') await click();
    await expect(target).toHaveAttribute('data-field-curve', '6');
    await click();
    await expect(target).toHaveAttribute('data-field-curve', '2');
    await toggle('Untoggled superellipse');
    await expect(slider('Untoggled exponent')).toBeDisabled();
    await expect(target).not.toHaveAttribute('data-field-curve');
    await expect(code).toContainText('superellipse={{ on: 6, off: false }}');
    compile(await code.innerText(), { generate: false });
    await click();
    await expect(target).toHaveAttribute('data-field-curve', '6');
    if (name === 'Switch')
      await panel.locator('.panel').screenshot({ path: info.outputPath('shape-switch.png') });
    await choose('Reset preview');
    await expect(target).not.toHaveAttribute('data-field-curve');
  }
  await choose('Superellipse');
  const dot = panel.locator('.shape-sliders i').first();
  await expect
    .poll(() => dot.evaluate((node) => getComputedStyle(node, '::after').width))
    .toBe('14px');
  await slider('Size').press('End');
  await expect(dot).toHaveCSS('--portion', '1');
  await toggle('Separate states');
  const outline = panel.locator('.stage polygon');
  const before = await outline.getAttribute('points');
  await toggle('Toggled');
  await expect(outline).not.toHaveAttribute('points', before!);
  await expect(code).toContainText('size={160}');
  compile(await code.innerText(), { generate: false });
  await panel.locator('.panel').screenshot({ path: info.outputPath('shape-states.png') });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
});
