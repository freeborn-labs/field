import { expect, test } from '@playwright/test';
import { compile } from 'svelte/compiler';

test('toast positions, motion, replay and dismissal', async ({ page }, info) => {
  await page.goto('/#components');
  await page.waitForLoadState('networkidle');
  const panel = page.locator('#components');
  await panel.getByRole('button', { name: 'Toast', exact: true }).click();
  const show = panel.getByRole('button', { name: 'Show notification' });
  const toast = panel.locator('.toast');
  const position = panel.getByLabel('Position', { exact: true });
  const slide = panel.getByLabel('Slide in', { exact: true });
  const duration = panel.getByLabel('Duration', { exact: true });
  await show.click();
  await expect(toast).toHaveCSS('animation-name', 'none');
  const { width, height } = page.viewportSize()!;
  for (const edge of ['Top', 'Center', 'Bottom']) {
    for (const side of ['left', 'center', 'right']) {
      const label = edge === 'Center' && side === 'center' ? 'Center' : edge + ' ' + side;
      await position.selectOption(label);
      await expect(panel.locator(':popover-open')).toBeVisible();
      const box = (await toast.boundingBox())!;
      const x =
        side === 'left' ? 16 : side === 'right' ? width - box.width - 16 : (width - box.width) / 2;
      expect(box.x).toBeCloseTo(x, 0);
      const y =
        edge === 'Top'
          ? 16
          : edge === 'Bottom'
            ? height - box.height - 16
            : (height - box.height) / 2;
      expect(box.y).toBeCloseTo(y, 0);
      if (side === 'center') await page.screenshot({ path: info.outputPath(edge + '-center.png') });
    }
  }
  await page.screenshot({ path: info.outputPath('popup.png') });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await slide.selectOption('Slow');
  await show.click();
  await expect(toast).toHaveCSS('animation-duration', '0.6s');
  await slide.selectOption('Off');
  await expect(toast).toHaveCSS('animation-name', 'none');
  await duration.selectOption('2 seconds');
  await expect(panel.locator('code')).toContainText('duration={2000}');
  compile(await panel.locator('code').innerText(), { generate: false });
  await page.mouse.move(0, 0);
  await expect(toast).toBeHidden();
  await duration.selectOption('Off');
  await show.click();
  await expect(panel.locator('code')).toContainText('duration={0}');
  await panel.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(toast).toBeHidden();
});
