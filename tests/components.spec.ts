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
  await expect(panel.getByRole('slider', { name: 'Completion' })).toHaveValue('40');
  await panel.locator('.stage').screenshot({ path: info.outputPath('completion.png') });
  await panel.getByRole('slider').press('End');
  await expect(code).toContainText('$state(100)');
  await choose('Tabs');
  const speed = panel.getByRole('slider', { name: 'Flow speed' });
  await expect(speed).toHaveValue('1.25');
  await expect(panel.locator('.options .dot')).toHaveCSS('width', '14px');
  await speed.press('Home');
  await expect(speed).toHaveAttribute('aria-valuetext', 'Off');
  await expect(code).toContainText('flowSpeed={0}');
  await speed.press('End');
  await expect(code).toContainText('flowSpeed={3}');
  await button('Reset preview').click();
  await expect(speed).toHaveValue('1.25');
  await panel.locator('.panel').screenshot({ path: info.outputPath('tabs-speed.png') });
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
  const wave = bar.locator('.fill');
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
  const initial = await wave.getAttribute('d');
  await expect.poll(() => wave.getAttribute('d')).not.toBe(initial);
  const rest = bar.locator('.remaining');
  const style = panel.getByRole('combobox', { name: 'Remaining track' });
  await expect(rest).toHaveAttribute('d', 'M120.8 10H296');
  await expect(wave).toHaveAttribute('d', / 120\.8 10$/);
  await expect(rest).toHaveCSS('animation-name', 'none');
  await bar.screenshot({ path: info.outputPath('progress-moving.png') });
  await style.selectOption({ label: 'Long wave' });
  await expect(bar.locator('linearGradient')).toHaveCount(0);
  const marker = panel.getByRole('switch', { name: 'Playback dot' });
  await marker.click();
  const seek = panel.getByRole('slider', { name: 'Uploading' });
  await expect(panel.locator('.stage .rail .dot')).toBeVisible();
  await expect(panel.locator('code')).toContainText('bind:value dot');
  await seek.press('ArrowRight');
  await expect(completion).toHaveValue('41');
  const bounds = (await seek.boundingBox())!;
  await page.mouse.move(bounds.x + 12 + (bounds.width - 24) * 0.41, bounds.y + 20);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 12 + (bounds.width - 24) * 0.75, bounds.y + 20, { steps: 8 });
  await page.mouse.up();
  await expect(completion).toHaveValue('75');
  await toggle.click();
  const offset = await panel.locator('.stage .rail').evaluate((rail) => {
    const path = rail.querySelector<SVGPathElement>('.fill')!;
    const end = path.getPointAtLength(path.getTotalLength()).matrixTransform(path.getScreenCTM()!);
    const dot = rail.querySelector('.dot')!.getBoundingClientRect();
    return Math.hypot(end.x - dot.x - dot.width / 2, end.y - dot.y - dot.height / 2);
  });
  expect(offset).toBeLessThan(1);
  await expect(seek).toBeEnabled();
  await expect(panel.getByRole('switch', { name: 'Disabled', exact: true })).toHaveCount(0);
  await seek.press('Home');
  await expect(completion).toHaveValue('0');
  await panel.getByRole('button', { name: 'Reset preview' }).click();
  await toggle.click();
  await style.selectOption({ label: 'Long wave' });
  await expect(bar.locator('.dot')).toHaveCount(0);
  const band = await rest.getAttribute('d');
  await expect.poll(() => rest.getAttribute('d')).not.toBe(band);
  const [end, start] = await bar.evaluate((element) => {
    const fill = element.querySelector<SVGPathElement>('.fill')!;
    const track = element.querySelector<SVGPathElement>('.remaining')!;
    const a = fill.getPointAtLength(fill.getTotalLength());
    const b = track.getPointAtLength(0);
    return [
      [a.x, a.y],
      [b.x, b.y],
    ];
  });
  expect(end[0]).toBeCloseTo(start[0], 3);
  expect(end[1]).toBeCloseTo(start[1], 3);
  await expect(panel.getByRole('slider', { name: 'Track gap' })).toHaveCount(0);
  await expect(panel.locator('code')).toContainText('trackStyle="long"');
  await style.selectOption({ label: 'Match fill' });
  await expect(rest).toHaveCount(0);
  await expect(bar.locator('path').first()).toHaveCSS('animation-duration', '2.9s');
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

test('tapered progress moves at the join and stays flat at the end', async ({ page }, info) => {
  await page.goto('/#components');
  await page.waitForLoadState('networkidle');
  const panel = page.locator('#components');
  await panel.getByRole('button', { name: 'Progress', exact: true }).click();
  await panel.getByLabel('Remaining track').selectOption('Tapered wave');
  await panel.getByRole('switch', { name: 'Playback dot' }).click();
  await panel.getByRole('switch', { name: 'Animate' }).click();
  const stage = panel.locator('.stage');
  const path = stage.locator('.remaining');
  await expect(panel.locator('code')).toContainText('trackStyle="tapered"');
  compile(await panel.locator('code').innerText(), { generate: false });
  await stage.screenshot({ path: info.outputPath('tapered.png') });
  const before = await path.getAttribute('d');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(() => path.getAttribute('d')).not.toBe(before);
  const points = await path.evaluate((node) => {
    const line = node as SVGPathElement;
    return [0, 15, 30].map((distance) => line.getPointAtLength(line.getTotalLength() - distance).y);
  });
  for (const y of points) expect(y).toBeCloseTo(10, 2);
  const seek = stage.getByRole('slider');
  await seek.press('End');
  await expect(path).toHaveAttribute('opacity', '0');
  await seek.press('ArrowLeft');
  await expect(path).toHaveAttribute('opacity', '1');
  await expect(path).not.toHaveAttribute('d', /NaN|Infinity/);
});
