import { test, expect } from '@playwright/test';
import { compile } from 'svelte/compiler';

test('sidebar controls video playback and preserves settings when collapsed', async ({
  page,
}, info) => {
  await page.goto('/?preview=sidebar#components');
  const panel = page.locator('#components');
  const sidebar = panel.getByRole('complementary', { name: 'Playback' });
  const video = panel.locator('video');
  const toggle = (name: string) => panel.getByRole('switch', { name, exact: true });
  const code = panel.locator('code');
  await expect(sidebar).toBeVisible();
  compile(await code.innerText(), { generate: false });
  await toggle('Loop').click();
  await expect(video).toHaveJSProperty('loop', false);
  await sidebar.getByRole('button', { name: 'Collapse Playback' }).click();
  await expect(toggle('Loop')).toBeHidden();
  await sidebar.getByRole('button', { name: 'Expand Playback' }).press('Enter');
  await expect(toggle('Loop')).toHaveAttribute('aria-checked', 'false');
  await toggle('Playing').click();
  await expect
    .poll(() => video.evaluate((v) => (v as HTMLVideoElement).currentTime))
    .toBeGreaterThan(0);
  await toggle('Playing').click();
  await expect(video).toHaveJSProperty('paused', true);
  await panel.locator('.stage').screenshot({ path: info.outputPath('sidebar.png') });
  await panel.getByRole('button', { name: 'Video', exact: true }).click();
  await toggle('Portrait').click();
  await toggle('Crop to fill').click();
  await toggle('Superellipse').click();
  await expect(video).toHaveCSS('object-fit', 'cover');
  await expect(code).toContainText('aspect="9 / 16"');
  compile(await code.innerText(), { generate: false });
  const box = await video.boundingBox();
  expect(box!.width / box!.height).toBeCloseTo(9 / 16, 2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
});
