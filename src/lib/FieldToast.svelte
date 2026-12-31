<script lang="ts">
  import FieldToastRegion, { type ToastPosition } from './FieldToastRegion.svelte';
  import { curve } from './curve.js';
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
    superellipse,
  }: {
    message: string;
    open?: boolean;
    action?: string;
    onaction?: () => void;
    position?: ToastPosition;
    duration?: number;
    animation?: 'slide' | 'none';
    animationDuration?: number;
    superellipse?: boolean | number;
  } = $props();

  let hovered = $state(false);
  let focused = $state(false);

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

<FieldToastRegion {position} {open}>
  <div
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
        {...curve(superellipse, 20)}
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
</FieldToastRegion>

<style>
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
