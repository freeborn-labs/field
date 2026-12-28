<script module lang="ts">
  import { coverPresets, type CoverPreset } from './FieldCoverLight.svelte';
  export type VideoTheme = 'Sync' | CoverPreset;
  const colors = {
    Ocean: '#285777',
    Lavender: '#534b83',
    Meadow: '#266153',
    Slate: '#344557',
  };
  export function hoverPaint(color: string) {
    if (color === 'Theme') return 'var(--field-selection, #31557e)';
    return Object.hasOwn(colors, color) ? colors[color as keyof typeof colors] : color;
  }
</script>

<script lang="ts">
  let {
    theme = $bindable(),
    hoverColor = $bindable(),
    hover = true,
  }: {
    theme: VideoTheme;
    hoverColor: string;
    hover?: boolean;
  } = $props();
</script>

<div class="choices">
  <label>
    Theme
    <select aria-label="Player theme" bind:value={theme}>
      <option value="Sync">Sync</option>
      {#each coverPresets as preset}<option value={preset}>{preset}</option>{/each}
    </select>
  </label>
  <label>
    Hover color
    <select aria-label="Hover color" bind:value={hoverColor} disabled={!hover}>
      <option value="Theme">Theme</option>
      {#each Object.keys(colors) as name}<option value={name}>{name}</option>{/each}
      {#if hoverColor !== 'Theme' && !Object.hasOwn(colors, hoverColor)}<option value={hoverColor}>
          Custom
        </option>{/if}
    </select>
  </label>
</div>

<style>
  .choices {
    display: grid;
    gap: 4px 24px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 205px), 1fr));
  }
  label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    min-height: 40px;
  }
  select {
    font: inherit;
    color: inherit;
    background: var(--field-mist, #e9eff4);
    border: 0;
    border-radius: 12px;
    padding: 7px;
    max-width: 57%;
    cursor: pointer;
  }
  select:focus-visible {
    outline: 2px solid var(--field-focus, #89ccff);
    outline-offset: 1px;
  }
  select:disabled {
    opacity: 0.6;
    cursor: default;
  }
</style>
