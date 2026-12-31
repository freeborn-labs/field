import { expect, test } from '@playwright/test';

test('the hero and Foundations follow scroll progress only when motion is enabled', async ({
  page,
}, info) => {
  await page.goto('/');
  const landscape = page.locator('.landscape[data-hero-light="Day"]');
  const intro = page.locator('.intro');
  const heading = page.locator('#foundations h2');
  await page.evaluate(() => window.scrollTo({ top: innerHeight * 0.3, behavior: 'instant' }));
  await expect(landscape).toHaveCSS('transform', 'none');
  await expect(intro).toHaveCSS('opacity', '1');
  await expect(heading).toHaveCSS('animation-name', 'none');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(landscape).not.toHaveCSS('transform', 'none');
  await expect
    .poll(() => intro.evaluate((el) => Number(getComputedStyle(el).opacity)))
    .toBeLessThan(0.9);
  await expect(heading).toHaveCSS('animation-name', 'arrive');
  await page.evaluate(() => window.scrollTo({ top: innerHeight * 0.5, behavior: 'instant' }));
  await expect(page.locator('.sample').first()).not.toHaveCSS('animation-name', 'none');
  await page.screenshot({ path: info.outputPath('transition.png') });

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(intro).toHaveCSS('opacity', '1');
});
