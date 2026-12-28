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

test('Cinema plays Afterlight with Field controls and real playback diagnostics', async ({
  page,
}, info) => {
  await page.goto('/?preview=cinema#examples');
  const app = page.locator('#examples');
  const button = (name: string) => app.getByRole('button', { name, exact: true });
  const media = app.locator('video');
  await expect(media).toHaveJSProperty('controls', false);
  await app.locator('.cinema').screenshot({ path: info.outputPath('cinema.png') });
  await button('Play video').click();
  await expect
    .poll(() => media.evaluate((v) => (v as HTMLVideoElement).currentTime))
    .toBeGreaterThan(0);
  await button('Pause').click();
  await button('Mute').click();
  await expect(media).toHaveJSProperty('muted', true);
  await button('Player settings').click();
  await app.getByRole('combobox', { name: 'Speed', exact: true }).selectOption({ label: '1.5×' });
  await expect(media).toHaveJSProperty('playbackRate', 1.5);
  await app
    .getByRole('combobox', { name: 'Captions', exact: true })
    .selectOption({ label: 'English' });
  await expect
    .poll(() => media.evaluate((v) => (v as HTMLVideoElement).textTracks[0].mode))
    .toBe('showing');
  await button('Stats for nerds').click();
  await expect(app.getByText('1280 × 720')).toBeVisible();
  await expect(app.getByText('Frames dropped')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button('Player settings')).toBeFocused();
  await app.getByRole('slider', { name: 'Seek' }).press('End');
  await app.getByRole('slider', { name: 'Corner exponent' }).press('ArrowRight');
  await expect(app.locator('.frame')).toHaveAttribute('data-field-curve', '4.1');
  await app.getByRole('button', { name: /Tide/ }).click();
  await expect(media).toHaveAttribute('src', '/tide.webm');
  await expect(media).toHaveJSProperty('paused', true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
});
