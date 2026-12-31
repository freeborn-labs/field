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
  const compactItems = fieldThemes.map((preset) => ({
    value: preset,
    label: labels[preset],
    icon: icons[preset],
  }));
  const fullItems = fieldThemes.map((preset) => ({
    value: preset,
    label: preset,
    icon: icons[preset],
  }));
</script>

{#if compact}
  <FieldSegmentedToggle {label} items={compactItems} bind:value />
{:else}
  <FieldSegmentedToggle {label} items={fullItems} bind:value surface showLabels />
{/if}
