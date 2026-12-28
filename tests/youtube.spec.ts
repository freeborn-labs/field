import { expect, test } from '@playwright/test';
import { compile } from 'svelte/compiler';
import { youtubeSource, youtubeEmbed } from '../src/lib/youtube';

test('video links resolve only to individual YouTube embeds', () => {
  expect(youtubeSource('https://www.youtube.com/watch?v=w4ThD_cxOKQ&list=RDw4ThD_cxOKQ')).toEqual({
    id: 'w4ThD_cxOKQ',
    start: 0,
  });
  const id = 'M7lc1UVf-VE';
  for (const link of [
    `https://www.youtube.com/watch?v=${id}&t=1m12s`,
    `youtu.be/${id}?t=72`,
    `https://m.youtube.com/shorts/${id}#t=72s`,
    `https://youtube.com/live/${id}?start=72`,
    `https://www.youtube-nocookie.com/embed/${id}?start=72`,
  ])
    expect(youtubeSource(link)).toEqual({ id, start: 72 });
  for (const link of [
    '/cloud-drift.webm',
    'https://example.org/watch?v=' + id,
    'https://youtube.com.example.org/embed/' + id,
    'https://youtube.com/playlist?list=abc',
    'https://youtu.be/bad',
    'https://youtu.be/' + id + '/extra',
  ])
    expect(youtubeSource(link)).toBeNull();
  expect(youtubeEmbed({ id, start: 0 }, { controls: false, fullscreen: false })).toBe(
    'https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1&controls=0&fs=0',
  );
});

test('Video switches from Cloud Drift to YouTube and back', async ({ page }) => {
  // Keep CI independent of YouTube network availability and third-party ads.
  await page.route('https://www.{youtube-nocookie,youtube}.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>Embed</p>' }),
  );
  await page.goto('/?preview=video#components');
  const panel = page.locator('#components');
  const input = panel.getByRole('textbox', { name: 'YouTube link' });
  const submit = panel.getByRole('button', { name: 'Load video' });
  await input.fill('https://unrelated.example/watch?v=M7lc1UVf-VE');
  await submit.click();
  await expect(panel.getByRole('alert')).toBeVisible();
  await expect(panel.locator('iframe')).toHaveCount(0);
  await input.fill('https://youtu.be/M7lc1UVf-VE?t=42&si=ignored');
  await submit.click();
  const retry = panel.getByRole('link', { name: 'Retry on localhost' });
  const target = new URL((await retry.getAttribute('href'))!);
  expect(target.hostname).toBe('localhost');
  expect(target.searchParams.get('youtube')).toBe('https://youtu.be/M7lc1UVf-VE?t=42');
  const frame = panel.locator('iframe');
  await expect(frame).toHaveAttribute(
    'src',
    'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?playsinline=1&start=42',
  );
  await expect(panel.locator('video')).toHaveCount(0);
  await panel.getByRole('switch', { name: 'Superellipse', exact: true }).click();
  await expect(panel.locator('code')).toContainText('superellipse={4}');
  await expect(panel.locator('code')).not.toContainText(' radius={');
  await expect(panel.locator('code')).toContainText('https://youtu.be/M7lc1UVf-VE?t=42');
  compile(await panel.locator('code').innerText(), { generate: false });
  await panel.getByRole('switch', { name: 'Loop', exact: true }).click();
  await expect(frame).toHaveAttribute('src', /loop=1&playlist=M7lc1UVf-VE/);
  await panel.getByRole('button', { name: 'Try standard YouTube player' }).click();
  await expect(frame).toHaveAttribute(
    'src',
    'https://www.youtube.com/embed/M7lc1UVf-VE?playsinline=1&start=42&loop=1&playlist=M7lc1UVf-VE',
  );
  await expect(panel.locator('code')).toContainText('youtubePrivacyEnhanced={false}');
  await panel.getByRole('button', { name: 'Use privacy-enhanced player' }).click();
  await expect(frame).toHaveAttribute('src', /youtube-nocookie/);
  await panel.getByRole('button', { name: 'Back to Cloud Drift' }).click();
  await expect(panel.locator('video')).toHaveAttribute('src', '/cloud-drift.webm');
  await expect(panel.locator('iframe')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
});
