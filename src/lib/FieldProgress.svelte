<script lang="ts">
  import FieldRange from './FieldRange.svelte';
  import { prefersReducedMotion, Tween } from 'svelte/motion';

  let {
    label,
    value = $bindable(),
    animated = false,
    flowSpeed = 1,
    trackStyle = 'match',
    dot = false,
    compact = false,
    disabled = false,
    step = 1,
    display,
  }: {
    label: string;
    value: number;
    animated?: boolean;
    flowSpeed?: number;
    /** Match the fill, or draw only the remainder as a broad wave, tapered wave or line. */
    trackStyle?: 'match' | 'long' | 'tapered' | 'flat';
    /** Enable a playback slider. Bind value to receive seek updates. */
    dot?: boolean;
    compact?: boolean;
    disabled?: boolean;
    step?: number;
    display?: string;
  } = $props();
  const percent = $derived(Math.max(0, Math.min(100, value)));
  const speed = $derived(Number.isFinite(flowSpeed) && flowSpeed > 0 ? flowSpeed : 0);
  // Normalize each wavelength to 48 units. A single dash leaves room for
  // round caps at x=4 and x=296, even as the wave travels underneath.
  const length = 9 * 48;
  const track = 300 - 2 * 4;
  const filled = $derived((track * percent) / 100);
  const wave = 'M-48 10 ' + 'q12 -12 24 0 t24 0 '.repeat(9);

  const separateTrack = $derived(trackStyle !== 'match' || dot);
  const progress = Tween.of(() => (dot ? 0 : filled), {
    duration: () => (prefersReducedMotion.current || !separateTrack ? 0 : 300),
  });
  const split = $derived(4 + (dot ? filled : progress.current));
  let phase = $state(0);

  $effect(() => {
    if (
      !separateTrack ||
      !animated ||
      !speed ||
      prefersReducedMotion.current ||
      (!filled && trackStyle === 'flat')
    ) {
      phase = 0;
      return;
    }
    let last = performance.now();
    let frame = requestAnimationFrame(tick);
    function tick(now: number) {
      phase = (phase + ((now - last) * speed * 48) / 2900) % 48;
      last = now;
      frame = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(frame);
  });

  // Integrate a smooth change in frequency so each crest travels through
  // the color boundary, stretching from a 48-unit period to 144 units.
  function sample(x: number, boundary: number, offset: number) {
    const u = trackStyle === 'match' ? 0 : (x - boundary + 24) / 72;
    const t = Math.max(0, Math.min(1, u));
    const mix = t * t * (3 - 2 * t);
    const integral = 72 * (t ** 3 * (1 - t / 2) + Math.max(0, u - 1));
    const angle = (Math.PI / 24) * (x - offset - (2 / 3) * integral);
    const frequency = (Math.PI / 24) * (1 - (2 / 3) * mix);
    const amplitude = 6 - 1.5 * mix;
    const y = 10 - amplitude * Math.sin(angle);
    const slope = ((t * (1 - t)) / 8) * Math.sin(angle) - amplitude * frequency * Math.cos(angle);
    if (trackStyle !== 'tapered') return { y, slope };

    // Ease the wave onto a level final quarter. Keep enough room to bend
    // smoothly near completion, even when the dot is almost at the end.
    const remaining = 296 - boundary;
    const finish = boundary + remaining * 0.75;
    const width = Math.max(30, remaining * 0.55);
    const r = Math.max(0, Math.min(1, (finish - x) / width));
    const gain = r * r * (3 - 2 * r);
    const derivative = (-6 * r * (1 - r)) / width;
    return { y: 10 + (y - 10) * gain, slope: slope * gain + (y - 10) * derivative };
  }
  function longWave(start: number, end: number, boundary: number, offset: number) {
    let point = sample(start, boundary, offset);
    let path = `M${start} ${point.y}`;
    for (let x = start; x < end; x += 6) {
      const next = Math.min(x + 6, end);
      const h = (next - x) / 3;
      const target = sample(next, boundary, offset);
      path += `C${x + h} ${point.y + h * point.slope} ${next - h} ${target.y - h * target.slope} ${next} ${target.y}`;
      point = target;
    }
    return path;
  }

  function fillWave(start: number, end: number, offset: number) {
    const k = Math.PI / 24;
    const y = (x: number) => 10 - 6 * Math.sin((x - offset) * k);
    const slope = (x: number) => -6 * k * Math.cos((x - offset) * k);
    const span = Math.min(16, end - start);
    const right = Math.max(start, end - 16);
    const scale = span / 16;
    const handle = span / 3;
    const height = (x: number) => 10 + (y(x) - 10) * scale;
    let path = `M${start} ${height(start)}`;
    for (let x = start; x < right; x += 6) {
      const next = Math.min(x + 6, right);
      const h = (next - x) / 3;
      path += `C${x + h} ${y(x) + h * slope(x)} ${next - h} ${y(next) - h * slope(next)} ${next} ${y(next)}`;
    }
    path += `C${right + handle} ${height(right) + handle * slope(right) * scale} ${end - handle} 10 ${end} 10`;
    return path;
  }
</script>

{#snippet trackView()}
  <svg
    class={{ interactive: dot }}
    viewBox="0 0 300 20"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    {#if separateTrack}
      <path
        class="remaining"
        d={trackStyle === 'flat' ? `M${split} 10H296` : longWave(split, 296, split, phase)}
        opacity={split < 296 ? 1 : 0}
      />
      <path
        class="fill"
        d={trackStyle !== 'flat' ? longWave(4, split, split, phase) : fillWave(4, split, phase)}
        opacity={split > 4 ? 1 : 0}
      />
    {:else}
      <g class={{ moving: animated && speed > 0 }} style:--period={2.9 / (speed || 1) + 's'}>
        <path d={wave} pathLength={length} stroke-dasharray={track + ' ' + length} />
        <path
          class="fill"
          d={wave}
          pathLength={length}
          stroke-dasharray={filled + ' ' + length}
          opacity={percent ? 1 : 0}
        />
      </g>
    {/if}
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
      dotOffset={trackStyle === 'flat' ? 0 : sample(split, split, phase).y - 10}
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
    overflow: hidden;
    width: 100%;
    height: 20px;
  }
  /* Extend the SVG's four-unit margins outside the shared range endpoints. */
  svg.interactive {
    width: calc(100% * 300 / 292);
    margin-left: calc(-100% * 4 / 292);
  }
  path {
    fill: none;
    stroke: var(--mist);
    stroke-width: 6;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dashoffset: -52;
  }
  .fill {
    stroke: var(--focus);
  }
  @media (prefers-reduced-motion: no-preference) {
    .fill,
    .remaining {
      transition: stroke-dasharray 0.3s;
    }
    .moving path {
      animation: flow var(--period) linear infinite;
    }
  }
  @keyframes flow {
    to {
      /* Counter the translation so the visible endpoints stay in place. */
      transform: translateX(48px);
      stroke-dashoffset: -4;
    }
  }
</style>
