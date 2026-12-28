<script lang="ts">
  import { curve } from './curve.js';
  import { Check } from '@lucide/svelte';
  let {
    superellipse,
    label,
    checked = $bindable(false),
    disabled = false,
  }: {
    label: string;
    checked?: boolean;
    disabled?: boolean;
    superellipse?: boolean | number;
  } = $props();
</script>

<label data-field>
  <input type="checkbox" bind:checked {disabled} />
  <span {...curve(superellipse, 12)}><Check aria-hidden="true" size={17} strokeWidth={3} /></span>
  {label}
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
    border: 2px solid #65727e;
    border-radius: 8px;
    color: transparent;
    transition:
      background 0.18s,
      border-radius 0.18s;
  }
  input:checked + span {
    background: var(--focus);
    border-color: var(--focus);
    color: white;
    border-radius: 50%;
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
