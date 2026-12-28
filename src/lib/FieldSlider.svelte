<script lang="ts">
  import { curve } from './curve.js';
  let {
    superellipse,
    label,
    value = $bindable(50),
    disabled = false,
  }: {
    label: string;
    value?: number;
    disabled?: boolean;
    superellipse?: boolean | number;
  } = $props();
</script>

<label data-field>
  <span>{label} <b aria-hidden="true" {...curve(superellipse, 16)}>{value}%</b></span>
  <input type="range" min="0" max="100" bind:value {disabled} aria-valuetext={value + '%'} />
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
  b {
    background: var(--selection);
    font-weight: 500;
    border-radius: 14px;
    padding: 4px 10px;
    font-variant-numeric: tabular-nums;
  }
</style>
