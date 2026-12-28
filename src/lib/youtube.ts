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
    origin?: string;
    privacyEnhanced?: boolean;
    loop?: boolean;
    controls: boolean;
    fullscreen: boolean;
    autoplay?: boolean;
  },
) {
  const params = new URLSearchParams({ playsinline: '1' });
  if (options.origin) {
    params.set('enablejsapi', '1');
    params.set('origin', options.origin);
  }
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

export interface YouTubePlayer {
  playVideo(): void;
  loadVideoById(videoId: string, startSeconds: number): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  getVideoLoadedFraction(): number;
  getPlayerState(): number;
  getAvailablePlaybackRates(): number[];
  getPlaybackRate(): number;
  setPlaybackRate(rate: number): void;
  getVolume(): number;
  setVolume(percent: number): void;
  isMuted(): boolean;
  mute(): void;
  unMute(): void;
  destroy(): void;
}

type YouTubeAPI = {
  Player: new (
    frame: HTMLIFrameElement,
    options: {
      events: {
        onReady: () => void;
        onStateChange: () => void;
        onError: () => void;
        onAutoplayBlocked: () => void;
      };
    },
  ) => YouTubePlayer;
};

let loading: Promise<YouTubeAPI> | undefined;
function loadAPI() {
  const host = window as Window & { YT?: YouTubeAPI };
  if (host.YT?.Player) return Promise.resolve(host.YT);
  // Share the SDK across players without replacing a host app's ready callback.
  return (loading ??= new Promise<YouTubeAPI>((resolve, reject) => {
    const url = 'https://www.youtube.com/iframe_api';
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${url}"]`);
    const script = existing ?? document.createElement('script');
    const timer = setInterval(() => {
      if (host.YT?.Player) {
        cleanup();
        resolve(host.YT);
      }
    }, 50);
    const timeout = setTimeout(fail, 10000);
    function cleanup() {
      clearInterval(timer);
      clearTimeout(timeout);
      script.removeEventListener('error', fail);
    }
    function fail() {
      cleanup();
      if (!existing) script.remove();
      loading = undefined;
      reject(new Error('YouTube API unavailable'));
    }
    script.addEventListener('error', fail);
    if (!existing) {
      script.src = url;
      document.head.append(script);
    }
  }));
}

export function connectYouTube(
  frame: HTMLIFrameElement,
  ready: (player: YouTubePlayer) => void,
  sync: (player: YouTubePlayer) => void,
  fallback: () => void,
) {
  let player: YouTubePlayer | undefined;
  let disposed = false;
  let poll: number | undefined;
  const timeout = window.setTimeout(fail, 15000);
  function fail() {
    if (!disposed) fallback();
  }
  function update() {
    if (!disposed && player && poll !== undefined) sync(player);
  }
  loadAPI()
    .then((api) => {
      if (disposed) return;
      player = new api.Player(frame, {
        events: {
          onReady() {
            if (disposed || !player || poll !== undefined) return;
            clearTimeout(timeout);
            ready(player);
            poll = window.setInterval(update, 250);
            update();
          },
          onStateChange: update,
          onAutoplayBlocked: update,
          onError: fail,
        },
      });
    })
    .catch(fail);
  return () => {
    disposed = true;
    clearTimeout(timeout);
    clearInterval(poll);
    player?.destroy();
  };
}
