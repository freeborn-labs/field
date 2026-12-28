<script lang="ts">
  import type { HTMLVideoAttributes } from 'svelte/elements';
  import { curve } from './curve.js';

  let {
    label,
    src,
    children,
    aspect = '16 / 9',
    fit = 'contain',
    superellipse,
    muted = $bindable(false),
    paused = $bindable(true),
    ...attributes
  }: HTMLVideoAttributes & {
    label: string;
    src: string;
    aspect?: string;
    fit?: 'contain' | 'cover';
    paused?: boolean;
    superellipse?: boolean | number;
  } = $props();
</script>

<div data-field {...curve(superellipse, 24)} style:aspect-ratio={aspect}>
  <!-- svelte-ignore a11y_media_has_caption (Consumers supply caption tracks as children for clips with audio.) -->
  <video
    controls
    playsinline
    preload="metadata"
    {...attributes}
    {src}
    aria-label={label}
    style:object-fit={fit}
    bind:muted
    bind:paused
  >
    {@render children?.()}
  </video>
</div>

<style>
  div {
    width: 100%;
    min-width: 0;
    border-radius: 18px;
    background: #10151b;
    overflow: hidden;
    position: relative;
  }
  video {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
  }
  video:focus-visible {
    outline-offset: -5px;
    outline-color: white;
  }
</style>
