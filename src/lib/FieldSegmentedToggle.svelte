<script module lang="ts">
  import type { Component } from 'svelte';

  export type SegmentedToggleItem<Value extends string = string> = {
    value: Value;
    label: string;
    icon?: Component<{ size?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>;
    disabled?: boolean;
  };
</script>

<script lang="ts" generics="T extends string = string">
  let {
    items,
    value = $bindable(),
    label,
    size,
    disabled = false,
    surface = false,
    showLabels = false,
  }: {
    items: readonly SegmentedToggleItem<T>[];
    value?: T;
    label: string;
    size?: number;
    disabled?: boolean;
    /** Show a subtle pill track background behind the toggle (default: false / transparent). */
    surface?: boolean;
    /** Render text labels alongside icons and stretch full width (default: false / icon-only). */
    showLabels?: boolean;
  } = $props();

  const selected = $derived(items.findIndex((item) => item.value === value));
  const fallbackIndex = $derived(items.findIndex((item) => !item.disabled && !disabled));
  let buttons = $state<(HTMLButtonElement | undefined)[]>([]);

  function move(from: number, step: number) {
    const count = items.length;
    if (count === 0) return;
    for (let offset = 1; offset <= count; offset++) {
      const next = (from + step * offset + count * 2) % count;
      const item = items[next];
      if (!item.disabled && !disabled) {
        value = item.value;
        buttons[next]?.focus();
        return;
      }
    }
  }

  function handleKeydown(event: KeyboardEvent, index: number) {
    if (disabled) return;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault();
        move(index, 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault();
        move(index, -1);
        break;
      case 'Home':
        event.preventDefault();
        move(-1, 1);
        break;
      case 'End':
        event.preventDefault();
        move(0, -1);
        break;
    }
  }
</script>

<div
  data-field
  role="radiogroup"
  aria-label={label}
  aria-disabled={disabled ? 'true' : undefined}
  class={['segmented-toggle', { surface, 'with-labels': showLabels }]}
  style:--count={items.length}
  style:--toggle-size={size !== undefined ? `${size}px` : undefined}
>
  {#if selected >= 0}
    <span aria-hidden="true" style:transform={'translateX(' + selected * 100 + '%)'}></span>
  {/if}
  {#each items as item, i (item.value)}
    <button
      bind:this={buttons[i]}
      type="button"
      role="radio"
      title={item.label}
      aria-label={item.label}
      aria-checked={value === item.value}
      tabindex={disabled || item.disabled
        ? -1
        : value === item.value || (selected < 0 && i === fallbackIndex)
          ? 0
          : -1}
      disabled={disabled || Boolean(item.disabled)}
      onclick={() => {
        if (!disabled && !item.disabled) value = item.value;
      }}
      onkeydown={(event) => handleKeydown(event, i)}
    >
      {#if item.icon}
        <item.icon size={18} aria-hidden="true" />
      {/if}
      {#if showLabels || !item.icon}
        {item.label}
      {/if}
    </button>
  {/each}
</div>

<style>
  .segmented-toggle {
    --item-size: var(--toggle-size, var(--field-toggle-size, var(--field-theme-size, 40px)));
    position: relative;
    isolation: isolate;
    display: grid;
    width: fit-content;
    grid-template-columns: repeat(var(--count), var(--item-size));
    padding: 3px;
    border-radius: 999px;
    background: transparent;
  }
  .segmented-toggle.surface {
    background: var(--mist, color-mix(in srgb, var(--field-surface, white) 18%, transparent));
    border: 1px solid color-mix(in srgb, var(--field-divider, transparent) 55%, transparent);
  }
  .segmented-toggle.with-labels {
    width: 100%;
    grid-template-columns: repeat(var(--count), minmax(0, 1fr));
    padding: 4px;
  }
  .segmented-toggle.with-labels span {
    inset: 4px auto 4px 4px;
    width: calc((100% - 8px) / var(--count));
  }
  .segmented-toggle.with-labels button {
    gap: 8px;
    padding: 0 12px;
    font-size: 14px;
    font-weight: 500;
  }
  .segmented-toggle.with-labels button[aria-checked='true'] {
    font-weight: 600;
  }
  span {
    position: absolute;
    inset: 3px auto 3px 3px;
    width: calc((100% - 6px) / var(--count));
    border-radius: 999px;
    background: var(--ink);
    z-index: -1;
  }
  button {
    min-height: var(--item-size);
    border-radius: 999px;
    color: var(--ink);
  }
  button:hover:not([aria-checked='true']):not(:disabled) {
    background: var(--selection);
  }
  button[aria-checked='true'] {
    color: var(--field-surface, white);
  }
  button:focus-visible {
    outline-offset: 1px;
  }
  @media (prefers-reduced-motion: no-preference) {
    span {
      transition:
        transform 0.34s cubic-bezier(0.22, 0.8, 0.28, 1),
        background-color 0.28s;
    }
    .segmented-toggle,
    button {
      transition:
        background-color 0.28s,
        color 0.28s;
    }
  }
</style>
