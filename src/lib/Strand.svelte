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

  const count = $derived(Math.max(3, Math.min(8, Math.round(threads))));
  const baseTension = $derived(Math.max(0, Math.min(1, tension)));

  let rootEl = $state<HTMLDivElement>();
  let visible = $state(true);
  let reduced = $state(false);
  let phase = $state(0);
  let pulseOffset = $state(0);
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

      phase += dt * spd * 1.15;
      pulseOffset = (pulseOffset + dt * spd * 85) % (W + 180);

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
          const norm = count === 1 ? 0 : i / (count - 1) - 0.5;
          const restY = MID + norm * (56 * (1 - effectiveTension * 0.52));
          const distY = Math.abs(pointerY - restY);
          const falloff = Math.max(0, 1 - distY / 58);
          target = (pointerY - restY) * falloff * 0.65;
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

  function buildPath(i: number): string {
    const norm = count === 1 ? 0 : i / (count - 1) - 0.5;
    const spread = 66 * (1 - effectiveTension * 0.54);
    const waveAmp = 30 * (1 - effectiveTension * 0.58);
    const breathe = Math.sin(phase + i * 0.72) * (9 * (1 - effectiveTension * 0.45));
    const d = disp[i] ?? 0;

    // Two harmonic pinch points (braid crossings)
    const y0 = MID + norm * spread;
    const y1 =
      MID + Math.sin(i * 1.1 + phase * 0.85) * waveAmp * 0.9 - norm * spread * 0.35 + d * 0.45;
    const y2 = MID + Math.cos(i * 1.3 + phase * 0.65) * waveAmp * 0.6 + norm * spread * 0.15 + d;
    const y3 =
      MID - Math.sin(i * 0.95 + phase * 0.78) * waveAmp * 0.85 - norm * spread * 0.4 + d * 0.55;
    const y4 = MID + norm * spread + breathe * 0.3;

    return [
      `M -8 ${y0.toFixed(2)}`,
      `C 52 ${(y1 + breathe).toFixed(2)}, 104 ${(y2 - breathe * 0.5).toFixed(2)}, 180 ${y2.toFixed(2)}`,
      `C 256 ${(y2 + breathe * 0.5).toFixed(2)}, 308 ${(y3 - breathe).toFixed(2)}, ${W + 8} ${y4.toFixed(2)}`,
    ].join(' ');
  }

  function strandMeta(i: number) {
    const t = count === 1 ? 1 : i / (count - 1);
    return {
      width: 1.25 + Math.sin(t * Math.PI) * 1.25,
      opacity: 0.35 + Math.sin(t * Math.PI) * 0.65,
      path: buildPath(i),
    };
  }

  const strands = $derived(Array.from({ length: count }, (_, i) => strandMeta(i)));
  const pulseIndex = $derived(Math.floor(count / 2));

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
    aria-label="Woven tension filaments — click or press Enter to tighten"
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
      {#each strands as s, i (i)}
        <path
          d={s.path}
          fill="none"
          stroke="var(--accent-solid, var(--field-focus, currentColor))"
          stroke-width={s.width.toFixed(2)}
          stroke-opacity={s.opacity.toFixed(2)}
          stroke-linecap="round"
        />
      {/each}

      {#if strands[pulseIndex]}
        <path
          d={strands[pulseIndex].path}
          fill="none"
          stroke="var(--text-primary, var(--field-ink, currentColor))"
          stroke-width="2.6"
          stroke-opacity={running ? '0.9' : '0.35'}
          stroke-linecap="round"
          stroke-dasharray="56 420"
          stroke-dashoffset={(-pulseOffset).toFixed(1)}
        />
      {/if}

      <!-- Subtle anchor/knot markers at braid crossings -->
      <circle
        cx="180"
        cy={MID + (disp[pulseIndex] ?? 0) * 0.6}
        r="3"
        fill="var(--accent-solid, var(--field-focus, currentColor))"
        opacity="0.72"
      />
      <circle
        cx="96"
        cy={MID}
        r="2.25"
        fill="var(--border-strong, var(--field-border))"
        opacity="0.65"
      />
      <circle
        cx="264"
        cy={MID}
        r="2.25"
        fill="var(--border-strong, var(--field-border))"
        opacity="0.65"
      />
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
