import { test, expect } from '@playwright/test';
import { compile } from 'svelte/compiler';

test('cover presets keep one crop and independent filter IDs', async ({ page }, info) => {
  await page.goto('/#components');
  await page.waitForLoadState('networkidle');
  const panel = page.locator('#components');
  const choose = (name: string) => panel.getByRole('button', { name, exact: true }).click();
  await choose('Cover light');
  const workspace = page.locator('#examples');
  const filter = await panel.locator('filter').getAttribute('id');
  expect(filter).toBeTruthy();
  await expect(workspace.locator('filter')).not.toHaveAttribute('id', filter!);
  for (const preset of ['Daylight', 'Dusk', 'Night', 'Nothing']) {
    await choose(preset);
    const layer = panel.locator('[data-light="' + preset + '"]');
    await expect(layer).toHaveCSS('opacity', '1');
    await expect(layer).toHaveCSS('background-position', '50% 81%');
    await expect(layer).toHaveCSS('background-image', /meadow\.webp/);
    await expect(panel.locator('code')).toContainText('preset="' + preset + '"');
    await expect(workspace.locator('[data-light="Daylight"]')).toHaveCSS('opacity', '1');
  }
  const night = panel.locator('[data-light="Night"]');
  expect(await night.evaluate((el) => getComputedStyle(el).filter)).toContain(filter);
  await expect(night).toHaveCSS('transition-duration', '0s');
  await panel.locator('.panel').screenshot({ path: info.outputPath('cover-light.png') });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(night).toHaveCSS('transition-duration', '0.85s');
  await panel.getByRole('switch', { name: 'Crossfade' }).click();
  await expect(night).toHaveCSS('transition-duration', '0s');
  await expect(panel.locator('code')).toContainText('duration={0}');
  compile(await panel.locator('code').innerText(), { generate: false });
  await choose('Reset preview');
  await expect(panel.getByRole('button', { name: 'System' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
