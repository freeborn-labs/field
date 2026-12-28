<script lang="ts">
  import { curve, toggleCurve, type ToggleCurve } from './curve.js';
  import { Check } from '@lucide/svelte';
  let {
    superellipse,
    label,
    variant = 'default',
    hideLabel = false,
    checked = $bindable(false),
    disabled = false,
  }: {
    label: string;
    variant?: 'default' | 'circle';
    hideLabel?: boolean;
    checked?: boolean;
    disabled?: boolean;
    superellipse?: ToggleCurve;
  } = $props();
</script>

<label data-field class={{ circle: variant === 'circle' }}>
  <input type="checkbox" aria-label={hideLabel ? label : undefined} bind:checked {disabled} />
  <span {...curve(variant === 'circle' ? false : toggleCurve(superellipse, checked), 12)}>
    <Check aria-hidden="true" size={17} strokeWidth={3} />
  </span>
  {#if !hideLabel}{label}{/if}
</label>

<style>
  label {
    position: relative;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 44px;
    cursor: pointer;
  }
  input {
    position: absolute;
    opacity: 0;
    width: 24px;
    height: 24px;
    margin: 0;
    cursor: inherit;
  }
  span {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border: 2px solid var(--field-track, #65727e);
    border-radius: 8px;
    color: transparent;
    transition:
      background 0.18s,
      border-radius 0.18s;
  }
  input:checked + span {
    background: var(--focus);
    border-color: var(--focus);
    color: var(--field-contrast, white);
    border-radius: 50%;
  }
  .circle span {
    border-radius: 50%;
    border-color: var(--field-ring, var(--focus));
    width: 20px;
    height: 20px;
  }
  .circle input:checked + span {
    box-shadow: inset 0 0 0 3px var(--field-surface, white);
    color: transparent;
  }
  input:focus-visible + span {
    outline: 3px solid var(--focus);
    outline-offset: 4px;
  }
  label:has(:disabled) {
    opacity: 0.48;
    cursor: default;
  }
  @media (forced-colors: active) {
    input {
      opacity: 1;
    }
    span {
      visibility: hidden;
    }
  }
</style>
