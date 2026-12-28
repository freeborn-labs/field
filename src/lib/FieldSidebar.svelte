<script lang="ts">
  import type { Snippet } from 'svelte';
  import { PanelLeftClose, PanelLeftOpen } from '@lucide/svelte';
  import { curve } from './curve.js';

  const id = $props.id();
  let {
    label,
    children,
    footer,
    collapsed = $bindable(false),
    width = '240px',
    superellipse,
  }: {
    label: string;
    children: Snippet;
    footer?: Snippet;
    collapsed?: boolean;
    width?: string;
    superellipse?: boolean | number;
  } = $props();
</script>

<aside
  data-field
  aria-label={label}
  class={{ collapsed }}
  style:--sidebar-width={width}
  {...curve(superellipse, 24)}
>
  <div class="heading">
    {#if !collapsed}<strong>{label}</strong>{/if}
    <button
      type="button"
      aria-label={collapsed ? 'Expand ' + label : 'Collapse ' + label}
      aria-expanded={!collapsed}
      aria-controls={id}
      onclick={() => (collapsed = !collapsed)}
    >
      {#if collapsed}<PanelLeftOpen size={20} />{:else}<PanelLeftClose size={20} />{/if}
    </button>
  </div>
  <div {id} hidden={collapsed}>
    <div class="body">{@render children()}</div>
    {#if footer}<div class="footer">{@render footer()}</div>{/if}
  </div>
</aside>

<style>
  aside {
    display: flex;
    flex-direction: column;
    width: min(100%, var(--sidebar-width));
    min-width: 0;
    border-radius: 18px;
    background: var(--mist);
    padding: 8px;
    transition: width 0.24s ease;
  }
  aside.collapsed {
    width: 60px;
  }
  .heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  strong {
    padding-inline-start: 8px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  button {
    flex: 0 0 44px;
    border-radius: 50%;
  }
  button:hover {
    background: var(--selection);
  }
  [id]:not([hidden]) {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow: auto;
    padding: 8px;
    flex: 1 1 auto;
  }
  .footer {
    border-top: 1px solid var(--field-divider, #cfd4d9);
    margin: 8px;
    padding-top: 12px;
  }
</style>
