<script module lang="ts">
  export type StasisState = 'locked' | 'forming' | 'shattered';

  export interface StasisProps {
    /** Facet density of the crystal cluster (default: 12, clamped 6..20) */
    facets?: number;
    /** Angular spread / sharpness of crystal shards, 0..1 (default: 0.65) */
    sharpness?: number;
    /** Controlled crystal state (default: 'locked') */
    state?: StasisState;
    /** Enable pointer light-refraction & click-to-shatter (default: true) */
    interactive?: boolean;
    /** Pause/resume ambient glint sweep */
    paused?: boolean;
    /** Show built-in corner pause toggle */
    showControls?: boolean;
  }
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { Pause, Play } from '@lucide/svelte';

  let {
    facets = 12,
    sharpness = 0.65,
    state: crystalState = 'locked',
    interactive = true,
    paused = $bindable(false),
    showControls = true,
  }: StasisProps = $props();

  const W = 360;
  const H = 160;
  const CX = W / 2;
  const CY = H / 2;

  const count = $derived(Math.max(6, Math.min(20, Math.round(facets))));
  const sharp = $derived(Math.max(0, Math.min(1, sharpness)));

  let rootEl = $state<HTMLDivElement>();
  let visible = $state(true);
  let reduced = $state(false);
  let glintIndex = $state(0);
  let lightAngle = $state(-Math.PI / 3);
  let burstActive = $state(false);
  let formingSettled = $state(false);
  let burstTimer: ReturnType<typeof setTimeout> | undefined;
  let formTimer: ReturnType<typeof setTimeout> | undefined;

  const effectiveState = $derived<StasisState>(burstActive ? 'shattered' : crystalState);
  const running = $derived(!paused && !reduced && visible);

  function hash(n: number): number {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  interface Shard {
    id: number;
    points: string;
    nx: number;
    ny: number;
    angle: number;
    mixPct: number;
    rot: number;
    delayMs: number;
  }

  const shards = $derived.by((): Shard[] => {
    const out: Shard[] = [];
    for (let i = 0; i < count; i++) {
      const a0 = (i / count) * Math.PI * 2 + (hash(i) - 0.5) * 0.16;
      const span = ((Math.PI * 2) / count) * (0.72 + hash(i + 7) * 0.45);
      const aMid = a0 + span * (0.45 + (hash(i + 3) - 0.5) * 0.2);
      const a1 = a0 + span;

      const rInner = 8 + hash(i + 19) * 14;
      const rOuter = 36 + hash(i + 11) * (24 + sharp * 28);
      const rSide = rOuter * (0.58 + (1 - sharp) * 0.22);

      const x0 = CX + Math.cos(a0) * rInner * 1.15;
      const y0 = CY + Math.sin(a0) * rInner * 0.85;
      const x1 = CX + Math.cos(a0 + span * 0.18) * rSide * 1.25;
      const y1 = CY + Math.sin(a0 + span * 0.18) * rSide * 0.82;
      const x2 = CX + Math.cos(aMid) * rOuter * 1.38;
      const y2 = CY + Math.sin(aMid) * rOuter * 0.92;
      const x3 = CX + Math.cos(a1) * rSide * 1.15;
      const y3 = CY + Math.sin(a1) * rSide * 0.78;

      const points =
        i % 3 === 0
          ? `${x0.toFixed(1)},${y0.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)}`
          : `${x0.toFixed(1)},${y0.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x3.toFixed(1)},${y3.toFixed(1)}`;

      out.push({
        id: i,
        points,
        nx: Math.cos(aMid),
        ny: Math.sin(aMid),
        angle: aMid,
        mixPct: Math.round(18 + hash(i + 23) * 58),
        rot: (hash(i + 31) - 0.5) * 18,
        delayMs: Math.round((i % 6) * 45),
      });
    }
    return out;
  });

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
      if (burstTimer) clearTimeout(burstTimer);
      if (formTimer) clearTimeout(formTimer);
    };
  });

  $effect(() => {
    if (crystalState === 'forming') {
      formingSettled = false;
      if (formTimer) clearTimeout(formTimer);
      formTimer = setTimeout(() => {
        formingSettled = true;
      }, 60);
    } else {
      formingSettled = false;
    }
  });

  $effect(() => {
    if (!running || effectiveState !== 'locked') return;
    const id = setInterval(() => {
      glintIndex = (glintIndex + 1) % count;
    }, 520);
    return () => clearInterval(id);
  });

  function updateLight(event: PointerEvent) {
    if (!interactive || !rootEl) return;
    const rect = rootEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    lightAngle = Math.atan2(dy, dx);
  }

  function triggerShatter() {
    if (!interactive) return;
    if (burstTimer) clearTimeout(burstTimer);
    burstActive = true;
    burstTimer = setTimeout(() => {
      burstActive = false;
    }, 900);
  }

  function shardStyle(s: Shard): string {
    const facing = Math.cos(s.angle - lightAngle);
    const isGlint = running && effectiveState === 'locked' && s.id === glintIndex;
    const litMix = Math.max(
      12,
      Math.min(94, Math.round(s.mixPct + facing * 18 + (isGlint ? 28 : 0))),
    );
    const fill = `color-mix(in oklch, var(--accent-solid, var(--field-focus)) ${litMix}%, var(--bg-surface-1, var(--field-surface)))`;
    const stroke = isGlint
      ? 'color-mix(in oklch, var(--accent-solid, var(--field-focus)) 20%, white)'
      : 'color-mix(in oklch, var(--accent-solid, var(--field-focus)) 65%, white)';

    let tx = 0;
    let ty = 0;
    let rot = 0;
    let scale = 1;
    let opacity = isGlint ? 1 : 0.88;

    if (effectiveState === 'shattered') {
      tx = s.nx * (24 + sharp * 18);
      ty = s.ny * (18 + sharp * 14);
      rot = s.rot;
      opacity = 0.45;
    } else if (effectiveState === 'forming' && !formingSettled) {
      tx = -s.nx * 16;
      ty = -s.ny * 12;
      scale = 0.35;
      opacity = 0.25;
    }

    return [
      `fill: ${fill}`,
      `stroke: ${stroke}`,
      `stroke-width: ${isGlint ? '2.2' : '1'}`,
      `opacity: ${opacity}`,
      `transform: translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${scale})`,
      `transform-origin: ${CX}px ${CY}px`,
      `transition-delay: ${effectiveState === 'forming' ? s.delayMs : 0}ms`,
    ].join('; ');
  }
