<script lang="ts">
  import { Monitor, Moon, Pause, Play, RotateCcw, Square, Sun } from '@lucide/svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { outline } from './curve.js';
  import tokens from './tokens.json';
  import Expression from './Expression.svelte';
  import FieldInfo from './FieldInfo.svelte';
  import FieldSegmentedToggle, { type SegmentedToggleItem } from './FieldSegmentedToggle.svelte';
  import FieldSlider from './FieldSlider.svelte';
  import FieldSwitch from './FieldSwitch.svelte';
  import FreebornColorPicker from './FreebornColorPicker.svelte';
  import Strand from './Strand.svelte';
  import Stasis, { type StasisState } from './Stasis.svelte';
  import type { BaseTheme, ColorSeed, HarshIntensity } from './colorEngine.js';

  let strandTension = $state(55);
  let stasisSharpness = $state(65);
  let stasisState = $state<StasisState>('locked');

  interface Props {
    baseTheme?: BaseTheme;
    harshAccent?: ColorSeed | null;
    normalAccent?: ColorSeed | null;
    harshIntensity?: HarshIntensity;
    monoControlsOnHarsh?: boolean;
    derivedColors?: { canvas: string; card: string; border: string } | null;
    hasCustomAppearance?: boolean;
    superellipse?: boolean;
    circlify?: boolean;
    onBaseThemeChange?: (value: BaseTheme) => void;
    onHarshIntensityChange?: (value: HarshIntensity) => void;
    onMonoControlsChange?: (value: boolean) => void;
    onHarshPreview?: (seed: ColorSeed | null) => void;
    onHarshChange?: (seed: ColorSeed | null) => void;
    onNormalPreview?: (seed: ColorSeed | null) => void;
    onNormalChange?: (seed: ColorSeed | null) => void;
    onResetAppearance?: () => void;
  }

  let {
    baseTheme = 'system',
    harshAccent = null,
    normalAccent = null,
    harshIntensity = 'harsh',
    monoControlsOnHarsh = false,
    derivedColors = null,
    hasCustomAppearance = false,
    superellipse = $bindable(true),
    circlify = $bindable(false),
    onBaseThemeChange,
    onHarshIntensityChange,
    onMonoControlsChange,
    onHarshPreview,
    onHarshChange,
    onNormalPreview,
    onNormalChange,
    onResetAppearance,
  }: Props = $props();

  const baseThemeItems: readonly SegmentedToggleItem<BaseTheme>[] = [
    { value: 'system', label: 'System', icon: Monitor },
    { value: 'daylight', label: 'Day', icon: Sun },
    { value: 'night', label: 'Night', icon: Moon },
    { value: 'nothing', label: 'Nothing', icon: Square },
  ];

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
</script>

