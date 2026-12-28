<script lang="ts">
  import { curve, toggleCurve, type ToggleCurve } from './curve.js';
  import { Check } from '@lucide/svelte';
  let {
    superellipse,
    label,
    items,
    value = $bindable([]),
    disabled = false,
  }: {
    label: string;
    items: string[];
    value?: string[];
    disabled?: boolean;
    superellipse?: ToggleCurve;
  } = $props();
</script>

<div data-field role="group" aria-label={label}>
  {#each items as item}
    <button
      {...curve(toggleCurve(superellipse, value.includes(item)), 22)}
      type="button"
      {disabled}
      aria-pressed={value.includes(item)}
      onclick={() =>
        (value = value.includes(item) ? value.filter((v) => v !== item) : [...value, item])}
    >
      {#if value.includes(item)}<Check size={16} aria-hidden="true" />{/if}{item}
    </button>
  {/each}
</div>

<style>
  div {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }
  button {
    background: var(--mist);
    border-radius: 24px;
    padding: 0 18px;
    transition:
      background 0.2s,
      border-radius 0.2s;
  }
  button[aria-pressed='true'] {
    background: var(--selection);
    border-radius: 14px;
    padding: 0 12px;
    gap: 5px;
  }
</style>
