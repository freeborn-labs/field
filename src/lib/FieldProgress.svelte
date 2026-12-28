<script lang="ts">
  import { rail, resolveFlow, type ProgressFlow } from './progressFlow.js';
  import FieldRange from './FieldRange.svelte';
  import { prefersReducedMotion, Tween } from 'svelte/motion';

  let {
    label,
    value = $bindable(),
    animated = false,
    paused = false,
    flowSpeed = 1,
    trackStyle = 'match',
    flow = {},
    buffered = [],
    dot = false,
    marker = 'dot',
    dotSize = 14,
    lineHeight = 32,
    lineWidth = 6,
    compact = false,
    disabled = false,
    step = 1,
    display,
  }: {
    label: string;
    value: number;
    animated?: boolean;
    /** Freeze the current wave phase without resetting it. */
    paused?: boolean;
    flowSpeed?: number;
    /** Match the fill, or draw only the remainder as a broad wave, tapered wave or line. */
    flow?: ProgressFlow;
    /** Loaded intervals in percentages. */
    buffered?: readonly (readonly [number, number])[];
    trackStyle?: 'match' | 'long' | 'tapered' | 'flat';
    /** Enable a playback slider. Bind value to receive seek updates. */
    dot?: boolean;
    /** Playback marker dimensions in CSS pixels. */
    marker?: 'dot' | 'line';
    dotSize?: number;
    lineHeight?: number;
    lineWidth?: number;
    compact?: boolean;
    disabled?: boolean;
    step?: number;
    display?: string;
  } = $props();
  const percent = $derived(Math.max(0, Math.min(100, value)));
  const speed = $derived(Number.isFinite(flowSpeed) && flowSpeed > 0 ? flowSpeed : 0);
  // Draw in CSS pixels. Wider rails get more cycles, never wider peaks or caps.
  let bounds = $state<DOMRectReadOnly>();
  const track = $derived(Math.max(0, (bounds?.width ?? 300) - 8));
  const endX = $derived(4 + track);
  const config = $derived(resolveFlow(flow, trackStyle));
  const progress = Tween.of(() => percent, {
    duration: () => (prefersReducedMotion.current || dot ? 0 : 300),
  });
  const split = $derived(4 + track * ((dot ? percent : progress.current) / 100));
  const line = $derived(dot && marker === 'line');
  const markerWidth = $derived(
    line ? Math.max(2, Math.min(12, lineWidth)) : Math.max(8, Math.min(28, dotSize)),
  );
  const markerHeight = $derived(line ? Math.max(16, Math.min(40, lineHeight)) : markerWidth);
  // Leave room for the round stroke caps on either side of the vertical marker.
  const clearance = $derived(line ? markerWidth / 2 + 6 : 0);
  const fillEnd = $derived(Math.max(4, split - clearance));
  const restStart = $derived(Math.min(endX, split + clearance));
  let phase = $state(0);
  const paths = $derived(rail(config.before, config.after, split, endX, phase, fillEnd, restStart));
  const hasWave = $derived(
    (percent > 0 && config.before.amplitude > 0) || (percent < 100 && config.after.amplitude > 0),
  );
  $effect(() => {
    if (!animated || prefersReducedMotion.current) {
      phase = 0;
      return;
    }
    if (paused || !speed || !hasWave) return;
    const rate = (flow.reverse ? -speed : speed) / 2900;
    let last = performance.now();
    let frame = requestAnimationFrame(tick);
    function tick(now: number) {
      phase = (phase + (now - last) * rate) % 1;
      last = now;
      frame = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(frame);
  });
</script>

{#snippet trackView()}
  <svg
    class={{ interactive: dot }}
    bind:contentRect={bounds}
    aria-hidden="true"
    stroke-width={config.thickness}
  >
    <path class="remaining" d={paths.remaining} opacity={restStart < endX ? 1 : 0} />
    {#each buffered as [from, to]}
      {#if to > from && 4 + (track * to) / 100 > restStart}
        <path
          class="buffer"
          d={paths.remaining}
          style:clip-path={`inset(-20px ${to >= 100 ? 0 : 4 + track * (1 - to / 100)}px -20px ${from <= 0 ? 0 : 4 + (track * from) / 100}px) view-box`}
        />
      {/if}
    {/each}
    <path class="fill" d={paths.fill} opacity={fillEnd > 4 ? 1 : 0} />
  </svg>
{/snippet}

<div
  data-field
  class={{ compact }}
  role={dot ? undefined : 'progressbar'}
  aria-label={dot ? undefined : label}
  aria-valuenow={dot ? undefined : percent}
>
  {#if !compact}<span>{label} <b>{percent}%</b></span>{/if}

  {#if dot}
    <FieldRange
      {label}
      bind:value
      {disabled}
      {step}
      display={display ?? percent + '%'}
      track={trackView}
      dotOffset={line ? 0 : paths.offset}
      {markerWidth}
      {markerHeight}
    />
  {:else}
    <div class="passive">{@render trackView()}</div>
  {/if}
</div>

<style>
  div {
    width: min(100%, 320px);
  }
  span {
    display: flex;
    justify-content: space-between;
  }
  b {
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .compact {
    width: 100%;
  }
  .passive {
    margin-top: 12px;
  }
  svg {
    display: block;
    overflow: visible;
    width: 100%;
    height: 20px;
  }
  /* Extend the SVG's four-pixel margins outside the shared range endpoints. */
  svg.interactive {
    width: calc(100% + 8px);
    margin-left: -4px;
  }
  path {
    fill: none;
    stroke: var(--mist);

    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .buffer {
    stroke: var(--buffer-color, color-mix(in srgb, var(--focus) 45%, var(--mist)));
  }
  .fill {
    stroke: var(--focus);
  }
</style>
