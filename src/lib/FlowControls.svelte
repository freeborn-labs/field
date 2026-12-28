<script lang="ts">
  import FieldSlider from './FieldSlider.svelte';
  import FieldSwitch from './FieldSwitch.svelte';
  import FieldSelect from './FieldSelect.svelte';
  import { progressPresets, waves, type Wave, type WavePreset } from './progressFlow.js';
  let {
    before = $bindable(),
    after = $bindable(),
    matched = $bindable(),
    thickness = $bindable(),
    reverse = $bindable(),
  }: {
    before: Wave;
    after: Wave;
    matched: boolean;
    thickness: number;
    reverse: boolean;
  } = $props();
  const names = Object.keys(waves) as WavePreset[];
  const mixes = Object.keys(progressPresets) as (keyof typeof progressPresets)[];
  function preset(value: Wave) {
    return (
      names.find((key) =>
        Object.entries(waves[key]).every(([k, v]) => value[k as keyof Wave] === v),
      ) ?? 'Custom'
    );
  }
  const first = $derived(preset(before));
  const second = $derived(preset(matched ? before : after));
  const mix = $derived(
    mixes.find((key) => progressPresets[key][0] === first && progressPresets[key][1] === second) ??
      'Custom',
  );
  function apply(key: string) {
    if (key === 'Custom') return;
    const [a, b] = progressPresets[key as keyof typeof progressPresets];
    before = { ...waves[a] };
    after = { ...waves[b] };
    matched = a === b;
  }
  function change(side: 'before' | 'after', name: string) {
    if (name === 'Custom') return;
    if (side === 'before') before = { ...waves[name as WavePreset] };
    else {
      matched = name === 'Match fill';
      if (!matched) after = { ...waves[name as WavePreset] };
    }
  }
</script>

{#snippet segment(side: 'before' | 'after', label: string, value: Wave, selected: string)}
  <section aria-label={side === 'before' ? 'Before' : 'After'}>
    <div class="row">
      <strong>{side === 'before' ? 'Before · Filled' : 'After · Remaining'}</strong>
      <FieldSelect
        {label}
        items={[
          ...names,
          ...(side === 'after' ? ['Match fill'] : []),
          ...(selected === 'Custom' ? ['Custom'] : []),
        ]}
        bind:value={() => selected, (name) => change(side, name)}
      />
    </div>
    {#if side === 'after' && matched}
      <small>Follows the filled wave.</small>
      <button
        type="button"
        onclick={() => {
          after = { ...before };
          matched = false;
        }}
      >
        Edit separately
      </button>
    {:else}
      <FieldSlider
        label="Amplitude"
        fullWidth
        min={0}
        max={12}
        step={0.5}
        bind:value={value.amplitude}
        display={value.amplitude + ' px'}
      />
      <FieldSlider
        label="Wavelength"
        fullWidth
        min={20}
        max={240}
        step={2}
        disabled={!value.amplitude}
        bind:value={value.wavelength}
        display={value.wavelength + ' px'}
      />
      <FieldSlider
        label="Taper"
        fullWidth
        disabled={!value.amplitude}
        bind:value={value.taper}
        display={value.taper ? value.taper + '%' : 'Off'}
      />
    {/if}
  </section>
{/snippet}

<div class="flow-controls">
  <div class="grid">
    <div class="row">
      <strong>Full bar</strong>
      <FieldSelect
        label="Full bar"
        items={mix === 'Custom' ? [...mixes, 'Custom'] : mixes}
        bind:value={() => mix, apply}
      />
    </div>
    <FieldSwitch label="Reverse flow" bind:checked={reverse} />
    <FieldSlider
      label="Thickness"
      fullWidth
      min={2}
      max={8}
      step={0.5}
      bind:value={thickness}
      display={thickness + ' px'}
    />
  </div>
  <div class="grid">
    {@render segment('before', 'Filled track', before, first)}
    {@render segment('after', 'Remaining track', after, matched ? 'Match fill' : second)}
  </div>
</div>

<style>
  .flow-controls {
    width: 100%;
    display: grid;
    gap: 20px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: 16px 40px;
    align-items: center;
  }
  section {
    display: grid;
    gap: 12px;
    align-self: start;
    border-top: 1px solid var(--divider);
    padding-top: 16px;
    min-width: 0;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
  }
  strong {
    font-weight: 550;
  }
  small {
    color: var(--secondary);
  }
  button {
    justify-self: start;
    color: var(--focus);
    font: inherit;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .grid > :global(button[role='switch']) {
    justify-content: space-between;
    padding-inline: 0;
    width: 100%;
  }
</style>
