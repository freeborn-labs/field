import { test, expect } from '@playwright/test';
import { compile } from 'svelte/compiler';

test('a standalone theme can link a cover without changing the workspace', async ({
  page,
}, info) => {
  await page.goto('/#components');
  await page.waitForLoadState('networkidle');
  const panel = page.locator('#components');
  await panel.getByRole('button', { name: 'Theme switcher' }).click();
  const preview = panel.locator('[data-field-theme]');
  await expect(preview.locator('.sky')).toHaveCount(0);
  await panel.getByRole('button', { name: 'Dusk' }).press('Enter');
  await expect(preview).toHaveCSS('background-color', 'rgb(255, 245, 236)');
  await expect(panel.locator('code')).not.toContainText('FieldCoverLight');
  compile(await panel.locator('code').innerText(), { generate: false });
  await panel.getByRole('switch', { name: 'Sync cover light' }).click();
  await expect(preview.locator('[data-light="Dusk"]')).toHaveCSS('opacity', '1');
  await panel.getByRole('button', { name: 'Midnight' }).click();
  await expect(preview.locator('[data-light="Midnight"]')).toHaveCSS('opacity', '1');
  await expect(preview).toHaveCSS('background-color', 'rgb(16, 28, 51)');
  await expect(panel.locator('code')).toContainText('preset={theme}');
  compile(await panel.locator('code').innerText(), { generate: false });
  await expect(page.locator('#examples .preview')).toHaveAttribute('data-field-theme', 'System');
  const progress = preview.getByRole('progressbar', { name: 'Release progress' });
  await expect(progress.locator('svg')).toBeVisible();
  expect(await progress.evaluate((bar) => bar.clientWidth)).toBeLessThanOrEqual(320);
  await preview.screenshot({ path: info.outputPath('theme.png') });
  await panel.getByRole('button', { name: 'Reset preview' }).click();
  await expect(preview).toHaveAttribute('data-field-theme', 'System');
  await expect(preview.locator('.sky')).toHaveCount(0);
});

test('workspace keeps a manual cover while synced and themes the editor', async ({
  page,
}, info) => {
  await page.goto('/#examples');
  await page.waitForLoadState('networkidle');
  const app = page.locator('#examples');
  const choose = (name: string) => app.getByRole('button', { name, exact: true }).click();
  await choose('Appearance');
  const select = app.getByRole('combobox', { name: 'Cover light' });
  const sync = app.getByRole('switch', { name: 'Sync cover light' });
  await select.selectOption('Dusk');
  await choose('Midnight');
  await expect(app.locator('[data-light="Dusk"]')).toHaveCSS('opacity', '1');
  await sync.click();
  await expect(select).toBeDisabled();
  await expect(select).toHaveValue('Midnight');
  await expect(app.locator('[data-light="Midnight"]')).toHaveCSS('opacity', '1');
  await app.locator('.preview').screenshot({ path: info.outputPath('appearance.png') });
  await choose('Daylight');
  await expect(select).toHaveValue('Daylight');
  await sync.click();
  await expect(select).toBeEnabled();
  await expect(select).toHaveValue('Dusk');
  await choose('Midnight');
  await choose('Workspace');
  await expect(app.locator('[data-light="Dusk"]')).toHaveCSS('opacity', '1');
  await expect(app.getByRole('searchbox')).toHaveCSS('color', 'rgb(237, 244, 255)');
  await app.locator('.inside').screenshot({ path: info.outputPath('night-workspace.png') });
  await choose('Refine the focus ring');
  await expect(app.getByRole('dialog')).toHaveCSS('background-color', 'rgb(16, 28, 51)');
  await expect(app.getByRole('dialog').getByRole('textbox')).toHaveCSS(
    'color',
    'rgb(237, 244, 255)',
  );
});

