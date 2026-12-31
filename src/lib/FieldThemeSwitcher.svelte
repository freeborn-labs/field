<script module lang="ts">
  export const fieldThemes = ['System', 'Day', 'Night', 'Nothing'] as const;
  export type FieldTheme = (typeof fieldThemes)[number];
</script>

<script lang="ts">
  import { Sun, Moon, Monitor, Square } from '@lucide/svelte';
  import FieldSegmentedToggle from './FieldSegmentedToggle.svelte';
  let {
    value = $bindable('System'),
    label = 'Theme',
    compact = false,
  }: { value?: FieldTheme; label?: string; compact?: boolean } = $props();
  const icons = { System: Monitor, Day: Sun, Night: Moon, Nothing: Square };
  const labels = {
    System: 'Follow system',
    Day: 'Day',
    Night: 'Night',
    Nothing: 'Nothing',
  };
  const shortModes: readonly FieldTheme[] = ['System', 'Day', 'Night', 'Nothing'];
  const compactItems = shortModes.map((preset) => ({
    value: preset,
    label: labels[preset],
    icon: icons[preset],
  }));
  const choices = fieldThemes.map((preset) => ({ preset, Icon: icons[preset] }));
  const selected = $derived(fieldThemes.indexOf(value));
</script>

{#if compact}
  <FieldSegmentedToggle {label} items={compactItems} bind:value />
{:else}
  <div data-field role="group" aria-label={label}>
    {#if selected >= 0}
      <span aria-hidden="true" style:transform={'translateX(' + selected * 100 + '%)'}></span>
    {/if}
    {#each choices as { preset, Icon } (preset)}
      <button type="button" aria-pressed={value === preset} onclick={() => (value = preset)}>
        <Icon size={18} aria-hidden="true" />
        {preset}
      </button>
    {/each}
  </div>
{/if}

<style>
  div {
    container-type: inline-size;
    width: 100%;
    position: relative;
    isolation: isolate;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    padding: 4px;
    background: var(--bg-surface-1, var(--mist));
    border: 1px solid var(--border-subtle, transparent);
    border-radius: 26px;
  }
  span {
    position: absolute;
    inset: 4px auto 4px 4px;
    width: calc((100% - 8px) / 4);
    border-radius: 22px;
    background: var(--bg-surface-2, var(--selection));
    border: 1px solid var(--border-strong, transparent);
    z-index: -1;
  }
  button {
    border-radius: 22px;
    color: var(--text-secondary, var(--secondary));
    font-size: 15px;
  }
  button[aria-pressed='true'] {
    color: var(--text-primary, var(--ink));
    font-weight: 600;
  }
  button:hover {
    color: var(--text-primary, var(--ink));
  }
  button:focus-visible {
    outline-offset: -3px;
  }
  @container (max-width:480px) {
    button {
      flex-direction: column;
      gap: 4px;
      min-height: 60px;
      font-size: 13px;
    }
  }
  @container (max-width: 275px) {
    button {
      font-size: 11px;
      letter-spacing: -0.04em;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    span {
      transition:
        transform 0.34s cubic-bezier(0.22, 0.8, 0.28, 1),
        background-color 0.28s,
        border-color 0.28s;
    }
    div,
    button {
      transition:
        background-color 0.28s,
        color 0.28s;
    }
  }
</style>
