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
  await expect(panel.getByRole('slider', { name: 'Corner radius' })).toHaveCount(0);
  await panel.getByRole('slider', { name: 'Corner exponent' }).press('ArrowRight');
  await expect(code).toContainText('superellipse={4.1}');
  await expect(code).not.toContainText(' radius={');
  await expect(video).toHaveCSS('object-fit', 'cover');
  await expect(code).toContainText('aspect="9 / 16"');
  compile(await code.innerText(), { generate: false });
  const box = await video.boundingBox();
  expect(box!.width / box!.height).toBeCloseTo(9 / 16, 2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
});

test('Cinema plays Cloud Drift with Field controls and real playback diagnostics', async ({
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
  await expect(app.getByText('1920 × 1080')).toBeVisible();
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

test('Video uses a plain timeline by default and supports a seekable FieldProgress', async ({
  page,
}, info) => {
  await page.goto('/?preview=video#components');
  const panel = page.locator('#components');
  const media = panel.locator('video');
  const toggle = (name: string) => panel.getByRole('switch', { name, exact: true });
  await expect(media).toHaveAttribute('src', '/cloud-drift.webm');
  await expect(panel.locator('.seek svg')).toHaveCount(0);
  await toggle('Use FieldProgress').click();
  await expect(panel.locator('.seek svg')).toHaveCount(1);
  const seek = panel.getByRole('slider', { name: 'Seek', exact: true });
  await expect(seek).toBeEnabled();
  await seek.press('Home');
  await seek.press('ArrowRight');
  await expect
    .poll(() => media.evaluate((v) => (v as HTMLVideoElement).currentTime))
    .toBeGreaterThan(0);
  await panel.getByText('Buttons and hover', { exact: true }).click();
  await expect(panel.getByRole('slider', { name: 'Button radius' })).toHaveCount(0);
  await toggle('Button superellipse').click();
  const exponent = panel.getByRole('slider', { name: 'Button exponent' });
  await exponent.press('ArrowRight');
  await expect(panel.locator('.surface span')).toHaveAttribute('data-field-curve', '4.1');
  await expect(panel.getByRole('button', { name: 'Player settings' })).toHaveAttribute(
    'data-field-curve',
    '4.1',
  );
  await expect(panel.locator('.frame')).not.toHaveAttribute('data-field-curve');
  await expect(panel.locator('code')).toContainText('"superellipse":4.1');
  await toggle('Button superellipse').click();
  await expect(exponent).toHaveCount(0);
  await expect(panel.locator('.surface span')).not.toHaveAttribute('data-field-curve');
  await toggle('Hover effects').click();
  await expect(panel.getByRole('slider', { name: 'Hover scale' })).toHaveCount(0);
  await expect(panel.locator('code')).toContainText('"hover":false');
  compile(await panel.locator('code').innerText(), { generate: false });
  await panel.getByRole('button', { name: 'Player settings' }).click();
  const settings = panel.getByRole('group', { name: 'Playback settings' });
  await expect(settings).toBeVisible();
  const box = await media.boundingBox();
  const menu = (await settings.boundingBox())!;
  expect(menu.y).toBeGreaterThanOrEqual(box!.y);
  expect(menu.y + menu.height).toBeLessThanOrEqual(box!.y + box!.height + 1);
  expect(menu.x).toBeGreaterThan(box!.x + box!.width * 0.15);
  expect(menu.x + menu.width).toBeLessThanOrEqual(box!.x + box!.width);
  await expect(panel.getByRole('button', { name: 'Dismiss settings' })).toBeAttached();
  await panel.locator('.stage').screenshot({ path: info.outputPath('video-settings.png') });
});

test('Cloud Drift continues playing when another tab is active', async ({ page, context }) => {
  await page.goto('/?preview=sidebar#components');
  const media = page.locator('#components video');
  await expect(media).toHaveAttribute('src', '/cloud-drift.webm');
  await page.locator('#components').getByRole('switch', { name: 'Playing' }).click();
  const position = () => media.evaluate((v) => (v as HTMLVideoElement).currentTime);
  await expect.poll(position).toBeGreaterThan(0);
  const other = await context.newPage();
  await other.bringToFront();
  const initial = await position();
  await expect.poll(position).toBeGreaterThan(initial + 0.3);
  await other.close();
  await expect(media).toHaveJSProperty('paused', false);
});

test('player themes sync with the surrounding preset and allow independent overrides', async ({
  page,
}, info) => {
  await page.goto('/?preview=video#components');
  const panel = page.locator('#components');
  const stage = panel.locator('.stage');
  const bar = stage.locator('.bar');
  await expect(bar).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(bar).toHaveCSS('background-color', 'rgb(16, 28, 51)');
  await panel.locator('summary').filter({ hasText: 'Theming' }).click();
  const surrounding = panel.getByRole('group', { name: 'Surrounding theme' });
  await surrounding.getByRole('button', { name: 'Dusk' }).click();
  await expect(bar).toHaveCSS('background-color', 'rgb(255, 245, 236)');
  await stage.getByRole('button', { name: 'Player settings' }).click();
  await stage.getByRole('button', { name: 'Theming' }).click();
  const sheet = stage.getByRole('group', { name: 'Theming' });
  const select = sheet.getByRole('combobox', { name: 'Player theme' });
  await select.selectOption('System');
  await expect(bar).toHaveCSS('background-color', 'rgb(16, 28, 51)');
  await select.selectOption('Daylight');
  await expect(sheet).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await sheet.getByRole('combobox', { name: 'Hover color' }).selectOption('Lavender');
  await expect(panel.locator('code')).toContainText('hoverColor="Lavender"');
  await expect(panel.locator('code')).toContainText('theme="Daylight"');
  await stage.screenshot({ path: info.outputPath('player-theme.png') });
  await select.selectOption('Sync');
  await expect(sheet).toHaveCSS('background-color', 'rgb(255, 245, 236)');
  await sheet.getByRole('button', { name: 'Close panel' }).click();
  await expect(bar).toHaveCSS('background-color', 'rgb(255, 245, 236)');
  await stage.getByRole('button', { name: 'Player settings' }).hover();
  await expect(stage.getByRole('button', { name: 'Player settings' })).toHaveCSS(
    'background-color',
    'rgb(83, 75, 131)',
  );
});

test('buffered sections retain gaps on straight and Flow timelines', async ({ page }) => {
  await page.goto('/?preview=video#components');
  const panel = page.locator('#components');
  const media = panel.locator('.stage video');
  await expect(panel.getByRole('slider', { name: 'Seek', exact: true })).toBeEnabled();
  await media.evaluate((node) => {
    const video = node as HTMLVideoElement;
    Object.defineProperty(video, 'buffered', {
      configurable: true,
      value: {
        length: 2,
        start: (i: number) => video.duration * (i ? 0.6 : 0),
        end: (i: number) => video.duration * (i ? 0.9 : 0.2),
      },
    });
    video.dispatchEvent(new Event('progress'));
  });
  const segments = panel.locator('.seek .buffer');
  await expect(segments).toHaveCount(2);
  const bounds = await segments.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect()),
  );
  expect(bounds[0].right).toBeLessThan(bounds[1].left);
  await panel.getByRole('switch', { name: 'Use FieldProgress' }).click();
  await expect(panel.locator('.seek path.buffer')).toHaveCount(2);
  await expect(segments.last()).not.toHaveCSS('clip-path', 'none');
  await panel.getByRole('switch', { name: 'Show preload' }).click();
  await expect(segments).toHaveCount(0);
  await expect(panel.locator('code')).toContainText('showBuffer={false}');
});
