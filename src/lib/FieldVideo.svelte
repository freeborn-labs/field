<script lang="ts">
  import type { HTMLVideoAttributes } from 'svelte/elements';
  import { tick } from 'svelte';
  import {
    Play,
    Pause,
    Volume2,
    VolumeX,
    Maximize,
    Minimize,
    Settings2,
    X,
    ChartNoAxesColumn,
    PictureInPicture2,
  } from '@lucide/svelte';
  import { curve } from './curve.js';
  import FieldRange from './FieldRange.svelte';
  import FieldVideoStats from './FieldVideoStats.svelte';

  let {
    label,
    src,
    children,
    aspect = '16 / 9',
    fit = 'contain',
    superellipse,
    radius = 32,
    controls = true,
    nativeControls = false,
    showStats = true,
    showFullscreen = true,
    showVolume = true,
    showTimeline = true,
    showTime = true,
    showSpeed = true,
    showPip = true,
    speeds = [0.5, 0.75, 1, 1.25, 1.5, 2],
    hideDelay = 2400,
    seekStep = 5,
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
    radius?: number;
    paused?: boolean;
    currentTime?: number;
    playbackRate?: number;
    volume?: number;
    nativeControls?: boolean;
    showStats?: boolean;
    showVolume?: boolean;
    showTimeline?: boolean;
    showTime?: boolean;
    showSpeed?: boolean;
    showFullscreen?: boolean;
    showPip?: boolean;
    speeds?: readonly number[];
    hideDelay?: number;
    seekStep?: number;
  } = $props();

  let video = $state<HTMLVideoElement>(),
    frame: HTMLDivElement;
  let duration = $state(NaN),
    full = $state(false),
    idle = $state(false),
    activity = $state(0);
  let panel = $state<'settings' | 'stats' | null>(null);
  let trigger = $state<HTMLButtonElement>(),
    closeButton = $state<HTMLButtonElement>();
  let error = $state('');
  let tracks = $state.raw<TextTrack[]>([]);
  let caption = $state(-1);
  const custom = $derived(controls && !nativeControls);
  const length = $derived(Number.isFinite(duration) ? duration : 0);
  const pip = $derived(
    showPip && video && document.pictureInPictureEnabled && !attributes.disablepictureinpicture,
  );
  function wake() {
    activity++;
    idle = false;
  }
  $effect(() => {
    idle = false;
    if (!custom || paused || panel || hideDelay <= 0) return;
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
    if (!custom || e.ctrlKey || e.metaKey || e.altKey) return;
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

<svelte:document onfullscreenchange={() => (full = document.fullscreenElement === frame)} />
<div
  bind:this={frame}
  data-field
  class="frame"
  role="group"
  aria-label={label}
  {...curve(superellipse, Math.max(0, radius))}
  style:aspect-ratio={aspect}
  onpointermove={wake}
  onkeydown={shortcuts}
  onfocusin={wake}
>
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
  {#if custom}
    <div class={['chrome', { hiddenBar: idle && !paused && !panel }]} inert={!!panel}>
      <button
        class="surface"
        type="button"
        aria-label={paused ? 'Play video' : 'Pause video'}
        onclick={() => {
          paused = !paused;
          wake();
        }}
      >
        {#if paused}<span><Play size={26} fill="currentColor" /></span>{/if}
      </button>
      <div class="bar">
        {#if showTimeline}
          <div class="seek">
            <FieldRange
              label="Seek"
              min={0}
              max={length || 1}
              step={0.1}
              disabled={!length}
              bind:value={currentTime}
              display={clock(currentTime)}
            />
          </div>
        {/if}
        <div class="tools">
          <button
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
            type="button"
            bind:this={trigger}
            aria-label="Player settings"
            aria-expanded={!!panel}
            onclick={() => menu('settings')}
          >
            <Settings2 size={20} />
          </button>
          {#if showFullscreen}<button
              type="button"
              aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
              onclick={fullscreen}
            >
              {#if full}<Minimize size={18} />{:else}<Maximize size={18} />{/if}
            </button>{/if}
        </div>
      </div>
    </div>
    {#if panel}
      <div
        class="sheet"
        role="group"
        aria-label={panel === 'stats' ? 'Stats for nerds' : 'Playback settings'}
      >
        <div class="heading">
          <strong>{panel === 'stats' ? 'Stats for nerds' : 'Playback settings'}</strong>
          <button
            bind:this={closeButton}
            type="button"
            aria-label="Close panel"
            onclick={() => menu(null)}
          >
            <X size={18} />
          </button>
        </div>
        {#if panel === 'stats' && video}
          <FieldVideoStats {video} />
        {:else}
          {#if showStats}<button type="button" onclick={() => menu('stats')}>
              <ChartNoAxesColumn size={18} />Stats for nerds
            </button>{/if}
          {#if showSpeed}<label>
              Speed<select aria-label="Speed" bind:value={playbackRate}>
                {#each speeds as speed}<option value={speed}>{speed}×</option>{/each}
              </select>
            </label>{/if}
          {#if tracks.length}<label>
              Captions<select
                aria-label="Captions"
                value={caption}
                onchange={(e) =>
                  tracks.forEach(
                    (track, i) =>
                      (track.mode = i === Number(e.currentTarget.value) ? 'showing' : 'disabled'),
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
          {#if pip}<button type="button" onclick={floating}>
              <PictureInPicture2 size={18} />Picture-in-picture
            </button>{/if}
        {/if}
      </div>
    {/if}
  {/if}
  {#if error}<button type="button" class="error" onclick={() => (error = '')}>
      {error} ×
    </button>{/if}
</div>

<style>
  .frame {
    position: relative;
    isolation: isolate;
    container-type: inline-size;
    width: 100%;
    min-width: 0;
    border-radius: 18px;
    background: #10151b;
    overflow: hidden;
    color: white;
    --field-focus: #a7e4ff;
    --field-slider-track: #526475;
    font-size: 14px;
  }
  .frame:fullscreen {
    border-radius: 0 !important;
  }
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
    color: white;
    padding: 0;
    min-width: 42px;
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 18px;
  }
  button:hover:not(.surface) {
    background: #344557;
  }
  button:focus-visible,
  select:focus-visible {
    outline: 2px solid #a7e4ff;
    outline-offset: -3px;
  }
  .surface {
    display: grid;
    place-items: center;
    padding-bottom: 40px;
  }
  .surface span {
    display: grid;
    place-items: center;
    width: 62px;
    height: 62px;
    border-radius: 50%;
    background: #102438e8;
    transition: transform 0.2s;
  }
  .surface:hover span {
    transform: scale(1.08);
  }
  .bar,
  .sheet,
  .error {
    position: absolute;
    background: #0e1c2df5;
    border-radius: 18px;
    bottom: 12px;
    right: 12px;
    left: 12px;
    padding: 0 10px;
  }
  .bar {
    transition: opacity 0.22s;
  }
  .hiddenBar .bar:not(:has(:focus-visible)) {
    opacity: 0;
    pointer-events: none;
  }
  .seek {
    margin: -5px 4px -14px;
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
    color: #c5dae9;
  }
  .volume {
    width: min(15cqw, 100px);
    margin-inline: 4px 12px;
  }
  .sheet {
    left: auto;
    width: min(300px, 100% - 24px);
    max-height: calc(100% - 24px);
    overflow: auto;
    padding: 0 14px 8px;
    scrollbar-width: thin;
    color-scheme: dark;
  }
  .heading {
    position: sticky;
    top: 0;
    background: #101f30;
    z-index: 1;
  }
  label {
    gap: 20px;
    min-height: 44px;
  }
  select {
    font: inherit;
    border: none;
    border-radius: 12px;
    background: #314355;
    color: white;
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
      width: 44px;
      height: 44px;
    }
    .surface {
      padding-bottom: 54px;
    }
  }
  @container (max-width:340px) {
    .total {
      display: none;
    }
  }
  @container (max-width:235px) {
    .time {
      display: none;
    }
    button {
      min-width: 36px;
    }
  }
</style>
