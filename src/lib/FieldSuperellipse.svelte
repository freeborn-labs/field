<script lang="ts">
  import type { Snippet } from 'svelte';
  import { outline } from './curve.js';
  import tokens from './tokens.json';
  let {
    power = tokens.shape.squareExponent,
    size = 96,
    children,
  }: {
    power?: number;
    size?: number;
    children?: Snippet;
  } = $props();
  const points = $derived(outline(power));
</script>

<span data-field style:width={size + 'px'} style:height={size + 'px'}>
  <svg viewBox="0 0 100 100" aria-hidden="true"><polygon {points} /></svg>
  {@render children?.()}
</span>

<style>
  span {
    position: relative;
    isolation: isolate;
    display: inline-grid;
    place-items: center;
    vertical-align: middle;
  }
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
    fill: var(--field-fill, var(--action));
  }
</style>
