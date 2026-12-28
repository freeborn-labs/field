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

test('Superellipse adjusts control corners and the standalone shape', async ({ page }, info) => {
  await page.goto('/#components');
  await page.waitForLoadState('networkidle');
  const panel = page.locator('#components');
  const select = (name: string) => panel.getByRole('button', { name, exact: true }).click();
  const power = panel.getByRole('slider', { name: 'Corner exponent' });
  const target = panel.locator('.stage [data-field-curve]').first();
  for (const name of ['Button', 'Switch', 'Checkbox', 'Text', 'Chips', 'Slider']) {
    await select(name);
    await expect(target).toHaveCount(0);
    await panel.getByRole('switch', { name: 'Superellipse' }).click();
    await expect(target).toHaveAttribute('data-field-curve', '4');
    if (name === 'Checkbox') await panel.getByRole('checkbox').check();
    const before = await target.evaluate(
      (el) =>
        getComputedStyle(el).getPropertyValue('corner-shape') || getComputedStyle(el).borderRadius,
    );
    await power.press('End');
    await expect(target).toHaveAttribute('data-field-curve', '6');
    await expect
      .poll(() =>
        target.evaluate(
          (el) =>
            getComputedStyle(el).getPropertyValue('corner-shape') ||
            getComputedStyle(el).borderRadius,
        ),
      )
      .not.toBe(before);
    await expect(panel.locator('code')).toContainText('superellipse={6}');
    compile(await panel.locator('code').innerText(), { generate: false });
    await select('Reset preview');
    await expect(target).toHaveCount(0);
  }
  await select('Superellipse');
  const outline = panel.locator('.stage polygon');
  const points = await outline.getAttribute('points');
  await power.press('Home');
  await expect(outline).not.toHaveAttribute('points', points!);
  await expect(panel.locator('code')).toContainText('power={2}');
  await select('Reset preview');
  await expect(outline).toHaveAttribute('points', points!);
  await panel.screenshot({ path: info.outputPath('superellipse.png') });
});

test('progress motion respects speed, toggle and reduced motion', async ({ page }, info) => {
  await page.goto('/#components');
  await page.waitForLoadState('networkidle');
  const panel = page.locator('#components');
  await panel.getByRole('button', { name: 'Progress', exact: true }).click();
  const toggle = panel.getByRole('switch', { name: 'Animate' });
  const bar = panel.getByRole('progressbar');
  const wave = bar.locator('path').first();
  await expect(wave).toHaveCSS('stroke-linecap', 'round');
  const completion = panel.getByRole('slider', { name: 'Completion' });
  await bar.screenshot({ path: info.outputPath('progress.png') });
  await completion.press('Home');
  await expect(bar.locator('.fill')).toHaveCSS('opacity', '0');
  await completion.press('ArrowRight');
  await bar.screenshot({ path: info.outputPath('progress-low.png') });
  await completion.press('End');
  await bar.screenshot({ path: info.outputPath('progress-full.png') });
  await panel.getByRole('button', { name: 'Reset preview' }).click();
  await toggle.click();
  await expect(wave).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(wave).toHaveCSS('animation-duration', '2.9s');
  await bar.screenshot({ path: info.outputPath('progress-moving.png') });
  const speed = panel.getByRole('slider', { name: 'Flow speed' });
  await speed.press('End');
  await expect(panel.locator('code')).toContainText('animated flowSpeed={3}');
  compile(await panel.locator('code').innerText(), { generate: false });
  await expect(bar).toHaveAttribute('aria-valuenow', '40');
  await speed.press('Home');
  await expect(wave).toHaveCSS('animation-name', 'none');
  await speed.press('End');
  await toggle.click();
  await expect(wave).toHaveCSS('animation-name', 'none');
});
