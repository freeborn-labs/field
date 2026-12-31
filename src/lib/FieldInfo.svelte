<script module lang="ts">
  export type InfoPosition = 'top' | 'bottom' | 'left' | 'right';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Info } from '@lucide/svelte';
  import { curve } from './curve.js';

  let {
    text,
    label = 'More information',
    position = 'right',
    superellipse,
    children,
  }: {
    text?: string;
    label?: string;
    position?: InfoPosition;
    superellipse?: boolean | number;
    children?: Snippet;
  } = $props();

  let open = $state(false);
  const tipId = $props.id();
</script>

<span data-field class="field-info">
  <button
    type="button"
    class="field-info-trigger"
    aria-label={label}
    aria-describedby={open ? tipId : undefined}
    onpointerenter={() => (open = true)}
    onpointerleave={() => (open = false)}
    onfocus={() => (open = true)}
    onblur={() => (open = false)}
    onkeydown={(event) => {
      if (event.key === 'Escape') open = false;
    }}
  >
    <Info size={14} aria-hidden="true" />
  </button>

  {#if open}
    <span
      id={tipId}
      role="tooltip"
      class={['field-info-tip', position]}
      {...curve(superellipse, 14)}
    >
      {#if children}{@render children()}{:else}{text}{/if}
    </span>
  {/if}
</span>

<style>
  .field-info {
    position: relative;
    display: inline-flex;
    align-items: center;
    vertical-align: middle;
  }

  .field-info-trigger {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    min-height: 22px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--secondary);
    cursor: help;
  }

  .field-info-trigger:hover,
  .field-info-trigger:focus-visible {
    background: color-mix(in srgb, var(--mist) 85%, transparent);
    color: var(--ink);
  }

  .field-info-trigger:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  .field-info-tip {
    position: absolute;
    z-index: 60;
    width: max-content;
    max-width: 260px;
    padding: 8px 12px;
    border-radius: 14px;
    border: 1px solid
      color-mix(in srgb, var(--divider, var(--field-divider, #cfd4d9)) 85%, transparent);
    background: var(--mist);
    color: var(--ink);
    font-size: 12px;
    font-weight: 450;
    line-height: 1.45;
    box-shadow: 0 10px 28px rgb(0 0 0 / 28%);
    pointer-events: none;
    white-space: normal;
  }

  .field-info-tip.top {
    bottom: calc(100% + 8px);
    left: 50%;
    transform: translateX(-50%);
  }

  .field-info-tip.bottom {
    top: calc(100% + 8px);
    left: 50%;
    transform: translateX(-50%);
  }

  .field-info-tip.right {
    left: calc(100% + 8px);
    top: 50%;
    transform: translateY(-50%);
  }

  .field-info-tip.left {
    right: calc(100% + 8px);
    top: 50%;
    transform: translateY(-50%);
  }

  @media (prefers-reduced-motion: no-preference) {
    .field-info-trigger {
      transition:
        background-color 140ms ease,
        color 140ms ease;
    }

    .field-info-tip {
      animation: field-info-in 140ms cubic-bezier(0.2, 0.8, 0.25, 1);
    }

    .field-info-tip.right,
    .field-info-tip.left {
      animation-name: field-info-in-x;
    }
  }

  @keyframes field-info-in {
    from {
      opacity: 0;
      transform: translateX(-50%) translateY(3px);
    }
  }

  @keyframes field-info-in-x {
    from {
      opacity: 0;
    }
  }
</style>
