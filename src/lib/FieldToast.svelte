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
  import { X } from '@lucide/svelte';
  let {
    message,
    open = $bindable(false),
    action,
    onaction,
    position = 'inline',
    duration = 0,
    animation = 'slide',
    animationDuration = 300,
  }: {
    message: string;
    open?: boolean;
    action?: string;
    onaction?: () => void;
    position?: ToastPosition;
    duration?: number;
    animation?: 'slide' | 'none';
    animationDuration?: number;
  } = $props();

  const popup = $derived(position !== 'inline');
  let region = $state<HTMLDivElement>();
  let hovered = $state(false);
  let focused = $state(false);

  // The top layer keeps popups clear of scrolling or transformed ancestors.
  $effect(() => {
    if (!region || !popup) return;
    if (open) region.showPopover?.();
    else region.hidePopover?.();
  });

  $effect(() => {
    if (!open) {
      hovered = focused = false;
      return;
    }
    if (hovered || focused || !Number.isFinite(duration) || duration <= 0) return;
    const timer = setTimeout(() => (open = false), duration);
    return () => clearTimeout(timer);
  });
</script>

<div
  bind:this={region}
  data-field
  data-position={position}
  popover={popup ? 'manual' : undefined}
  class={{ popup }}
  role="status"
  aria-live="polite"
  aria-atomic="true"
  onpointerenter={(event) => (hovered = event.pointerType !== 'touch')}
  onpointerleave={() => (hovered = false)}
  onfocusin={() => (focused = true)}
  onfocusout={() => (focused = false)}
>
  {#if open}
    <div
      class={['toast', { slide: animation === 'slide' && animationDuration > 0 }]}
      style:--slide-time={animationDuration + 'ms'}
    >
      <span>{message}</span>
      {#if action && onaction}<button
          type="button"
          onclick={() => {
            onaction?.();
            open = false;
          }}
        >
          {action}
        </button>{/if}
      <button type="button" aria-label="Dismiss notification" onclick={() => (open = false)}>
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  {/if}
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
  .popup .toast {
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
  @media (prefers-reduced-motion: no-preference) {
    .slide {
      animation: enter var(--slide-time) cubic-bezier(0.18, 0.8, 0.22, 1);
    }
  }
  @keyframes enter {
    from {
      transform: translate(var(--dx, 0px), var(--dy, 12px));
    }
  }
  .toast {
    display: flex;
    align-items: center;
    gap: 8px;
    background: #122935;
    color: white;
    border-radius: 20px;
    padding: 4px 6px 4px 18px;
    max-width: min(90vw, 440px);
    font-size: 0.94rem;
  }
  span {
    flex: 1;
    overflow-wrap: anywhere;
  }
  button {
    min-width: 44px;
    color: #b5e2ff;
    border-radius: 14px;
  }
  button:focus-visible {
    outline-color: white;
    outline-offset: -3px;
  }
</style>
