<script module lang="ts">
  export interface StrandProps {
    /** Number of interlaced filaments (default: 5, clamped 3..8) */
    threads?: number;
    /** Braid tightness from loose waves (0) to taut woven cords (1) (default: 0.55) */
    tension?: number;
    /** Animation speed multiplier (default: 1) */
    speed?: number;
    /** Enable pointer plucking & click-to-tighten physics (default: true) */
    interactive?: boolean;
    /** Pause/resume animation loop */
    paused?: boolean;
    /** Show built-in corner pause toggle */
    showControls?: boolean;
  }
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { Pause, Play } from '@lucide/svelte';

  let {
    threads = 5,
    tension = 0.55,
    speed = 1,
    interactive = true,
    paused = $bindable(false),
    showControls = true,
  }: StrandProps = $props();

  const W = 360;
  const H = 160;
  const MID = H / 2;
  const SEGMENTS = 44;

  const count = $derived(Math.max(3, Math.min(8, Math.round(threads))));
  const baseTension = $derived(Math.max(0, Math.min(1, tension)));

  let rootEl = $state<HTMLDivElement>();
  let visible = $state(true);
  let reduced = $state(false);
  let phase = $state(0.55);
  let tightenBoost = $state(0);

  let pointerX = $state<number | null>(null);
  let pointerY = $state<number | null>(null);

  // Damped spring state per filament (max 8)
  let disp = $state<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  let vel = [0, 0, 0, 0, 0, 0, 0, 0];

  const effectiveTension = $derived(Math.min(1, baseTension + tightenBoost * (1 - baseTension)));
  const running = $derived(!paused && !reduced && visible);

  onMount(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    reduced = mq?.matches ?? false;
    const onMq = (e: MediaQueryListEvent) => (reduced = e.matches);
    mq?.addEventListener('change', onMq);

    let observer: IntersectionObserver | undefined;
    if (rootEl && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
        },
        { rootMargin: '160px', threshold: 0 },
      );
      observer.observe(rootEl);
    }

    return () => {
      mq?.removeEventListener('change', onMq);
      observer?.disconnect();
    };
  });

  $effect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const spd = Math.max(0.1, speed);

      phase += dt * spd * (0.95 + effectiveTension * 0.55);

      if (tightenBoost > 0.001) {
        tightenBoost = Math.max(0, tightenBoost - dt * 1.6);
      } else if (tightenBoost !== 0) {
        tightenBoost = 0;
      }

      const stiffness = 140 + effectiveTension * 90;
      const damping = 10 + effectiveTension * 5;
      let nextDisp: number[] | null = null;

      for (let i = 0; i < count; i++) {
        let target = 0;
        if (interactive && pointerX !== null && pointerY !== null) {
          const u = Math.max(0, Math.min(1, pointerX / W));
          const pt = sampleStrand(i, u, 0);
          const distY = Math.abs(pointerY - pt.y);
          const falloff = Math.max(0, 1 - distY / 64);
          target = (pointerY - pt.y) * falloff * 0.72;
        }
        const force = (target - disp[i]) * stiffness - vel[i] * damping;
        vel[i] += force * dt;
        const val = disp[i] + vel[i] * dt;
        if (Math.abs(val - disp[i]) > 0.01 || Math.abs(vel[i]) > 0.01) {
          if (!nextDisp) nextDisp = [...disp];
          nextDisp[i] = val;
        }
      }
      if (nextDisp) disp = nextDisp;

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  interface OrbitSegment {
    key: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    z: number;
    width: number;
    opacity: number;
    bright: boolean;
  }

  function sampleStrand(i: number, u: number, d: number) {
    // Spread strands evenly around the orbital axis
    const baseAngle = (i / count) * Math.PI * 2;
    // Higher tension = tighter helix twist around the center axis, smaller radius
    const twist = 2.6 + effectiveTension * 2.8;
    const baseRadius = 38 * (1 - effectiveTension * 0.42);
    // Gentle spindle swell in the middle so orbits wrap nicely around the core knot
    const clampedU = Math.max(0, Math.min(1, u));
    const envelope = 0.62 + 0.38 * Math.sin(clampedU * Math.PI);
    const ripple = 0.88 + 0.12 * Math.sin(u * Math.PI * 2.5 + i * 1.4 - phase * 0.8);
    const r = baseRadius * envelope * ripple;

    const theta = baseAngle + twist * (u - 0.5) * Math.PI + phase;
    const z = Math.cos(theta); // -1 behind core, +1 in front of core
    const persp = 1 / (1 - z * 0.26);

    // Local pointer pluck bell curve centered near pointerX (or middle when idle)
    const pluckCenter = pointerX !== null ? pointerX / W : 0.5;
    const pluckDist = Math.abs(u - pluckCenter);
    const pluckWeight = Math.max(0, 1 - pluckDist * 2.1);
    const y = MID + Math.sin(theta) * r * persp + d * pluckWeight * pluckWeight;
    const x = -8 + u * (W + 16);

    return { x, y, z, persp };
  }

  const geometry = $derived.by(() => {
    const back: OrbitSegment[] = [];
    const front: OrbitSegment[] = [];
    const pulseIndex = Math.floor(count / 2);

    for (let i = 0; i < count; i++) {
      const d = disp[i] ?? 0;
      const isHero = i === pulseIndex;
      let prev = sampleStrand(i, 0, d);

      for (let s = 1; s <= SEGMENTS; s++) {
        const u = s / SEGMENTS;
        const curr = sampleStrand(i, u, d);
        const zAvg = (prev.z + curr.z) * 0.5;
        const depth = (zAvg + 1) * 0.5; // 0 (far back) -> 1 (closest front)

        // Perspective-scaled stroke width and atmospheric depth fade
        const width = (0.75 + depth * 2.35) * (isHero ? 1.15 : 1);
        const opacity = 0.14 + depth * depth * (isHero ? 0.86 : 0.72);
        const bright = zAvg > 0.45 && (isHero || zAvg > 0.72);

        const seg: OrbitSegment = {
          key: `${i}-${s}`,
          x1: prev.x,
          y1: prev.y,
          x2: curr.x,
          y2: curr.y,
          z: zAvg,
          width,
          opacity,
          bright,
        };

        if (zAvg < 0) back.push(seg);
        else front.push(seg);

        prev = curr;
      }
    }

    // Painter's algorithm: farthest segments drawn first
    back.sort((a, b) => a.z - b.z);
    front.sort((a, b) => a.z - b.z);

    return { back, front, centerY: MID + (disp[pulseIndex] ?? 0) * 0.4 };
  });

  function updatePointer(event: PointerEvent) {
    if (!interactive || !rootEl) return;
    const rect = rootEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX = ((event.clientX - rect.left) / rect.width) * W;
    pointerY = ((event.clientY - rect.top) / rect.height) * H;
  }

  function clearPointer() {
    pointerX = null;
    pointerY = null;
  }

  function tighten() {
    if (!interactive) return;
    tightenBoost = 1;
    for (let i = 0; i < count; i++) {
      vel[i] += (i % 2 === 0 ? -1 : 1) * 90;
    }
  }
