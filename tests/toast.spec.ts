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

test('separate notifications fold, preview, pin and dismiss independently', async ({
  page,
}, info) => {
  await page.goto('/#components');
  await page.waitForLoadState('networkidle');
  const panel = page.locator('#components');
  await panel.getByRole('button', { name: 'Toast', exact: true }).click();
  const layout = panel.getByLabel('Layout', { exact: true });
  await layout.selectOption('Separate');
  await panel.getByLabel('Position', { exact: true }).selectOption('Bottom right');
  await panel.getByRole('button', { name: 'Show three' }).click();
  const visible = panel.locator('.toast:visible');
  await expect(visible).toHaveCount(3);
  await layout.selectOption('Folder');
  await page.mouse.move(0, 0);
  await expect(visible).toHaveCount(1);
  await expect(visible).toContainText('FLD-103');
  compile(await panel.locator('code').innerText(), { generate: false });
  const summary = panel.getByRole('button', { name: '3 notifications' });
  await page.screenshot({ path: info.outputPath('folder.png') });
  await summary.hover();
  await expect(visible).toHaveCount(3);
  await page.mouse.move(0, 0);
  await expect(visible).toHaveCount(1);
  await summary.press('Enter');
  await expect(visible).toHaveCount(3);
  await page.screenshot({ path: info.outputPath('expanded.png') });
  await visible.nth(1).getByRole('button', { name: 'Undo' }).click();
  await expect(panel.getByText('2 saved')).toBeVisible();
  await expect(visible).toHaveCount(2);
  await visible.first().getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(visible).toHaveCount(1);
  await expect(visible).toContainText('FLD-101');
  await panel.getByLabel('Duration', { exact: true }).selectOption('2 seconds');
  await page.mouse.move(0, 0);
  await expect(visible).toHaveCount(0);
});

test('folder cards ease open and closed at the configured speed', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#components');
  await page.waitForLoadState('networkidle');
  const panel = page.locator('#components');
  await panel.getByRole('button', { name: 'Toast', exact: true }).click();
  await panel.getByLabel('Layout', { exact: true }).selectOption('Folder');
  await panel.getByLabel('Position', { exact: true }).selectOption('Bottom right');
  await panel.getByLabel('Slide in', { exact: true }).selectOption('Slow');
  await panel.getByRole('button', { name: 'Show three' }).click();
  await page.mouse.move(0, 0);
  const summary = panel.getByRole('button', { name: '3 notifications' });
  const card = panel.getByRole('group', { name: 'Notifications' }).locator('.card').nth(1);
  await expect(card).toHaveCSS('visibility', 'hidden');
  const cards = panel.locator('.cards');
  await cards.evaluate((node) => {
    function pause(event: Event) {
      if (!(event instanceof TransitionEvent) || event.propertyName !== 'grid-template-rows')
        return;
      node.removeEventListener('transitionrun', pause);
      for (const transition of node.getAnimations({ subtree: true })) {
        transition.pause();
        transition.currentTime = 100;
      }
      node.setAttribute('data-motion-tested', 'yes');
    }
    node.addEventListener('transitionrun', pause);
  });
  await summary.hover();
  await expect(cards).toHaveAttribute('data-motion-tested', 'yes');
  await expect(card.locator('.content')).toHaveCSS('overflow', 'visible');
  await expect(card).toHaveCSS('opacity', '1');
  await page.screenshot({ path: info.outputPath('mid-fold.png') });
  await cards.evaluate((node) =>
    node.getAnimations({ subtree: true }).forEach((animation) => animation.play()),
  );
  await expect(card).toHaveCSS('transform', 'none');
  await page.mouse.move(0, 0);
  await expect(card).toHaveCSS('visibility', 'hidden');
  await expect(card).toHaveCSS('height', '0px');
  await panel.getByLabel('Slide in', { exact: true }).selectOption('Off');
  await expect(card).toHaveCSS('transition-duration', /^(0s, )*0s$/);
});
