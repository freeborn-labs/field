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
  await expect(page.locator('#examples .preview')).toHaveAttribute('data-field-theme', 'Daylight');
  const progress = preview.getByRole('progressbar', { name: 'Release progress' });
  const review = preview.getByRole('checkbox', { name: 'Review cover artwork' });
  await expect(progress).toHaveAttribute('aria-valuenow', '75');
  await review.click();
  await expect(progress).toHaveAttribute('aria-valuenow', '100');
  await review.click();
  await expect(progress).toHaveAttribute('aria-valuenow', '75');
  await preview.screenshot({ path: info.outputPath('theme.png') });
  await panel.getByRole('button', { name: 'Reset preview' }).click();
  await expect(preview).toHaveAttribute('data-field-theme', 'Daylight');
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
