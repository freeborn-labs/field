<script lang="ts">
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
  }: {
    label: string;
    value?: number;
    disabled?: boolean;
    min?: number;
    max?: number;
    step?: number;
    display?: string;
    superellipse?: boolean | number;
  } = $props();
  const text = $derived(display ?? (min === 0 && max === 100 ? value + '%' : String(value)));
  const portion = $derived(max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0);
</script>

<label data-field>
  <span>{label} <b aria-hidden="true" {...curve(superellipse, 16)}>{text}</b></span>
  <span class="rail">
    <input type="range" {min} {max} {step} bind:value {disabled} aria-valuetext={text} />
    <i aria-hidden="true" style:--portion={portion}></i>
  </span>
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
  .rail {
    position: relative;
    height: 44px;
  }
  input {
    width: 100%;
    height: 100%;
    cursor: grab;
    margin: 0;
  }
  input:active {
    cursor: grabbing;
  }
  input:disabled {
    cursor: default;
  }
  label:has(:disabled) {
    color: var(--secondary);
  }
  label:has(:disabled) b {
    background: var(--mist);
  }
  @media (forced-colors: none) {
    input {
      appearance: none;
      border: none;
      padding: 0;
      background: transparent;
      outline: none;
    }
    input::-webkit-slider-thumb {
      appearance: none;
      width: 14px;
      height: 44px;
      background: transparent;
    }
    input::-moz-range-thumb {
      width: 14px;
      height: 44px;
      background: transparent;
      border: none;
    }
    input::-moz-range-track {
      background: transparent;
    }
    i {
      pointer-events: none;
      position: absolute;
      inset-inline: 7px;
      border-radius: 6px;
      height: 6px;
      background: var(--field-slider-track, #c5d7e1);
      color: var(--focus);
    }
    i::before,
    i::after {
      content: '';
      position: absolute;
      background: currentColor;
      border-radius: inherit;
    }
    i::before {
      inset-inline-start: 0;
      width: calc(var(--portion) * 100%);
      height: 100%;
    }
    i::after {
      inset-inline-start: calc(var(--portion) * 100% - 7px);
      top: -4px;
      width: 14px;
      height: 14px;
      border-radius: 50%;
    }
    input:focus-visible + i::after {
      outline: 2px solid currentColor;
      outline-offset: 3px;
    }
    input:disabled + i {
      color: var(--secondary);
      opacity: 0.55;
    }
  }
  b {
    background: var(--selection);
    font-weight: 500;
    border-radius: 14px;
    padding: 4px 10px;
    font-variant-numeric: tabular-nums;
  }
</style>
