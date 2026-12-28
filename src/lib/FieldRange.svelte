<script lang="ts">
  import type { Snippet } from 'svelte';
  let {
    label,
    value = $bindable(50),
    min = 0,
    max = 100,
    step = 1,
    disabled = false,
    display,
    track,
    dotOffset = 0,
    markerWidth = 14,
    markerHeight = 14,
  }: {
    label: string;
    value?: number;
    min?: number;
    max?: number;
    step?: number;
    disabled?: boolean;
    display?: string;
    /** Custom track drawn between the thumb centers. */
    track?: Snippet;
    dotOffset?: number;
    markerWidth?: number;
    markerHeight?: number;
  } = $props();

  const portion = $derived(max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0);
</script>

<span
  data-field
  class={['rail', { custom: !!track }]}
  style:--portion={portion}
  style:--radius={markerWidth / 2 + 'px'}
>
  <input
    type="range"
    aria-label={label}
    aria-valuetext={display}
    {min}
    {max}
    {step}
    {disabled}
    bind:value
  />
  <span class="track" aria-hidden="true">
    {#if track}
      {@render track()}
    {:else}
      <span class="line"></span>
    {/if}
    <i class="dot" style:height={markerHeight + 'px'} style:top={'calc(50% + ' + dotOffset + 'px)'}
    ></i>
  </span>
</span>

<style>
  .rail {
    display: block;
    position: relative;
    height: 44px;
    width: 100%;
  }
  input {
    width: 100%;
    height: 44px;
    margin: 0;
    cursor: grab;
    touch-action: pan-y;
  }
  input:active {
    cursor: grabbing;
  }
  input:disabled {
    cursor: default;
  }
  .track {
    display: none;
  }
  @media (forced-colors: none) {
    /* The 24px native thumb and the visible dot travel between identical centers. */
    input {
      position: absolute;
      appearance: none;
      inset-inline-start: calc(var(--radius) - 12px);
      width: calc(100% + 24px - 2 * var(--radius));
      padding: 0;
      border: none;
      opacity: 0;
    }
    input::-webkit-slider-thumb {
      appearance: none;
      width: 24px;
      height: 44px;
    }
    input::-moz-range-thumb {
      width: 24px;
      height: 44px;
      border: none;
    }
    .custom {
      direction: ltr;
    }
    .track {
      pointer-events: none;
      position: absolute;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      align-items: center;
      inset: 0 var(--radius);
      color: var(--focus);
    }
    .line {
      height: 6px;
      border-radius: 6px;
      background: var(--field-slider-track, #c5d7e1);
    }
    .line::before {
      content: '';
      display: block;
      height: 100%;
      width: calc(var(--portion) * 100%);
      background: currentColor;
      border-radius: inherit;
    }
    .dot {
      position: absolute;
      inset-inline-start: calc(var(--portion) * 100% - var(--radius));
      transform: translateY(-50%);
      width: calc(2 * var(--radius));
      border-radius: 999px;
      background: currentColor;
    }
    input:focus-visible + .track .dot {
      outline: 2px solid currentColor;
      outline-offset: 3px;
    }
    input:disabled + .track {
      color: var(--secondary);
      opacity: 0.55;
    }
  }
</style>
