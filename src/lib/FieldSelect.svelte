<script lang="ts" generics="T extends string">
  import { ChevronDown } from '@lucide/svelte';
  let {
    label,
    items,
    value = $bindable(),
    disabled = false,
  }: {
    label: string;
    items: readonly T[];
    value: T;
    disabled?: boolean;
  } = $props();
</script>

<span data-field>
  <select aria-label={label} bind:value {disabled}>
    {#each items as item}<option value={item}>{item}</option>{/each}
  </select>
  <ChevronDown size={16} aria-hidden="true" />
</span>

<style>
  span {
    position: relative;
    display: inline-flex;
    max-width: 100%;
    align-items: center;
  }
  select {
    appearance: none;
    font: inherit;
    letter-spacing: inherit;
    color: inherit;
    min-height: 44px;
    width: 100%;
    border: 1px solid var(--field-border, #8998a6);
    border-radius: 14px;
    padding: 8px 38px 8px 14px;
    background: var(--field-surface, white);
    cursor: pointer;
  }
  select:disabled {
    opacity: 0.5;
    cursor: default;
  }
  span :global(svg) {
    position: absolute;
    right: 12px;
    pointer-events: none;
  }
</style>
