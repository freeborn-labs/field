<script lang="ts">
  import type { Snippet } from 'svelte';
  import { curve } from './curve.js';

  let {
    label,
    active = false,
    href,
    onclick,
    disabled = false,
    icon,
    children,
    badge,
    superellipse,
  }: {
    label?: string;
    active?: boolean;
    href?: string;
    onclick?: (event: MouseEvent) => void;
    disabled?: boolean;
    icon?: Snippet;
    children?: Snippet;
    badge?: string | number | Snippet;
    superellipse?: boolean | number;
  } = $props();
</script>

{#if href !== undefined}
  <a
    data-field
    class={['field-nav-item', { active, disabled }]}
    href={disabled ? undefined : href}
    aria-current={active ? 'page' : undefined}
    aria-disabled={disabled ? 'true' : undefined}
    tabindex={disabled ? -1 : undefined}
    {onclick}
    {...curve(superellipse, 22)}
  >
    {#if icon}<span class="icon" aria-hidden="true">{@render icon()}</span>{/if}
    <span class="label">
      {#if children}{@render children()}{:else}{label}{/if}
    </span>
    {#if badge !== undefined}
      {#if typeof badge === 'function'}
        <span class="badge-slot">{@render badge()}</span>
      {:else}
        <span class="badge">{badge}</span>
      {/if}
    {/if}
  </a>
{:else}
  <button
    data-field
    type="button"
    class={['field-nav-item', { active }]}
    aria-current={active ? 'page' : undefined}
    aria-pressed={active}
    {disabled}
    {onclick}
    {...curve(superellipse, 22)}
  >
    {#if icon}<span class="icon" aria-hidden="true">{@render icon()}</span>{/if}
    <span class="label">
      {#if children}{@render children()}{:else}{label}{/if}
    </span>
    {#if badge !== undefined}
      {#if typeof badge === 'function'}
        <span class="badge-slot">{@render badge()}</span>
      {:else}
        <span class="badge">{badge}</span>
      {/if}
    {/if}
  </button>
{/if}

<style>
  .field-nav-item {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 12px;
    width: 100%;
    min-height: 44px;
    padding: 0 18px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    letter-spacing: inherit;
    text-decoration: none;
    text-align: start;
    cursor: pointer;
  }
  .field-nav-item:hover:not(.active):not(:disabled):not(.disabled) {
    background: var(--mist);
  }
  .field-nav-item.active {
    background: var(--selection);
    color: var(--ink);
    font-weight: 550;
  }
  .field-nav-item.disabled,
  .field-nav-item:disabled {
    opacity: 0.48;
    cursor: default;
  }
  .field-nav-item:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -3px;
  }
  .icon {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
  }
  .label {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .badge,
  .badge-slot {
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    margin-inline-start: auto;
  }
  .badge {
    padding: 2px 8px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--ink) 12%, transparent);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;
    font-variant-numeric: tabular-nums;
  }
  @media (prefers-reduced-motion: no-preference) {
    .field-nav-item {
      transition:
        background-color 0.2s,
        color 0.2s;
    }
  }
</style>
