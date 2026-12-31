<script module lang="ts">
  export type ToastItem = {
    id: string | number;
    message: string;
    action?: string;
    onaction?: () => void;
    duration?: number;
  };
</script>

<script lang="ts">
  import { onDestroy } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { ChevronDown } from '@lucide/svelte';
  import FieldToast from './FieldToast.svelte';
  import FieldToastRegion, { type ToastPosition } from './FieldToastRegion.svelte';
  import { curve } from './curve.js';

  let {
    items = $bindable([]),
    layout = 'separate',
    position = 'bottom-right',
    duration = 0,
    animation = 'slide',
    animationDuration = 300,
    superellipse,
  }: {
    items: ToastItem[];
    layout?: 'separate' | 'folder';
    position?: ToastPosition;
    duration?: number;
    animation?: 'slide' | 'none';
    animationDuration?: number;
    superellipse?: boolean | number;
  } = $props();

  const motion = $derived(
    animation === 'none' || prefersReducedMotion.current ? 0 : Math.max(0, animationDuration),
  );
  let leaveTimer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(leaveTimer));

  function hover(event: PointerEvent) {
    clearTimeout(leaveTimer);
    if (event.pointerType !== 'mouse') return;
    if (event.type === 'pointerenter') hovered = true;
    else if (motion && folder) leaveTimer = setTimeout(() => (hovered = false), 100);
    else hovered = false;
  }

  let hovered = $state(false);
  let focused = $state(false);
  let pinned = $state(false);
  const folder = $derived(layout === 'folder' && items.length > 1);
  const expanded = $derived(pinned || hovered || focused);
  const folded = $derived(folder && !expanded);
  const bottom = $derived(position.startsWith('bottom-'));

  $effect(() => {
    if (!folder) pinned = false;
    if (!items.length) hovered = focused = false;
  });

  function removeCard(node: HTMLElement) {
    const height = node.offsetHeight;
    return {
      duration: motion * 0.65,
      easing: cubicOut,
      css: (t: number) =>
        `height: ${height * t}px; min-height: 0; opacity: ${t}; scale: ${0.9 + t * 0.1}`,
    };
  }

  function dismiss(id: ToastItem['id']) {
    items = items.filter((item) => item.id !== id);
  }
</script>

<FieldToastRegion {position} open={items.length > 0}>
  {#if items.length}
    <div
      role="group"
      aria-label="Notifications"
      class={['stack', { folded, bottom }]}
      style:--fold-time={motion + 'ms'}
      onpointerenter={hover}
      onpointerleave={hover}
      onfocusin={(event) =>
        (focused = event.target instanceof HTMLElement && event.target.matches(':focus-visible'))}
      onfocusout={() => (focused = false)}
    >
      {#if folder}
        <button
          class="summary"
          out:removeCard
          type="button"
          aria-expanded={expanded}
          onkeydown={(event) => {
            if (event.key === 'Escape') pinned = hovered = focused = false;
          }}
          onclick={() => {
            pinned = !pinned;
            if (!pinned) hovered = focused = false;
          }}
        >
          {items.length} notifications <ChevronDown size={16} aria-hidden="true" />
        </button>
      {/if}
      <div class="cards">
        {#each items as item, i (item.id)}
          <div
            class="card"
            style:z-index={items.length - i}
            inert={folded && i > 0}
            out:removeCard
            {...curve(superellipse, 20)}
          >
            <div class="content">
              <FieldToast
                message={item.message}
                action={item.action}
                onaction={item.onaction}
                duration={folder && expanded ? 0 : (item.duration ?? duration)}
                {animation}
                {animationDuration}
                {superellipse}
                bind:open={
                  () => true,
                  (open) => {
                    if (!open) dismiss(item.id);
                  }
                }
              />
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}
</FieldToastRegion>

<style>
  .stack,
  .cards {
    display: flex;
    flex-direction: column;
  }
  .stack {
    --ease: cubic-bezier(0.22, 0.8, 0.25, 1);
    gap: 8px;
    width: min(340px, 88vw);
    max-width: 100%;
  }
  .stack.bottom,
  .bottom .cards {
    flex-direction: column-reverse;
  }
  .cards {
    max-height: min(60dvh, 480px);
    overflow-y: auto;
    overscroll-behavior: contain;
    isolation: isolate;
  }
  /* Cast one shadow outside the scrollport, away from the clipping edge. */
  .stack .cards :global(.toast) {
    box-shadow: none;
  }
  .stack .cards {
    filter: drop-shadow(0 4px 8px #0b253322);
  }
  /* Animate intrinsic row heights so wrapped messages can reverse mid-fold. */
  .card {
    flex: none;
    display: grid;
    grid-template-rows: 1fr;
    border-radius: 20px;
    transition:
      grid-template-rows var(--fold-time) var(--ease),
      margin var(--fold-time) var(--ease),
      transform var(--fold-time) var(--ease),
      box-shadow var(--fold-time) var(--ease),
      visibility var(--fold-time);
  }
  .content {
    min-height: 0;
    /* Keep the complete surface under the preceding card as its slot shrinks. */
    display: grid;
    grid-template-rows: max-content;
    align-content: end;
  }
  .bottom .content {
    align-content: start;
  }
  .card + .card {
    margin-top: 8px;
  }
  .bottom .card + .card {
    margin: 0 0 8px;
  }
  .card[inert] {
    grid-template-rows: 0fr;
    visibility: hidden;
    transform: scale(0.94);
  }
  .cards .card[inert] {
    margin: 0;
  }
  .folded .card:first-child {
    margin-bottom: 12px;
    box-shadow:
      0 10px 0 -5px #466173,
      0 20px 0 -10px #9bb4c5;
  }
  .summary {
    align-self: center;
    min-height: 36px;
    border-radius: 24px;
    padding: 0 14px;
    font-size: 14px;
    color: #122935;
    background: #e1f1fa;
  }
  .summary[aria-expanded='true'] :global(svg) {
    transform: rotate(180deg);
  }
  @keyframes arrive {
    from {
      transform: translate(var(--dx, 0px), var(--dy, 12px));
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .stack {
      animation: arrive var(--fold-time) var(--ease);
    }
    .summary :global(svg) {
      transition: transform var(--fold-time) var(--ease);
    }
    .cards .card {
      --dy: -10px;
      --dx: 0px;
    }
    .bottom .card {
      --dy: 10px;
    }
    .stack .cards .card:first-child {
      --dy: 0px;
    }
  }
</style>
