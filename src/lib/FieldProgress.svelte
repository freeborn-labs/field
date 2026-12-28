<script lang="ts">
  let {
    label,
    value,
    variant = 'wave',
  }: { label: string; value: number; variant?: 'wave' | 'linear' } = $props();
  const percent = $derived(Math.max(0, Math.min(100, value)));
  const wave = 'M4 10 q12 -12 24 0 t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0';
</script>

<div data-field role="progressbar" aria-label={label} aria-valuenow={percent}>
  <span>{label} <b>{percent}%</b></span>
  {#if variant === 'linear'}
    <div class="track"><div class="bar" style:width={percent + '%'}></div></div>
  {:else}
    <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
      <path d={wave} />
      <path
        class="fill"
        pathLength="100"
        stroke-dasharray="100"
        stroke-dashoffset={100 - percent}
        opacity={percent ? 1 : 0}
        d={wave}
      />
    </svg>
  {/if}
</div>

<style>
  [role='progressbar'] {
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
  .track {
    height: 6px;
    margin-top: 10px;
    background: var(--mist);
    border-radius: 99px;
    overflow: hidden;
  }
  .bar {
    height: 100%;
    border-radius: inherit;
    background: var(--focus);
  }
  @media (prefers-reduced-motion: no-preference) {
    .bar {
      transition: width 240ms ease-out;
    }
  }
  svg {
    width: 100%;
    height: 20px;
    margin-top: 12px;
  }
  path {
    fill: none;
    stroke: var(--mist);
    stroke-width: 6;
    stroke-linecap: round;
  }
  .fill {
    stroke: var(--focus);
    transition: stroke-dashoffset 0.3s;
  }
</style>
