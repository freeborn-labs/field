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
  await panel.getByRole('switch', { name: 'Field controls' }).click();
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

test('Field toolbar controls the YouTube API below the iframe', async ({ page }) => {
  await page.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'Video' }),
  );
  await page.route('https://www.youtube.com/iframe_api', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
    window.YT={Player: class {
      constructor(frame,{events}){this.frame=frame;frame.dataset.commands='';this.events=events;queueMicrotask(events.onReady)}
      state=2; time=0; volume=100; muted=false; speed=1;
      getPlayerState(){return this.state}
      playVideo(){
        this.frame.dataset.commands += 'play ';
        this.state=1;
        if(this.time) return this.events.onStateChange();
        this.time=23;
        this.events.onStateChange();
        this.events.onError();
        this.state=-1;
        this.time=0;
        this.events.onStateChange();
        setTimeout(()=>{
          this.state=1;
          this.time=24;
          this.events.onStateChange();
        }, 1200);
      }
      loadVideoById(id,time){this.time=time+1;this.playVideo();this.events.onError()}
      pauseVideo(){this.frame.dataset.commands+='pause ';this.state=2;this.events.onStateChange()}
      getDuration(){return 120}
      getCurrentTime(){return this.time}
      seekTo(t){this.frame.dataset.commands+='seek ';this.time=t}
      getVideoLoadedFraction(){return this.state === -1 ? .8 : .75}
      getVolume(){return this.volume}
      setVolume(v){this.volume=v}
      isMuted(){return this.muted}
      mute(){this.muted=true}
      unMute(){this.muted=false}
      getPlaybackRate(){return this.speed}
      setPlaybackRate(v){this.speed=v}
      getAvailablePlaybackRates(){return [1,1.5,2]}
      destroy(){this.frame.remove()}
    }}`,
    }),
  );
  await page.goto('/?preview=video#components');
  const panel = page.locator('#components');
  await panel.getByLabel('YouTube link').fill('https://youtu.be/M7lc1UVf-VE');
  await panel.getByRole('button', { name: 'Load video' }).click();
  const stage = panel.locator('.stage');
  await expect(stage.locator('iframe')).toHaveAttribute(
    'src',
    /enablejsapi=1.*origin=.*controls=0/,
  );
  const button = (name: string) => stage.getByRole('button', { name, exact: true });
  await expect(stage.locator('.line .buffer')).toHaveCSS('width', /px$/);
  await expect(stage.locator('.line .buffer')).toHaveAttribute('style', /75%/);
  await expect(stage.locator('.bar')).toHaveCSS('border-radius', '0px');
  await button('Play').click();
  await expect(button('Pause')).toBeVisible();
  await expect(stage.getByLabel('Seek')).toHaveValue('23');
  await expect(stage.locator('.line .buffer')).toHaveAttribute('style', /80%/);
  await expect(stage.getByRole('status')).toHaveCount(0);
  await expect(stage.getByLabel('Seek')).toHaveValue('24');
  await expect(stage.locator('iframe')).toHaveAttribute('data-commands', 'play ');
  // The fake clock on the provider stays still while its state says playing.
  const retry = button('Resume at 0:24');
  await expect(retry).toBeVisible({ timeout: 11000 });
  await retry.click();
  await expect(stage.locator('iframe')).toHaveAttribute('src', /controls=0/);
  await expect(stage.getByRole('status')).toContainText('YouTube playback interrupted');

  await expect(stage.getByLabel('Seek')).toHaveValue('25');
  await button('Pause').click();
  await button('Mute').click();
  await panel.getByRole('switch', { name: 'Use FieldProgress' }).click();
  await expect(stage.locator('path.buffer')).toHaveCount(1);
  await panel.getByRole('switch', { name: 'Show preload' }).click();
  await expect(stage.locator('path.buffer')).toHaveCount(0);
  await stage.getByLabel('Seek').press('End');
  await button('Player settings').click({ position: { x: 18, y: 4 } });
  await expect(button('Player settings')).toHaveAttribute('aria-expanded', 'true');
  await stage.getByLabel('Speed', { exact: true }).selectOption('1.5');
  await button('Stats for nerds').click();
  await expect(stage).toContainText('Buffered · 75%');
  await expect(stage).toContainText('Speed · 1.5×');
  await expect(stage).toContainText('2:00 / 2:00');
  await expect(stage).toContainText('Buffered ahead · ≈ 0.0 s');
  await stage.getByLabel('Seek').press('Home');
  await expect(stage).toContainText('Buffered ahead · ≈ 90.0 s');
  await expect(button('Unmute')).toBeVisible();
  const screen = (await stage.locator('iframe').boundingBox())!;
  for (const part of ['.bar', '.sheet']) {
    expect((await stage.locator(part).boundingBox())!.y).toBeGreaterThanOrEqual(
      screen.y + screen.height - 1,
    );
  }
  compile(await panel.locator('code').innerText(), { generate: false });
  await panel.getByRole('switch', { name: 'Field controls' }).click();
  await expect(stage.locator('iframe')).not.toHaveAttribute('src', /enablejsapi/);
  await expect(stage.locator('.bar')).toHaveCount(0);
});

test('a blocked YouTube API keeps Field selected until explicit fallback', async ({ page }) => {
  await page.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ body: 'Video' }),
  );
  await page.route('https://www.youtube.com/iframe_api', (route) => route.abort());
  await page.goto('/?preview=video#components');
  const panel = page.locator('#components');
  await panel.getByLabel('YouTube link').fill('https://youtu.be/M7lc1UVf-VE');
  await panel.getByRole('button', { name: 'Load video' }).click();
  await expect(panel.getByRole('status')).toContainText('Field controls unavailable');
  await expect(panel.locator('iframe')).toHaveAttribute('src', /controls=0/);
  await panel.getByRole('button', { name: 'Use YouTube controls' }).click();
  await expect(panel.getByRole('switch', { name: 'Field controls' })).not.toBeChecked();
  await expect(panel.locator('iframe')).not.toHaveAttribute('src', /controls=0/);
});
