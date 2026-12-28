<script lang="ts">
  import FieldRange from './FieldRange.svelte';
  import { curve } from './curve.js';
  let {
    superellipse,
    label,
    value = $bindable(50),
    disabled = false,
    min = 0,
    max = 100,
    step = 1,
    display,
    fullWidth = false,
  }: {
    label: string;
    value?: number;
    disabled?: boolean;
    min?: number;
    max?: number;
    step?: number;
    display?: string;
    fullWidth?: boolean;
    superellipse?: boolean | number;
  } = $props();
  const text = $derived(display ?? (min === 0 && max === 100 ? value + '%' : String(value)));
</script>

<label data-field class={{ fullWidth }}>
  <span>{label} <b aria-hidden="true" {...curve(superellipse, 16)}>{text}</b></span>
  <FieldRange {label} {min} {max} {step} bind:value {disabled} display={text} />
</label>

<style>
  label {
    display: grid;
    width: min(100%, 320px);
    gap: 8px;
  }
  span {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .fullWidth {
    width: 100%;
  }
  label:has(:disabled) {
    color: var(--secondary);
  }
  label:has(:disabled) b {
    background: var(--mist);
  }
  b {
    background: var(--selection);
    font-weight: 500;
    border-radius: 14px;
    padding: 4px 10px;
    font-variant-numeric: tabular-nums;
  }
</style>
