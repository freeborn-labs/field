// Accept video links only. Never copy arbitrary hosts or embed parameters into an iframe.
const hosts = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
  'www.youtu.be',
]);

export function youtubeSource(input: string) {
  const raw = input.trim();
  if (!/^(?:https?:\/\/)?(?:[\w-]+\.)*(?:youtube(?:-nocookie)?\.com|youtu\.be)\//i.test(raw))
    return null;
  let url: URL;
  try {
    url = new URL(/^https?:/i.test(raw) ? raw : 'https://' + raw);
  } catch {
    return null;
  }
  if (!hosts.has(url.hostname) || url.username || url.password || url.port) return null;
  const path = url.pathname.replace(/\/$/, '');
  const id = url.hostname.endsWith('youtu.be')
    ? path.slice(1)
    : path === '/watch'
      ? url.searchParams.get('v')
      : /^\/(?:embed|shorts|live)\/([^/]+)$/.exec(path)?.[1];
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  const time =
    url.searchParams.get('start') ??
    url.searchParams.get('t') ??
    new URLSearchParams(url.hash.slice(1)).get('t') ??
    '';
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(time);
  const seconds = match
    ? Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0)
    : 0;
  return { id, start: Number.isSafeInteger(seconds) ? seconds : 0 };
}

export function youtubeEmbed(
  source: NonNullable<ReturnType<typeof youtubeSource>>,
  options: {
    privacyEnhanced?: boolean;
    loop?: boolean;
    controls: boolean;
    fullscreen: boolean;
    autoplay?: boolean;
  },
) {
  const params = new URLSearchParams({ playsinline: '1' });
  if (source.start) params.set('start', String(source.start));
  if (options.loop) {
    params.set('loop', '1');
    params.set('playlist', source.id);
  }
  if (!options.controls) params.set('controls', '0');
  if (!options.fullscreen) params.set('fs', '0');
  if (options.autoplay) params.set('autoplay', '1');
  const host = options.privacyEnhanced === false ? 'www.youtube.com' : 'www.youtube-nocookie.com';
  return 'https://' + host + '/embed/' + source.id + '?' + params;
}
