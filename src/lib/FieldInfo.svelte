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

  <span
    id={tipId}
    role="tooltip"
    aria-hidden={!open}
    class={['field-info-tip', position, { open }]}
    {...curve(superellipse, 14)}
  >
    {#if children}{@render children()}{:else}{text}{/if}
  </span>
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
    border: 1px solid var(--border-strong, var(--divider, var(--field-border, #cfd4d9)));
    background: var(--bg-surface-2, var(--field-surface, #fff));
    color: var(--text-primary, var(--ink, var(--field-ink)));
    font-size: 12px;
    font-weight: 450;
    line-height: 1.45;
    box-shadow: 0 12px 32px rgb(0 0 0 / 42%);
    pointer-events: none;
    white-space: normal;
    opacity: 0;
    visibility: hidden;
  }

  .field-info-tip.open {
    opacity: 1;
    visibility: visible;
  }

  .field-info-tip.top {
    bottom: calc(100% + 8px);
    left: 50%;
    transform: translateX(-50%) translateY(4px);
  }
  .field-info-tip.top.open {
    transform: translateX(-50%) translateY(0);
  }

  .field-info-tip.bottom {
    top: calc(100% + 8px);
    left: 50%;
    transform: translateX(-50%) translateY(-4px);
  }
  .field-info-tip.bottom.open {
    transform: translateX(-50%) translateY(0);
  }

  .field-info-tip.right {
    left: calc(100% + 8px);
    top: 50%;
    transform: translateY(-50%) translateX(-4px);
  }
  .field-info-tip.right.open {
    transform: translateY(-50%) translateX(0);
  }

  .field-info-tip.left {
    right: calc(100% + 8px);
    top: 50%;
    transform: translateY(-50%) translateX(4px);
  }
  .field-info-tip.left.open {
    transform: translateY(-50%) translateX(0);
  }

  @media (prefers-reduced-motion: no-preference) {
    .field-info-trigger {
      transition:
        background-color 140ms ease,
        color 140ms ease;
    }

    .field-info-tip {
      transition:
        opacity 180ms cubic-bezier(0.22, 0.8, 0.28, 1),
        transform 180ms cubic-bezier(0.22, 0.8, 0.28, 1),
        visibility 180ms cubic-bezier(0.22, 0.8, 0.28, 1);
    }
  }
</style>
