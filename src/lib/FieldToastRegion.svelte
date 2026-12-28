<script module lang="ts">
  export const toastPositions = [
    'inline',
    'top-left',
    'top-center',
    'top-right',
    'center-left',
    'center',
    'center-right',
    'bottom-left',
    'bottom-center',
    'bottom-right',
  ] as const;
  export type ToastPosition = (typeof toastPositions)[number];
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  let { position, open, children }: { position: ToastPosition; open: boolean; children: Snippet } =
    $props();
  const popup = $derived(position !== 'inline');
  let region = $state<HTMLDivElement>();
  // The top layer keeps popups clear of scrolling or transformed ancestors.
  $effect(() => {
    if (!region || !popup) return;
    if (open) region.showPopover?.();
    else region.hidePopover?.();
  });
</script>

<div
  data-field
  bind:this={region}
  data-position={position}
  popover={popup ? 'manual' : undefined}
  class={{ popup }}
>
  {@render children()}
</div>

<style>
  .popup {
    position: fixed;
    inset: auto;
    z-index: 1000;
    margin: 0;
    padding: 0;
    border: 0;
    overflow: visible;
    background: transparent;
    width: max-content;
    max-width: calc(100vw - 32px);
  }
  .popup:empty {
    display: none;
  }
  .popup :global(.toast) {
    box-shadow: 0 6px 24px #0b253329;
  }
  [data-position^='top-'] {
    top: calc(16px + env(safe-area-inset-top));
    --dy: calc(-100% - 16px - env(safe-area-inset-top));
  }
  [data-position^='center'] {
    top: 50%;
    translate: 0 -50%;
  }
  [data-position='center-left'] {
    --dx: calc(-100% - 16px - env(safe-area-inset-left));
    --dy: 0px;
  }
  [data-position='center-right'] {
    --dx: calc(100% + 16px + env(safe-area-inset-right));
    --dy: 0px;
  }
  [data-position='center'] {
    left: 50%;
    translate: -50% -50%;
  }
  [data-position^='bottom-'] {
    bottom: calc(16px + env(safe-area-inset-bottom));
    --dy: calc(100% + 16px + env(safe-area-inset-bottom));
  }
  [data-position$='-left'] {
    left: calc(16px + env(safe-area-inset-left));
  }
  [data-position$='-right'] {
    right: calc(16px + env(safe-area-inset-right));
  }
  [data-position$='-center'] {
    left: 50%;
    translate: -50% 0;
  }
</style>
