<script lang="ts">
  import { Pause, Play } from '@lucide/svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import tokens from './tokens.json';
  import Expression from './Expression.svelte';
  let paused = $derived(prefersReducedMotion.current);
  const waveClip = $props.id();
  let amount = $state(55);
  const names = ['Superellipse', 'Flow', 'Expression', 'Space'];
  const prompts = [
    'Soften a corner without changing the size of an icon.',
    'Adjust the bend as each wave travels across the frame.',
    'Tap to morph between five shapes. Adjust the slider to sharpen each silhouette.',
    'Let related controls breathe as a group.',
  ];
  // Two identical wavelengths let the animation wrap without a jump.
  function wave(index: number, amount: number) {
    const bend = amount * (0.42 - index * 0.025);
    return `M 6 ${44 + index * 8} q 37 ${-bend} 74 0 t 74 0 74 0 74 0`;
  }

  function outline(power: number) {
    const curve = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / power);
    return Array.from({ length: 160 }, (_, i) => {
      const a = (i * Math.PI) / 80;
      const r = 46;
      return [80 + r * curve(Math.cos(a)), 60 + r * curve(Math.sin(a))].join(',');
    }).join(' ');
  }
</script>

<div class="grid">
  {#each names as name, i}
    <div class="sample" style:--order={i}>
      {#if i === 2}
        <Expression {amount} />
      {:else}
        <svg viewBox="0 0 160 120" aria-hidden="true">
          {#if i === 0}
            <polygon points={outline(2 + amount / 25)} fill="#9ecff9" />
          {:else if i === 1}
            <clipPath id={waveClip}><rect x="6" width="148" height="120" /></clipPath>
            <g
              clip-path={'url(#' + waveClip + ')'}
              data-paused={paused}
              stroke="#1878a4"
              stroke-width="3"
              fill="none"
            >
              {#each [0, 1, 2, 3, 4] as n}
                <path class="wave" d={wave(n, amount)} style:animation-delay={-n * 65 + 'ms'} />
              {/each}
            </g>
          {:else}
            {#each [-1, 0, 1] as n}
              <circle cx={80 + n * (26 + amount * 0.32)} cy="60" r="13" fill="#6b9b65" />
            {/each}
          {/if}
        </svg>
      {/if}
      {#if i === 1}
        <button aria-label={paused ? 'Play Flow' : 'Pause Flow'} onclick={() => (paused = !paused)}>
          {#if paused}<Play size={16} />{:else}<Pause size={16} />{/if}
        </button>
      {/if}
      <h3>{name}</h3>
      <p>{prompts[i]}</p>
    </div>
  {/each}
</div>
<label>
  Adjust the shapes <input type="range" bind:value={amount} /><output>{amount}%</output>
</label>
<details>
  <summary>Color tokens</summary>
  <div class="swatches">
    {#each Object.entries(tokens.colors) as [name, color]}
      <div><span style:background={color}></span>{name} <code>{color}</code></div>
    {/each}
  </div>
</details>

<style>
  .grid,
  .swatches {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 24px;
  }
  .sample {
    position: relative;
  }
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .sample:not(:focus-within) {
        animation: unfold ease-out both;
        animation-timeline: view();
        animation-range: entry calc(var(--order) * 6%) entry calc(62% + var(--order) * 6%);
      }
    }
  }
  @keyframes unfold {
    from {
      opacity: 0.22;
      transform: translateY(24px);
    }
  }
  .sample > button {
    position: absolute;
    right: 0;
    top: 0;
    width: 44px;
    border-radius: 50%;
    color: #185572;
  }
  .sample > button:hover {
    background: #dcebf6;
  }
  .wave {
    animation: travel 3.6s linear infinite;
  }
  [data-paused='true'] .wave {
    animation-play-state: paused;
  }
  @keyframes travel {
    from {
      transform: translateX(-148px);
    }
    to {
      transform: translateX(0);
    }
  }
  svg {
    display: block;
    background: #eef4f8;
    width: 100%;
    height: clamp(126px, 14vw, 210px);
    border-radius: 24px;
    padding: 18px;
    margin-bottom: 16px;
  }
  p {
    font-size: 15px;
    color: #445464;
    max-width: 26ch;
    margin-top: 6px;
  }
  label {
    display: grid;
    grid-template-columns: auto minmax(60px, 300px) 48px;
    gap: 20px;
    align-items: center;
    margin: 30px 0;
  }
  summary {
    cursor: pointer;
    padding: 12px 0;
  }
  .swatches {
    padding-top: 20px;
  }
  span {
    display: block;
    height: 56px;
    border-radius: 14px;
    box-shadow: 0 0 0 1px #1231 inset;
    margin-bottom: 8px;
  }
  code {
    font-size: 13px;
    margin-left: 6px;
  }
  @media (max-width: 780px) {
    .grid,
    .swatches {
      grid-template-columns: repeat(2, 1fr);
      gap: 20px 12px;
    }
    h3 {
      font-size: 20px;
    }
    label {
      gap: 8px;
      font-size: 14px;
    }
    code {
      display: block;
      margin: 0;
    }
  }
</style>