<div class="appearance-panel" role="region" aria-label="Theme and color controls">
  <div class="appearance-row">
    <div class="appearance-group">
      <span class="appearance-label">Base</span>
      <FieldSegmentedToggle
        label="Base theme"
        items={baseThemeItems}
        size={36}
        bind:value={() => baseTheme, (v) => onBaseThemeChange?.(v)}
      />
    </div>

    <div class="appearance-group appearance-toggles">
      {#if harshAccent !== null}
        <div class="intensity-pill" role="radiogroup" aria-label="Harsh intensity">
          <button
            type="button"
            role="radio"
            aria-checked={harshIntensity === 'subtle'}
            class={{ active: harshIntensity === 'subtle' }}
            onclick={() => onHarshIntensityChange?.('subtle')}
          >
            Subtle
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={harshIntensity === 'harsh'}
            class={{ active: harshIntensity === 'harsh' }}
            onclick={() => onHarshIntensityChange?.('harsh')}
          >
            Harsh
          </button>
        </div>
      {/if}
      <FieldSwitch
        label="Mono controls"
        bind:checked={() => monoControlsOnHarsh, (v) => onMonoControlsChange?.(v)}
      />
      <FieldSwitch
        label="Superellipse"
        bind:checked={
          () => superellipse,
          (v) => {
            superellipse = v;
            if (v) circlify = false;
          }
        }
      />
      <FieldSwitch
        label="Circlify"
        bind:checked={
          () => circlify,
          (v) => {
            circlify = v;
            if (v) superellipse = false;
          }
        }
      />
      {#if hasCustomAppearance}
        <button
          type="button"
          class="appearance-reset"
          onclick={() => onResetAppearance?.()}
          aria-label="Reset appearance"
          title="Reset appearance"
        >
          <RotateCcw size={15} />
          <span>Reset</span>
        </button>
      {/if}
    </div>
  </div>

  <div class="appearance-pickers">
    <div class="appearance-picker-group">
      <div class="appearance-heading">
        <span class="appearance-label">Harsh Scheme</span>
        <FieldInfo
          label="About Harsh Scheme"
          text="Tints the entire UI: canvas, cards, borders, and surfaces."
          position="right"
        />
      </div>
      <div class="appearance-picker-row">
        <FreebornColorPicker
          mode="harsh"
          label="Harsh scheme"
          value={harshAccent}
          bind:intensity={() => harshIntensity, (v) => onHarshIntensityChange?.(v)}
          onPreview={onHarshPreview}
          onChange={onHarshChange}
        />
        {#if derivedColors}
          <div class="derived-swatches" aria-label="Derived surface colors">
            <span class="derived-chip">
              <i style:background={derivedColors.canvas}></i>Canvas
            </span>
            <span class="derived-chip">
              <i style:background={derivedColors.card}></i>Card
            </span>
            <span class="derived-chip">
              <i style:background={derivedColors.border}></i>Border
            </span>
          </div>
        {/if}
      </div>
    </div>

    <div class="appearance-picker-group">
      <div class="appearance-heading">
        <span class="appearance-label">Normal Accent</span>
        <FieldInfo
          label="About Normal Accent"
          text="Colors only interactive controls: buttons, switches, and focus rings."
          position="right"
        />
      </div>
      <FreebornColorPicker
        mode="normal"
        label="Normal accent"
        value={normalAccent}
        onPreview={onNormalPreview}
        onChange={onNormalChange}
      />
    </div>
  </div>
</div>

<div class="grid">
  {#each names as name, i}
    <div class="sample" style:--order={i}>
      {#if i === 2}
        <Expression {amount} />
      {:else}
        <svg viewBox="0 0 160 120" aria-hidden="true">
          {#if i === 0}
            <polygon points={outline(2 + amount / 25, 80, 60, 46)} fill="#9ecff9" />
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
<div class="adjust">
  <FieldSlider label="Adjust the shapes" bind:value={amount} fullWidth />
</div>
<div class="kinetic-grid">
  <article class="kinetic-card">
    <div class="kinetic-head">
      <h3>Strand</h3>
      <p>Pluck and tighten interlaced filaments across the frame.</p>
    </div>
    <Strand tension={strandTension / 100} />
    <FieldSlider label="Tension" bind:value={strandTension} min={0} max={100} fullWidth />
  </article>

  <article class="kinetic-card">
    <div class="kinetic-head">
      <h3>Stasis</h3>
      <p>Crystallize sharp facets into stillness, then fracture on contact.</p>
    </div>
    <Stasis sharpness={stasisSharpness / 100} state={stasisState} />
    <div class="stasis-controls">
      <FieldSlider label="Sharpness" bind:value={stasisSharpness} min={0} max={100} fullWidth />
      <div class="stasis-states" role="group" aria-label="Crystal state">
        {#each ['locked', 'forming', 'shattered'] as s}
          <button
            type="button"
            class={['stasis-btn', { active: stasisState === s }]}
            onclick={() => (stasisState = s as StasisState)}
          >
            {s[0].toUpperCase() + s.slice(1)}
          </button>
        {/each}
      </div>
    </div>
  </article>
</div>

<details>
  <summary>Color tokens</summary>
  <div class="swatches">
    {#each Object.entries(tokens.colors) as [name, color]}
      <div><span style:background={color}></span>{name} <code>{color}</code></div>
    {/each}
  </div>
</details>

<style>
  .appearance-panel {
    display: grid;
    gap: 18px;
    padding: clamp(16px, 2.4vw, 24px);
    margin-bottom: 36px;
    border-radius: 20px;
    background: var(--bg-surface-1, var(--field-surface));
    border: 1px solid var(--border-subtle, var(--field-divider));
  }
  .appearance-row,
  .appearance-pickers {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px 24px;
  }
  .appearance-group {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }
  .appearance-toggles {
    flex-wrap: wrap;
    gap: 12px 18px;
  }
  .appearance-pickers {
    align-items: flex-start;
    padding-top: 16px;
    border-top: 1px solid var(--border-subtle, var(--field-divider));
  }
  .appearance-picker-group {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    min-width: 0;
  }
  .appearance-heading {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .appearance-label {
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary, var(--field-ink));
    white-space: nowrap;
  }
  .appearance-picker-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
  }
  .derived-swatches {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--bg-canvas, transparent);
    border: 1px solid var(--border-subtle, var(--field-divider));
  }
  .derived-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    font-weight: 500;
    color: var(--text-secondary, var(--field-secondary));
    white-space: nowrap;
  }
  .derived-chip i {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 999px;
    border: 1px solid var(--border-strong, var(--field-border));
  }
  .kinetic-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 16px;
    margin: 28px 0;
  }
  .kinetic-card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 18px;
    border-radius: 20px;
    background: var(--bg-surface-1, var(--field-surface));
    border: 1px solid var(--border-subtle, var(--field-divider));
  }
  .kinetic-head h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--text-primary, var(--field-ink));
  }
  .kinetic-head p {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--text-secondary, var(--field-secondary));
  }
  .stasis-controls {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .stasis-states {
    display: inline-flex;
    align-self: flex-start;
    gap: 4px;
    padding: 3px;
    border-radius: 999px;
    background: var(--bg-canvas, transparent);
    border: 1px solid var(--border-subtle, var(--field-divider));
  }
  .stasis-btn {
    min-height: 28px;
    padding: 0 12px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--text-secondary, var(--field-secondary));
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
  }
  .stasis-btn.active {
    background: var(--bg-surface-2, var(--field-selection));
    color: var(--text-primary, var(--field-ink));
  }
  .intensity-pill {
    display: inline-grid;
    grid-template-columns: 1fr 1fr;
    padding: 2px;
    border-radius: 999px;
    background: var(--bg-canvas, var(--field-mist));
    border: 1px solid var(--border-subtle, var(--field-divider));
  }
  .intensity-pill button {
    height: 28px;
    min-height: 28px;
    padding: 0 12px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
    color: var(--text-secondary, var(--field-secondary));
    transition:
      background-color 0.16s,
      color 0.16s;
  }
  .intensity-pill button.active {
    background: var(--text-primary, var(--field-ink));
    color: var(--bg-surface-1, var(--field-surface));
  }
  .appearance-reset {
    min-height: 32px;
    height: 32px;
    padding: 0 12px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 550;
    color: var(--text-secondary, var(--field-secondary));
    border: 1px solid var(--border-subtle, var(--field-divider));
    background: var(--bg-canvas, transparent);
    transition:
      color 0.16s,
      border-color 0.16s;
  }
  .appearance-reset:hover {
    color: var(--text-primary, var(--field-ink));
    border-color: var(--border-strong, var(--field-border));
  }
  .grid,
  .swatches {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 24px;
  }
  .sample {
    --sample-surface: light-dark(#eef4f8, var(--field-mist));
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
    color: var(--focus);
  }
  .sample > button:hover {
    background: var(--selection);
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
    background: var(--sample-surface);
    width: 100%;
    height: clamp(126px, 14vw, 210px);
    border-radius: 24px;
    padding: 18px;
    margin-bottom: 16px;
  }
  p {
    font-size: 15px;
    color: var(--secondary);
    max-width: 26ch;
    margin-top: 6px;
  }
  .adjust {
    margin: 30px 0;
  }
  summary {
    cursor: pointer;
    padding: 12px 0;
  }
  .swatches {
    padding-top: 20px;
  }
  .swatches span {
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
    code {
      display: block;
      margin: 0;
    }
  }
</style>
