<script lang="ts">
  import { Sun, Sunset, Moon, Monitor } from '@lucide/svelte';
  import { fieldThemes, type FieldTheme } from './FieldCoverLight.svelte';
  let {
    value = $bindable('System'),
    label = 'Theme',
    compact = false,
  }: { value?: FieldTheme; label?: string; compact?: boolean } = $props();
  const icons = { System: Monitor, Daylight: Sun, Dusk: Sunset, Midnight: Moon };
  const labels = { System: 'Follow system', Daylight: 'Day', Dusk: 'Dusk', Midnight: 'Night' };
  const shortModes: readonly FieldTheme[] = ['Daylight', 'System', 'Midnight'];
  const modes = $derived(compact ? shortModes : fieldThemes);
  const choices = $derived(modes.map((preset) => ({ preset, Icon: icons[preset] })));
  const selected = $derived(modes.indexOf(value));
</script>

<div data-field role="group" aria-label={label} class={{ compact }}>
  {#if selected >= 0}
    <span aria-hidden="true" style:transform={'translateX(' + selected * 100 + '%)'}></span>
  {/if}
  {#each choices as { preset, Icon } (preset)}
    <button
      type="button"
      title={compact ? labels[preset] : undefined}
      aria-label={compact ? labels[preset] : undefined}
      aria-pressed={value === preset}
      onclick={() => (value = preset)}
    >
      <Icon size={18} aria-hidden="true" />
      {#if !compact}{preset}{/if}
    </button>
  {/each}
</div>

<style>
  div {
    container-type: inline-size;
    width: 100%;
    position: relative;
    isolation: isolate;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    padding: 4px;
    background: var(--mist);
    border-radius: 26px;
  }
  span {
    position: absolute;
    inset: 4px auto 4px 4px;
    width: calc((100% - 8px) / 4);
    border-radius: 22px;
    background: var(--selection);
    z-index: -1;
  }
  button {
    border-radius: 22px;
    color: var(--secondary);
    font-size: 15px;
  }
  button[aria-pressed='true'] {
    color: var(--ink);
    font-weight: 600;
  }
  button:hover {
    color: var(--ink);
  }
  button:focus-visible {
    outline-offset: -3px;
  }
  @container (max-width:480px) {
    button {
      flex-direction: column;
      gap: 4px;
      min-height: 60px;
      font-size: 13px;
    }
  }
  @container (max-width: 275px) {
    button {
      font-size: 11px;
      letter-spacing: -0.04em;
    }
  }
  .compact {
    container-type: normal;
    width: fit-content;
    grid-template-columns: repeat(3, var(--field-theme-size, 40px));
    padding: 3px;
    background: color-mix(in srgb, var(--field-surface, white) 50%, transparent);
  }
  .compact span {
    inset: 3px auto 3px 3px;
    width: calc((100% - 6px) / 3);
    background: var(--ink);
  }
  .compact button {
    min-height: var(--field-theme-size, 40px);
    color: var(--ink);
  }
  .compact button:hover:not([aria-pressed='true']) {
    background: var(--selection);
  }
  .compact button[aria-pressed='true'] {
    color: var(--field-surface, white);
  }
  .compact button:focus-visible {
    outline-offset: 1px;
  }
  @media (prefers-reduced-motion: no-preference) {
    span {
      transition:
        transform 0.34s cubic-bezier(0.22, 0.8, 0.28, 1),
        background-color 0.28s;
    }
    div,
    button {
      transition:
        background-color 0.28s,
        color 0.28s;
    }
  }
</style>