</script>

<div bind:this={rootEl} data-field class={['stasis', { interactive, reduced }]}>
  <div
    class="stage"
    role="button"
    tabindex={interactive ? 0 : -1}
    aria-label="Faceted crystal lattice — click or press Enter to shatter"
    onpointermove={updateLight}
    onclick={triggerShatter}
    onkeydown={(event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        triggerShatter();
      }
    }}
  >
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {#each shards as s (s.id)}
        <polygon class="shard" points={s.points} style={shardStyle(s)} />
      {/each}
    </svg>
  </div>

  {#if showControls}
    <button
      type="button"
      class="toggle"
      aria-label={paused ? 'Play Stasis glint' : 'Pause Stasis glint'}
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
  .stasis {
    position: relative;
    width: 100%;
    height: 160px;
    overflow: hidden;
    border-radius: 16px;
    background: var(--bg-surface-1, var(--field-surface, transparent));
    border: 1px solid var(--border-subtle, var(--field-divider, transparent));
  }
  .stasis.interactive .stage {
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
  .shard {
    transition:
      transform 420ms cubic-bezier(0.16, 1, 0.3, 1),
      opacity 320ms ease,
      fill 220ms ease,
      stroke 220ms ease;
  }
  .reduced .shard {
    transition: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .shard {
      transition: none;
    }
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