</script>

<div bind:this={rootEl} data-field class={['strand', { interactive }]}>
  <div
    class="stage"
    role="button"
    tabindex={interactive ? 0 : -1}
    aria-label="Orbiting 3D tension filaments — click or press Enter to tighten"
    onpointermove={updatePointer}
    onpointerleave={clearPointer}
    onclick={tighten}
    onkeydown={(event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        tighten();
      }
    }}
  >
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <!-- Back half of orbiting strands (behind the core dots) -->
      <g class="back-pass" stroke-linecap="round">
        {#each geometry.back as seg (seg.key)}
          <line
            x1={seg.x1.toFixed(1)}
            y1={seg.y1.toFixed(1)}
            x2={seg.x2.toFixed(1)}
            y2={seg.y2.toFixed(1)}
            stroke="var(--accent-solid, var(--field-focus, currentColor))"
            stroke-width={seg.width.toFixed(2)}
            stroke-opacity={seg.opacity.toFixed(2)}
          />
        {/each}
      </g>

      <!-- Subtle central orbital axis line + core knot markers (z = 0 plane) -->
      <line
        x1="0"
        y1={MID}
        x2={W}
        y2={MID}
        stroke="var(--border-subtle, var(--field-divider, currentColor))"
        stroke-width="0.75"
        stroke-opacity="0.35"
        stroke-dasharray="3 6"
      />
      <circle
        cx="96"
        cy={MID}
        r="2.6"
        fill="var(--border-strong, var(--field-border, currentColor))"
        opacity="0.6"
      />
      <circle
        cx="180"
        cy={geometry.centerY}
        r="4.2"
        fill="var(--accent-solid, var(--field-focus, currentColor))"
        opacity="0.92"
      />
      <circle
        cx="180"
        cy={geometry.centerY}
        r="8.5"
        fill="var(--accent-solid, var(--field-focus, currentColor))"
        opacity="0.16"
      />
      <circle
        cx="264"
        cy={MID}
        r="2.6"
        fill="var(--border-strong, var(--field-border, currentColor))"
        opacity="0.6"
      />

      <!-- Front half of orbiting strands (sweeping in front of the core dots) -->
      <g class="front-pass" stroke-linecap="round">
        {#each geometry.front as seg (seg.key)}
          <line
            x1={seg.x1.toFixed(1)}
            y1={seg.y1.toFixed(1)}
            x2={seg.x2.toFixed(1)}
            y2={seg.y2.toFixed(1)}
            stroke={seg.bright
              ? 'var(--text-primary, var(--field-ink, currentColor))'
              : 'var(--accent-solid, var(--field-focus, currentColor))'}
            stroke-width={seg.width.toFixed(2)}
            stroke-opacity={seg.opacity.toFixed(2)}
          />
        {/each}
      </g>
    </svg>
  </div>

  {#if showControls}
    <button
      type="button"
      class="toggle"
      aria-label={paused ? 'Play Strand animation' : 'Pause Strand animation'}
      aria-pressed={paused}
      onclick={(event) => {
        event.stopPropagation();
        paused = !paused;
      }}
    >
      {#if paused}
        <Play size={14} aria-hidden="true" />
      {:else}
        <Pause size={14} aria-hidden="true" />
      {/if}
    </button>
  {/if}
</div>

<style>
  .strand {
    position: relative;
    width: 100%;
    height: 160px;
    overflow: hidden;
    border-radius: 16px;
    background: var(--bg-surface-1, var(--field-surface, transparent));
    border: 1px solid var(--border-subtle, var(--field-divider, transparent));
  }
  .strand.interactive .stage {
    cursor: pointer;
  }
  .stage {
    width: 100%;
    height: 100%;
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
  .toggle {
    position: absolute;
    top: 8px;
    right: 8px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    min-width: 30px;
    min-height: 30px;
    padding: 0;
    border: 1px solid var(--border-subtle, var(--field-divider, transparent));
    border-radius: 999px;
    background: var(--field-mist, var(--bg-surface-2, rgba(0, 0, 0, 0.25)));
    color: var(--text-primary, var(--field-ink, currentColor));
    backdrop-filter: blur(8px);
    cursor: pointer;
  }
  .toggle:hover {
    background: var(--bg-surface-2, var(--field-selection, currentColor));
  }
  .toggle:focus-visible {
    outline: 2px solid var(--focus, var(--field-focus));
    outline-offset: 2px;
  }
</style>
