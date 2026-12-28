import { test, expect } from '@playwright/test';
import { compile } from 'svelte/compiler';

test('component previews and Svelte snippets follow the controls', async ({ page }, info) => {
  await page.goto('/#components');
  await page.waitForLoadState('networkidle');
  const panel = page.locator('#components');
  const button = (name: string) => panel.getByRole('button', { name, exact: true });
  const code = panel.locator('code');
  const choose = async (name: string) => {
    await button(name).click();
    await expect(code).toContainText(`import { Field${name} } from '@freeborn-labs/field'`);
    compile(await code.innerText(), { generate: false });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
      page.viewportSize()!.width,
    );
  };
  await choose('Button');
  await panel.getByRole('switch', { name: 'Quiet' }).click();
  await expect(code).toContainText('variant="quiet"');
  await choose('Switch');
  await panel.getByRole('switch', { name: 'Disabled' }).click();
  await expect(panel.getByRole('switch', { name: 'Notifications' })).toBeDisabled();
  await choose('Checkbox');
  await panel.getByRole('checkbox').check();
  await expect(code).toContainText('$state(true)');
  await choose('Text');
  await panel.getByRole('textbox').fill('</script>');
  await expect(code).toContainText('\\u003c/script>');
  compile(await code.innerText(), { generate: false });
  await choose('Chips');
  await button('Docs').click();
  await expect(button('Docs')).toHaveAttribute('aria-pressed', 'true');
  await expect(code).toContainText('["Design","Docs"]');
  await panel.screenshot({ path: info.outputPath('components.png') });
  await choose('Slider');
  await panel.getByRole('slider').press('End');
  await expect(code).toContainText('$state(100)');
  await choose('Tabs');
  await choose('Progress');
  await panel.getByRole('slider').press('Home');
  await expect(panel.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await choose('Mark');
  await button('Sunburst').click();
  await expect(panel.locator('.mark')).toHaveAttribute('data-shape', 'Sunburst');
  await button('Reset preview').click();
  await expect(code).toContainText('name="Bloom"');
});

test('Mark hover is optional and respects reduced motion', async ({ page }) => {
  await page.goto('/#components');
  await page.waitForLoadState('networkidle');
  const panel = page.locator('#components');
  await panel.getByRole('button', { name: 'Mark', exact: true }).click();
  const toggle = panel.getByRole('switch', { name: 'Hover animation' });
  const mark = panel.locator('.mark');
  await expect(toggle).toBeChecked();
  await mark.hover();
  await expect(mark).toHaveCSS('transform', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mark.hover();
  await expect(mark).not.toHaveCSS('transform', 'none');
  await toggle.click();
  await mark.hover();
  await expect(mark).toHaveCSS('transform', 'none');
  await expect(panel.locator('code')).toContainText('<FieldMark name="Bloom" />');
  await toggle.click();
  await expect(panel.locator('code')).toContainText('<FieldMark name="Bloom" hover />');
  await mark.hover();
  await expect(mark).not.toHaveCSS('transform', 'none');
});
