<script lang="ts">
  import { Sun, Sunset, Moon, Monitor } from '@lucide/svelte';
  import { fieldThemes, type FieldTheme } from './FieldCoverLight.svelte';
  let { value = $bindable('System'), label = 'Theme' }: { value?: FieldTheme; label?: string } =
    $props();
</script>

<div data-field role="group" aria-label={label}>
  <span aria-hidden="true" style:transform={'translateX(' + fieldThemes.indexOf(value) * 100 + '%)'}
  ></span>
  {#each fieldThemes as preset}
    <button type="button" aria-pressed={value === preset} onclick={() => (value = preset)}>
      {#if preset === 'System'}<Monitor
          size={18}
          aria-hidden="true"
        />{:else if preset === 'Daylight'}<Sun
          size={18}
          aria-hidden="true"
        />{:else if preset === 'Dusk'}<Sunset size={18} aria-hidden="true" />{:else}<Moon
          size={18}
          aria-hidden="true"
        />{/if}
      {preset}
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
