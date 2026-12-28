<script lang="ts">
  let {
    label,
    value,
    animated = false,
    flowSpeed = 1,
  }: { label: string; value: number; animated?: boolean; flowSpeed?: number } = $props();
  const percent = $derived(Math.max(0, Math.min(100, value)));
  const speed = $derived(Number.isFinite(flowSpeed) && flowSpeed > 0 ? flowSpeed : 0);
  // Normalize each wavelength to 48 units. A single dash leaves room for
  // round caps at x=4 and x=296, even as the wave travels underneath.
  const length = 9 * 48;
  const track = 300 - 2 * 4;
  const wave = 'M-48 10 ' + 'q12 -12 24 0 t24 0 '.repeat(9);
</script>

<div data-field role="progressbar" aria-label={label} aria-valuenow={percent}>
  <span>{label} <b>{percent}%</b></span>
  <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
    <g class={{ moving: animated && speed > 0 }} style:--period={2.9 / (speed || 1) + 's'}>
      <path d={wave} pathLength={length} stroke-dasharray={track + ' ' + length} />
      <path
        class="fill"
        d={wave}
        pathLength={length}
        stroke-dasharray={(track * percent) / 100 + ' ' + length}
        opacity={percent ? 1 : 0}
      />
    </g>
  </svg>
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
  svg {
    overflow: hidden;
    width: 100%;
    height: 20px;
    margin-top: 12px;
  }
  path {
    fill: none;
    stroke: var(--mist);
    stroke-width: 6;
    stroke-linecap: round;
    stroke-dashoffset: -52;
  }
  .fill {
    stroke: var(--focus);
  }
  @media (prefers-reduced-motion: no-preference) {
    .fill {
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
