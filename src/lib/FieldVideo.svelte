<script lang="ts">
  import type { HTMLVideoAttributes } from 'svelte/elements';
  import { youtubeSource, youtubeEmbed, connectYouTube, type YouTubePlayer } from './youtube.js';
  import { fly, slide } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import type { ProgressFlow } from './progressFlow.js';
  import FieldProgress from './FieldProgress.svelte';
  import { tick } from 'svelte';
  import {
    Play,
    Pause,
    Volume2,
    VolumeX,
    Maximize,
    Minimize,
    Settings,
    X,
    ChartNoAxesColumn,
    PictureInPicture2,
    Palette,
    ChevronLeft,
  } from '@lucide/svelte';
  import { curve } from './curve.js';
  import FieldRange from './FieldRange.svelte';
  import FieldVideoTheme, { hoverPaint, type VideoTheme } from './FieldVideoTheme.svelte';
  import FieldVideoStats from './FieldVideoStats.svelte';

  let {
    label,
    src,
    children,
    aspect = '16 / 9',
    fit = 'contain',
    superellipse,
    controls = true,
    nativeControls = false,
    youtubeControls = $bindable<'field' | 'native'>('native'),
    youtubePrivacyEnhanced = true,
    showStats = true,
    showFullscreen = true,
    showVolume = true,
    showTimeline = true,
    showBuffer = true,
    showTime = true,
    showSpeed = true,
    showPip = true,
    speeds = [0.5, 0.75, 1, 1.25, 1.5, 2],
    hideDelay = 2400,
    seekStep = 5,
    progress = false,
    buttons = {},
    theme = $bindable<VideoTheme>('Sync'),
    hoverColor = $bindable<string>(),
    backgroundPlayback = true,
    motionDuration = 260,
    muted = $bindable(false),
    paused = $bindable(true),
    currentTime = $bindable(0),
    volume = $bindable(1),
    playbackRate = $bindable(1),
    ...attributes
  }: HTMLVideoAttributes & {
    label: string;
    src: string;
    aspect?: string;
    fit?: 'contain' | 'cover';
    superellipse?: boolean | number;
    paused?: boolean;
    currentTime?: number;
    playbackRate?: number;
    volume?: number;
    nativeControls?: boolean;
    youtubeControls?: 'native' | 'field';
    youtubePrivacyEnhanced?: boolean;
    showStats?: boolean;
    showVolume?: boolean;
    showTimeline?: boolean;
    showBuffer?: boolean;
    showTime?: boolean;
    showSpeed?: boolean;
    showFullscreen?: boolean;
    showPip?: boolean;
    speeds?: readonly number[];
    hideDelay?: number;
    seekStep?: number;
    progress?:
      | boolean
      | {
          animated?: boolean;
          flowSpeed?: number;
          flow?: ProgressFlow;
          trackStyle?: 'flat' | 'match' | 'long' | 'tapered';
          marker?: 'dot' | 'line';
          dotSize?: number;
          lineWidth?: number;
          lineHeight?: number;
        };
    theme?: VideoTheme;
    hoverColor?: string;
    buttons?: {
      size?: number;
      superellipse?: boolean | number;
      hover?: boolean;
      /** @deprecated Use the player's hoverColor prop instead. */
      hoverColor?: string;
      hoverScale?: number;
      duration?: number;
      center?: boolean;
    };
    backgroundPlayback?: boolean;
    motionDuration?: number;
  } = $props();

  let video = $state<HTMLVideoElement>(),
    frame: HTMLDivElement;
  let duration = $state(NaN),
    full = $state(false),
    idle = $state(false),
    activity = $state(0);
  let panel = $state<'settings' | 'stats' | 'theme' | null>(null);
  const panelTitle = $derived(
    panel === 'theme' ? 'Theming' : panel === 'stats' ? 'Stats for nerds' : 'Playback settings',
  );
  const hoverChoice = $derived(hoverColor ?? buttons.hoverColor ?? 'Theme');
  let trigger = $state<HTMLButtonElement>(),
    closeButton = $state<HTMLButtonElement>();
  let error = $state('');
  let tracks = $state.raw<TextTrack[]>([]);
  let caption = $state(-1);
  const youtube = $derived(youtubeSource(src));
  let remote = $state.raw<YouTubePlayer>();
  let failed = $state(false);
  let attempt = $state(0);
  let buffered = $state<number>();
  let ranges = $state.raw<[number, number][]>([]);
  $effect(() => {
    const media = video;
    if (!media || youtube || !showBuffer || !showTimeline) {
      ranges = [];
      return;
    }
    const update = () => {
      const loaded = media.buffered;
      const duration = media.duration;
      ranges =
        Number.isFinite(duration) && duration > 0
          ? Array.from({ length: loaded.length }, (_, i): [number, number] => [
              (100 * loaded.start(i)) / duration,
              (100 * loaded.end(i)) / duration,
            ])
          : [];
    };
    const events = ['progress', 'loadedmetadata', 'durationchange', 'seeked', 'canplay', 'emptied'];
    events.forEach((event) => media.addEventListener(event, update));
    update();
    return () => events.forEach((event) => media.removeEventListener(event, update));
  });
  // YouTube exposes one fraction. Local media may have gaps after a seek.
  const preloadRanges = $derived.by((): [number, number][] => {
    if (!showBuffer || !length) return [];
    if (youtube) return buffered ? [[0, buffered * 100]] : [];
    return ranges;
  });
  let rates = $state<number[]>([]);
  const fieldEmbed = $derived(
    !!youtube && youtubeControls === 'field' && controls && !nativeControls,
  );
  const custom = $derived(youtube ? fieldEmbed && !!remote : controls && !nativeControls);
  const embed = $derived(
    youtube &&
      youtubeEmbed(youtube, {
        privacyEnhanced: youtubePrivacyEnhanced,
        loop: !!attributes.loop,
        controls: !!controls && !fieldEmbed,
        fullscreen: showFullscreen,
        autoplay: !!attributes.autoplay,
        origin: fieldEmbed && typeof window !== 'undefined' ? window.location.origin : undefined,
      }),
  );
  // Remember the last provider values so polling never echoes a seek or play command.
  let observed = { paused: true, time: 0, volume: 1, muted: false, rate: 1 };
  let stalled = $state(false);
  let lastAdvance = 0;
  let seekDeadline = 0;
  let interruptedAt: number | undefined;
  function resetRecovery() {
    interruptedAt = undefined;
    stalled = false;
    lastAdvance = performance.now();
    error = '';
  }
  function resumeYouTube() {
    if (!remote || !youtube) return;
    resetRecovery();
    remote.loadVideoById(youtube.id, currentTime);
  }
  function readPlayer(player: YouTubePlayer) {
    const state = player.getPlayerState();
    const now = performance.now();
    const time = player.getCurrentTime();
    // Loading can continue even while the playback position is unavailable.
    const fraction = player.getVideoLoadedFraction();
    buffered = Number.isFinite(fraction) && fraction >= 0 && fraction <= 1 ? fraction : undefined;
    // A recovering iframe can briefly report an empty timeline. Keep the
    // last good position for manual recovery and let YouTube retry in place.
    if (interruptedAt !== undefined) {
      if (state === 1 && time > 0 && time !== observed.time) resetRecovery();
      else {
        if (now - interruptedAt >= 3000) error = 'YouTube playback interrupted';
        return;
      }
    }
    duration = player.getDuration();
    // YouTube reports its previous timestamp for a few polls after a seek.
    // Ignore stale samples until it lands, without locking out a later drag.
    if (now >= seekDeadline || Math.abs(time - observed.time) < 1) {
      seekDeadline = 0;
      if (time !== observed.time || (state !== 1 && state !== 3)) lastAdvance = now;
      observed.time = currentTime = time;
      // Buffering alone says nothing about whether the user paused.
      if (state !== 3) observed.paused = paused = state !== 1;
    }
    stalled = !paused && now - lastAdvance > 8000;
    observed.volume = volume = player.getVolume() / 100;
    observed.muted = muted = player.isMuted();
    observed.rate = playbackRate = player.getPlaybackRate();
  }
  function attach(frame: HTMLIFrameElement) {
    if (!fieldEmbed) return;
    return connectYouTube(
      frame,
      (player) => {
        failed = false;
        remote = player;
        rates = player.getAvailablePlaybackRates();
        if (muted) player.mute();
        if (volume !== 1) player.setVolume(volume * 100);
        if (playbackRate !== 1) player.setPlaybackRate(playbackRate);
      },
      readPlayer,
      () => {
        if (remote) {
          interruptedAt ??= performance.now();
          return;
        }
        failed = true;
      },
    );
  }
  $effect(() => {
    void embed;
    void attempt;
    failed = false;
    buffered = undefined;
    resetRecovery();
    seekDeadline = 0;
    remote = undefined;
    panel = null;
    if (youtube) {
      paused = true;
      tracks = [];
      duration = 0;
      currentTime = youtube.start;
    }
  });
  $effect(() => {
    if (!remote) return;
    if (paused !== observed.paused) {
      resetRecovery();
      observed.paused = paused;
      if (paused) remote.pauseVideo();
      else remote.playVideo();
    }
    if (currentTime !== observed.time) {
      resetRecovery();
      seekDeadline = lastAdvance + 1800;
      observed.time = currentTime;
      remote.seekTo(currentTime, true);
    }
    if (volume !== observed.volume) {
      observed.volume = volume;
      remote.setVolume(Math.round(volume * 100));
    }
    if (muted !== observed.muted) {
      observed.muted = !!muted;
      if (muted) remote.mute();
      else remote.unMute();
    }
    if (playbackRate !== observed.rate) {
      observed.rate = playbackRate;
      remote.setPlaybackRate(playbackRate);
    }
  });
  const length = $derived(Number.isFinite(duration) ? duration : 0);
  // YouTube reports a fraction, not contiguous ranges like HTMLMediaElement.
  const estimatedAhead = $derived(
    buffered !== undefined && length > 0 ? Math.max(0, buffered * length - currentTime) : undefined,
  );
  const pip = $derived(
    !youtube &&
      showPip &&
      video &&
      document.pictureInPictureEnabled &&
      !attributes.disablepictureinpicture,
  );
  const buttonSize = $derived(Math.min(54, Math.max(36, buttons.size ?? 44)));
  const buttonShape = $derived(curve(buttons.superellipse, buttonSize / 2));
  const motion = $derived(prefersReducedMotion.current ? 0 : Math.max(0, motionDuration));
  const wave = $derived(typeof progress === 'object' ? progress : {});
  const percent = $derived(length ? (currentTime * 100) / length : 0);
  function seekPercent(next: number) {
    if (length) currentTime = (next * length) / 100;
  }
  // Keep the active media element in charge when the page loses focus.
  // Only the opt-out pauses on hide. Never restart an intentional pause.
  function visibility() {
    if (document.hidden && !backgroundPlayback && video && !video.paused) video.pause();
  }
  $effect(() => {
    const media = video;
    if (
      !media ||
      paused ||
      !backgroundPlayback ||
      !('mediaSession' in navigator) ||
      typeof MediaMetadata === 'undefined'
    )
      return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({ title: label });
    const metadata = session.metadata;
    session.setActionHandler('play', () => {
      paused = false;
    });
    session.setActionHandler('pause', () => {
      paused = true;
    });
    return () => {
      if (session.metadata !== metadata) return;
      session.setActionHandler('play', null);
      session.setActionHandler('pause', null);
      session.metadata = null;
    };
  });
  function wake() {
    activity++;
    idle = false;
  }
  $effect(() => {
    idle = false;
    if (youtube || !custom || paused || panel || hideDelay <= 0) return;
    void activity;
    const timer = setTimeout(() => (idle = true), hideDelay);
    return () => clearTimeout(timer);
  });
  $effect(() => {
    const media = video;
    if (!media) return;
    function sync() {
      const available = Array.from(media!.textTracks).filter((track) =>
        ['captions', 'subtitles'].includes(track.kind),
      );
      tracks = available;
      caption = available.findIndex((track) => track.mode === 'showing');
    }
    sync();
    const list = media.textTracks;
    list.addEventListener('change', sync);
    list.addEventListener('addtrack', sync);
    list.addEventListener('removetrack', sync);
    return () => {
      for (const event of ['change', 'addtrack', 'removetrack'])
        list.removeEventListener(event, sync);
    };
  });
  function clock(t: number) {
    const s = Math.floor(t || 0);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function reveal(node: HTMLElement) {
    const duration = Math.min(motion, 180);
    return youtube
      ? slide(node, { duration, easing: cubicOut })
      : fly(node, { y: 6, duration, easing: cubicOut });
  }
  async function menu(next: typeof panel) {
    panel = next;
    wake();
    await tick();
    (next ? closeButton : trigger)?.focus({ preventScroll: true });
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement === frame) await document.exitFullscreen();
      else if (frame.requestFullscreen) await frame.requestFullscreen();
      else
        (video as HTMLVideoElement & { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
    } catch {
      error = 'Fullscreen unavailable';
    }
  }
  async function floating() {
    if (!video) return;
    try {
      if (document.pictureInPictureElement === video) await document.exitPictureInPicture();
      else await video.requestPictureInPicture();
    } catch {
      error = 'Picture-in-picture unavailable';
    }
    menu(null);
  }
  function shortcuts(e: KeyboardEvent) {
    if (
      !(e.target instanceof Node) ||
      !frame.contains(e.target) ||
      !custom ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    if (e.key === 'Escape' && panel) {
      menu(null);
      return;
    }
    if (panel || !(e.target instanceof HTMLButtonElement)) return;
    switch (e.key.toLowerCase()) {
      case 'k':
        paused = !paused;
        break;
      case 'm':
        if (showVolume) muted = !muted;
        break;
      case 'f':
        if (showFullscreen) fullscreen();
        break;
      case 'arrowright':
      case 'arrowleft':
        if (length && showTimeline)
          currentTime = Math.min(
            length,
            Math.max(0, currentTime + (e.key === 'ArrowRight' ? seekStep : -seekStep)),
          );
        break;
      default:
        return;
    }
    wake();
    e.preventDefault();
  }
</script>

<svelte:window onkeydown={shortcuts} />
<svelte:document
  onvisibilitychange={visibility}
  onfullscreenchange={() => (full = document.fullscreenElement === frame)}
/>
<div
  bind:this={frame}
  data-field-theme={theme === 'Sync' ? undefined : theme}
  data-field
  class={['player', { hover: buttons.hover !== false }]}
  style:--button-size={buttonSize + 'px'}
  style:--hover-color={hoverPaint(hoverChoice)}
  style:--hover-ink={hoverChoice === 'Theme' ? 'var(--video-ink)' : 'white'}
  style:--hover-scale={Math.max(1, Math.min(1.25, buttons.hoverScale ?? 1.08))}
  style:--button-time={Math.max(0, buttons.duration ?? 180) + 'ms'}
  style:--motion={motion + 'ms'}
  role="group"
  aria-label={label}
  onpointermove={wake}
  onfocusin={wake}
>
  <div
    class={['frame', { embedded: !!youtube }]}
    {...curve(superellipse, 32)}
    style:aspect-ratio={youtube ? undefined : aspect}
  >
    {#if embed}
      <div class="screen" style:aspect-ratio={aspect}>
        {#key embed + ':' + attempt}
          <iframe
            {@attach attach}
            title={label}
            src={embed}
            allow={'autoplay; encrypted-media; accelerometer; gyroscope; web-share' +
              (showPip ? '; picture-in-picture' : '') +
              (showFullscreen ? '; fullscreen' : '')}
            allowfullscreen={showFullscreen}
            referrerpolicy="strict-origin-when-cross-origin"
          ></iframe>
        {/key}
      </div>
      {#if failed}
        <div class="recovery" role="status">
          Field controls unavailable
          <button type="button" onclick={() => attempt++}>Retry</button>
          <button type="button" onclick={() => (youtubeControls = 'native')}>
            Use YouTube controls
          </button>
        </div>
      {:else if fieldEmbed && !remote}<small role="status">Connecting to YouTube…</small>{/if}
    {:else}
      <!-- svelte-ignore a11y_media_has_caption (Consumers supply caption tracks as children for clips with audio.) -->
      <video
        bind:this={video}
        playsinline
        preload="metadata"
        controls={!!controls && nativeControls}
        onerror={() => (error = 'Unable to load video')}
        onloadedmetadata={() => (error = '')}
        {...attributes}
        {src}
        aria-label={label}
        style:object-fit={fit}
        bind:muted
        bind:paused
        bind:duration
        bind:volume
        bind:currentTime
        bind:playbackRate
      >
        {@render children?.()}
      </video>
    {/if}
    {#if custom}
      <div
        class={['chrome', { hiddenBar: idle && !paused && !panel, menuOpen: !!panel && !youtube }]}
      >
        {#if !youtube}<button
            class="surface"
            type="button"
            aria-label={panel ? 'Dismiss settings' : paused ? 'Play video' : 'Pause video'}
            onclick={() => {
              if (panel) {
                menu(null);
                return;
              }
              paused = !paused;
              wake();
            }}
          >
            {#if !panel && paused && buttons.center !== false}<span
                {...curve(buttons.superellipse, buttonSize / 2 + 8)}
              >
                <Play size={26} fill="currentColor" />
              </span>{/if}
          </button>{/if}
        <div class="bar">
          {#if showTimeline}
            <div class="seek">
              {#if progress}
                <FieldProgress
                  label="Seek"
                  buffered={preloadRanges}
                  compact
                  dot
                  disabled={!length}
                  step={0.01}
                  animated={!!wave.animated}
                  {paused}
                  flowSpeed={wave.flowSpeed}
                  flow={wave.flow}
                  trackStyle={wave.trackStyle}
                  marker={wave.marker}
                  dotSize={wave.dotSize}
                  lineHeight={wave.lineHeight}
                  lineWidth={wave.lineWidth}
                  display={clock(currentTime)}
                  bind:value={() => percent, seekPercent}
                />
              {:else}
                <FieldRange
                  label="Seek"
                  buffered={preloadRanges}
                  min={0}
                  max={length || 1}
                  step={0.1}
                  disabled={!length}
                  bind:value={currentTime}
                  display={clock(currentTime)}
                />{/if}
            </div>
          {/if}
          <div class="tools">
            <button
              {...buttonShape}
              type="button"
              aria-label={paused ? 'Play' : 'Pause'}
              onclick={() => (paused = !paused)}
            >
              {#if paused}<Play size={18} fill="currentColor" />{:else}<Pause
                  size={18}
                  fill="currentColor"
                />{/if}
            </button>
            {#if showTime}<span class="time">
                {clock(currentTime)}<span class="total"> / {clock(length)}</span>
              </span>{/if}
            <div class="spacer"></div>
            {#if showVolume}
              <button
                {...buttonShape}
                type="button"
                aria-label={muted ? 'Unmute' : 'Mute'}
                onclick={() => (muted = !muted)}
              >
                {#if muted}<VolumeX size={19} />{:else}<Volume2 size={19} />{/if}
              </button>
              <div class="volume">
                <FieldRange
                  label="Volume"
                  min={0}
                  max={1}
                  step={0.01}
                  display={Math.round(volume * 100) + '%'}
                  bind:value={
                    () => volume,
                    (v) => {
                      volume = v;
                      muted = false;
                    }
                  }
                />
              </div>
            {/if}
            <button
              {...buttonShape}
              type="button"
              class="gear"
              bind:this={trigger}
              aria-label="Player settings"
              aria-expanded={!!panel}
              onclick={() => menu(panel ? null : 'settings')}
            >
              <Settings size={19} />
            </button>
            {#if pip}<button
                {...buttonShape}
                class="pip"
                type="button"
                aria-label="Picture-in-picture"
                onclick={floating}
              >
                <PictureInPicture2 size={18} />
              </button>{/if}
            {#if showFullscreen}<button
                {...buttonShape}
                type="button"
                aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
                onclick={fullscreen}
              >
                {#if full}<Minimize size={18} />{:else}<Maximize size={18} />{/if}
              </button>{/if}
          </div>
        </div>
      </div>
    {/if}
    {#if (stalled || error) && remote}
      <div class="recovery" role="status">
        {error || 'Playback stalled'}
        <button type="button" onclick={resumeYouTube}>Resume at {clock(currentTime)}</button>
      </div>
    {/if}
    {#if error && !remote}<button type="button" class="error" onclick={() => (error = '')}>
        {error} ×
      </button>{/if}
    {#if custom && panel}
      <div transition:reveal class="sheet" role="group" aria-label={panelTitle}>
        <div class="heading">
          {#if panel !== 'settings'}<button
              {...buttonShape}
              aria-label="Back to playback settings"
              type="button"
              onclick={() => menu('settings')}
            >
              <ChevronLeft size={16} />
            </button>{/if}
          <strong>{panelTitle}</strong>
          <button
            {...buttonShape}
            bind:this={closeButton}
            type="button"
            aria-label="Close panel"
            onclick={() => menu(null)}
          >
            <X size={18} />
          </button>
        </div>
        {#key panel}
          <div class="sheet-body">
            {#if panel === 'stats' && youtube}
              <div class="youtube-stats">
                <span>Video ID · {youtube.id}</span><span>
                  Buffered · {buffered === undefined ? '—' : Math.round(buffered * 100) + '%'}
                </span>
                <span>
                  Buffered ahead · {estimatedAhead === undefined
                    ? '—'
                    : '≈ ' + estimatedAhead.toFixed(1) + ' s'}
                </span>
                <span>Playback · {clock(currentTime)} / {clock(length)}</span><span>
                  Speed · {playbackRate}×
                </span>
              </div>
            {:else if panel === 'stats' && video}
              <FieldVideoStats {video} />
            {:else if panel === 'theme'}
              <FieldVideoTheme
                bind:theme
                bind:hoverColor={() => hoverChoice, (value) => (hoverColor = value)}
                hover={buttons.hover !== false}
              />
            {:else}
              <div class="settings">
                {#if showStats}<button {...buttonShape} type="button" onclick={() => menu('stats')}>
                    <ChartNoAxesColumn size={18} />Stats for nerds
                  </button>{/if}
                <button {...buttonShape} type="button" onclick={() => menu('theme')}>
                  <Palette size={18} />Theming
                </button>
                {#if showSpeed}<label>
                    Speed<select aria-label="Speed" bind:value={playbackRate}>
                      {#each youtube ? rates.filter( (rate) => speeds.includes(rate) ) : speeds as speed}<option
                          value={speed}
                        >
                          {speed}×
                        </option>{/each}
                    </select>
                  </label>{/if}
                {#if tracks.length}<label>
                    Captions<select
                      aria-label="Captions"
                      value={caption}
                      onchange={(e) =>
                        tracks.forEach(
                          (track, i) =>
                            (track.mode =
                              i === Number(e.currentTarget.value) ? 'showing' : 'disabled'),
                        )}
                    >
                      <option value={-1}>Off</option>{#each tracks as track, i}<option value={i}>
                          {track.label || track.language}
                        </option>{/each}
                    </select>
                  </label>{/if}
                {#if showVolume}<label class="mobile">
                    Volume<FieldRange
                      label="Playback volume"
                      min={0}
                      max={1}
                      step={0.01}
                      bind:value={
                        () => volume,
                        (v) => {
                          volume = v;
                          muted = false;
                        }
                      }
                    />
                  </label>{/if}
                {#if pip}<button {...buttonShape} class="mobile" type="button" onclick={floating}>
                    <PictureInPicture2 size={18} />Picture-in-picture
                  </button>{/if}
              </div>
            {/if}
          </div>
        {/key}
      </div>
    {/if}
  </div>
</div>

<style>
  .player {
    width: 100%;
    min-width: 0;
    font-size: 14px;
    container-type: inline-size;
    --field-slider-track: var(--field-track, #526475);
    background: transparent;
    --video-menu: var(--field-mist, #1c304e);
    --video-ink: var(--field-ink, #edf4ff);
    --video-surface: var(--field-surface, #101c33);
    --video-secondary: var(--field-secondary, #b4c5df);
    --video-focus: var(--field-focus, #89ccff);
    color: var(--video-ink);
  }
  .player:fullscreen {
    display: flex;
    flex-direction: column;
    justify-content: center;
    background: #080f19;
  }
  .player:fullscreen .frame {
    flex: 1;
    min-height: 0;
    border-radius: 0 !important;
  }

  .frame {
    position: relative;
    isolation: isolate;
    container-type: inline-size;
    width: 100%;
    min-width: 0;
    border-radius: 18px;
    background: #10151b;
    overflow: hidden;
    color: var(--video-ink);
    --field-focus: var(--video-focus);
    --field-mist: var(--field-slider-track);
    font-size: 14px;
  }

  .embedded {
    background: var(--video-surface);
  }
  .screen {
    overflow: hidden;
    position: relative;
    min-height: 200px;
    width: 100%;
  }
  .embedded .chrome,
  .embedded .bar,
  .embedded .sheet,
  .embedded .error {
    position: relative;
    inset: auto;
    height: auto;
    width: 100%;
    box-shadow: none;
  }
  .screen iframe:focus-visible {
    outline-offset: -3px;
  }
  .embedded .bar {
    border-radius: 0;
    padding: 6px 10px;
    box-sizing: border-box;
  }
  .embedded .sheet {
    max-height: 220px;
    border-radius: 0;
    background: var(--video-menu);
  }
  .youtube-stats {
    font-variant-numeric: tabular-nums;
  }
  .embedded small,
  .youtube-stats {
    display: grid;
    gap: 6px;
    padding: 12px;
  }
  .player:fullscreen .embedded {
    display: flex;
    flex-direction: column;
    overflow: auto;
  }
  .player:fullscreen .screen {
    flex: 1;
  }
  .embedded .chrome,
  .embedded .sheet {
    flex: none;
  }

  iframe {
    border: 0;
  }
  iframe,
  video,
  .surface,
  .chrome {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  button {
    background: transparent;
    color: var(--video-ink);
    padding: 0;
    min-width: min(var(--button-size), 18cqw);
    min-height: var(--button-size);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    transition:
      background-color var(--button-time),
      transform var(--button-time) cubic-bezier(0.2, 0.85, 0.22, 1.25);
  }
  .tools button,
  .heading button {
    width: min(var(--button-size), 18cqw);
    flex-shrink: 0;
  }
  @media (hover: hover) {
    .hover button:not(.surface):hover,
    .hover .surface:hover span {
      background: var(--hover-color);
      color: var(--hover-ink);
      transform: scale(var(--hover-scale));
    }
  }
  button:not(.surface):active {
    transform: scale(0.94);
  }
  button:focus-visible,
  select:focus-visible {
    outline: 2px solid var(--video-focus);
    outline-offset: -3px;
  }
  .surface {
    border-radius: 0;
    display: grid;
    place-items: center;
    padding-bottom: 40px;
  }
  .surface span {
    display: grid;
    place-items: center;
    width: calc(var(--button-size) + 16px);
    height: calc(var(--button-size) + 16px);
    border-radius: 50%;
    background: var(--video-surface);
    transition:
      transform var(--button-time),
      background-color var(--button-time);
  }
  .bar,
  .error {
    position: absolute;
    background: var(--video-surface);
    box-shadow: 0 3px 18px #07173329;
    border-radius: 18px;
    bottom: 12px;
    right: 12px;
    left: 12px;
    padding: 0 10px;
  }
  .bar {
    transition:
      background-color var(--motion),
      color var(--motion),
      opacity var(--motion),
      transform var(--motion) cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .hiddenBar .bar:not(:has(:focus-visible)) {
    opacity: 0;
    transform: translateY(8px);
    pointer-events: none;
  }
  .seek {
    --buffer-color: var(
      --field-video-buffer,
      color-mix(in srgb, var(--video-focus) 48%, var(--field-slider-track))
    );
    margin: -5px 4px -5px;
  }
  .tools {
    position: relative;
    gap: 2px;
  }
  .gear :global(svg) {
    transition: transform min(var(--motion), 180ms) cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .gear[aria-expanded='true'] {
    background: var(--hover-color);
    color: var(--hover-ink);
  }
  .gear[aria-expanded='true'] :global(svg) {
    transform: rotate(45deg);
  }
  .recovery {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4px 12px;
    gap: 8px;
    flex-wrap: wrap;
  }
  .recovery button {
    padding-inline: 12px;
    background: var(--video-menu);
  }
  .tools,
  .heading,
  label {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .spacer {
    flex: 1;
  }
  .time {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    font-size: 13px;
  }
  .total {
    color: var(--video-secondary);
  }
  .volume {
    width: min(15cqw, 100px);
    margin-inline: 4px 12px;
  }
  .sheet {
    position: absolute;
    right: 14px;
    bottom: calc(var(--button-size) + 54px);
    width: min(236px, 100% - 28px);
    max-height: calc(100% - var(--button-size) - 64px);
    display: flex;
    flex-direction: column;
    background: var(--video-surface);
    box-shadow: 0 6px 24px #07173333;
    --field-mist: var(--video-menu, #1c304e);
    border-radius: 16px;
    font-size: 13px;
    overflow: hidden;
  }
  .sheet {
    transition:
      background-color var(--motion),
      color var(--motion);
  }
  .sheet-body {
    min-height: 0;
    padding: 0 12px 6px;
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }
  .settings button {
    justify-content: flex-start;
    padding: 0 4px;
    min-height: 38px;
    width: 100%;
  }
  .heading {
    padding-left: 12px;
    padding-right: 4px;
    border-bottom: 1px solid var(--field-divider, #304767);
  }
  .heading button {
    min-height: 36px;
    width: 36px;
    min-width: 36px;
  }
  .settings label {
    gap: 8px;
    min-height: 38px;
  }
  @container (max-width:560px) {
    .menuOpen .bar {
      visibility: hidden;
      opacity: 0;
      pointer-events: none;
    }
    .sheet {
      bottom: 8px;
      right: 8px;
      width: min(216px, 78%);
      max-height: min(82%, 280px);
    }
  }
  @container (max-width:560px) {
    .tools .pip {
      display: none;
    }
    .settings button.mobile {
      display: flex;
    }
  }
  label {
    gap: 20px;
    min-height: 44px;
  }
  select {
    font: inherit;
    border: none;
    border-radius: 12px;
    background: var(--field-selection, #31557e);
    color: var(--video-ink);
    padding: 6px;
    max-width: 62%;
  }
  .mobile {
    display: none;
  }
  .error {
    bottom: auto;
    top: 10px;
  }
  @container (max-width:480px) {
    .volume {
      display: none;
    }
    .mobile {
      display: flex;
    }
    .bar {
      inset: auto 6px 6px;
      padding: 0 4px;
    }
    .surface span {
      width: min(46px, var(--button-size));
      height: min(46px, var(--button-size));
    }
    .surface {
      padding-bottom: 54px;
    }
  }
  @container (max-width:370px) {
    .total {
      display: none;
    }
  }
  @container (max-width:260px) {
    .time {
      display: none;
    }
    button {
      min-width: 36px;
    }
  }
</style>