test('system appearance follows live OS changes and respects pinned themes', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/#examples');
  await page.waitForLoadState('networkidle');
  const app = page.locator('#examples');
  const preview = app.locator('.preview');
  const night = 'rgb(16, 28, 51)';
  const day = 'rgb(255, 255, 255)';
  const choose = (name: string) => app.getByRole('button', { name, exact: true }).click();
  await expect(page.locator('.site')).toHaveCSS('color', 'rgb(237, 244, 255)');
  await expect(preview).toHaveCSS('background-color', night);
  await expect(preview.locator('[data-light="Midnight"]')).toHaveCSS('opacity', '1');
  await choose('Appearance');
  await expect(app.getByRole('button', { name: 'System', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await app.getByRole('switch', { name: 'Sync cover light' }).click();
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(preview).toHaveCSS('background-color', day);
  await expect(preview.locator('[data-light="Daylight"]')).toHaveCSS('opacity', '1');
  await choose('Dusk');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(preview).toHaveCSS('background-color', 'rgb(255, 245, 236)');
  await expect(preview.locator('[data-light="Dusk"]')).toHaveCSS('opacity', '1');
  await choose('System');
  await expect(preview).toHaveCSS('background-color', night);
  await choose('Cinema');
  await expect(app.locator('.cinema')).toHaveAttribute('data-field-theme', 'System');
});

test('Midnight uses the cover filter across the hero and matches the Expression surface', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const art = page.locator('.hero-art');
  await expect(art).toHaveCSS('filter', /hero-midnight-tone/);
  await expect(art.locator('.landscape')).toBeVisible();
  await expect(page.locator('.hero header')).toHaveCSS('filter', 'none');
  const cover = page.locator('#examples .sky filter');
  await expect(page.locator('#hero-midnight-tone')).toHaveJSProperty(
    'innerHTML',
    await cover.innerHTML(),
  );
  const tile = page.getByRole('button', { name: /Change shape, currently/ });
  for (const scheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    const surface = scheme === 'dark' ? 'rgb(28, 48, 78)' : 'rgb(238, 244, 248)';
    await expect(tile).toHaveCSS('background-color', surface);
    await expect(tile.locator('[data-shape] > span')).toHaveCSS('background-color', surface);
    await expect(page.locator('.sample > svg').first()).toHaveCSS('background-color', surface);
  }
  await expect(art).toHaveCSS('filter', 'none');
});

test('header appearance overrides the OS, survives reload and can return to system', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const picker = page.getByRole('radiogroup', { name: 'Site appearance' });
  const action = (name: string) => picker.getByRole('radio', { name, exact: true });
  const art = page.locator('.hero-art');
  const night = page.locator('#examples [data-light="Midnight"]');
  await expect(action('Follow system')).toHaveAttribute('aria-checked', 'true');
  await action('Night').click();
  await expect(art).toHaveCSS('filter', /hero-midnight-tone/);
  await expect(night).toHaveCSS('opacity', '1');
  await expect(page.locator('.site')).toHaveCSS('color', 'rgb(237, 244, 255)');
  await page.reload();
  await expect(action('Night')).toHaveAttribute('aria-checked', 'true');
  await expect(art).toHaveCSS('filter', /hero-midnight-tone/);
  await page.emulateMedia({ colorScheme: 'dark' });
  await action('Day').click();
  await expect(night).toHaveCSS('opacity', '0');
  await expect(art).toHaveCSS('filter', 'none');
  await expect(page.locator('.site')).toHaveCSS('color', 'rgb(17, 38, 50)');
  await action('Follow system').click();
  await expect(art).toHaveCSS('filter', /hero-midnight-tone/);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(art).toHaveCSS('filter', 'none');
});

test('compact switcher demo uses the header controls independently', async ({ page }) => {
  await page.goto('/?preview=theme#components');
  const panel = page.locator('#components');
  const preview = panel.locator('.theme-demo');
  await expect(panel.getByRole('switch', { name: 'Compact switcher' })).toBeChecked();
  await preview.getByRole('radio', { name: 'Night', exact: true }).click();
  await expect(preview).toHaveCSS('background-color', 'rgb(16, 28, 51)');
  await expect(
    page
      .getByRole('radiogroup', { name: 'Site appearance' })
      .getByRole('radio', { name: 'Follow system' }),
  ).toHaveAttribute('aria-checked', 'true');
  await expect(panel.locator('code')).toContainText('FieldThemeSwitcher compact');
  compile(await panel.locator('code').innerText(), { generate: false });
  await panel.getByRole('switch', { name: 'Compact switcher' }).click();
  await expect(preview.getByRole('button', { name: 'Midnight' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
