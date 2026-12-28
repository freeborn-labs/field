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
  import { ChevronDown } from '@lucide/svelte';
  import FieldToast from './FieldToast.svelte';
  import FieldToastRegion, { type ToastPosition } from './FieldToastRegion.svelte';

  let {
    items = $bindable([]),
    layout = 'separate',
    position = 'bottom-right',
    duration = 0,
    animation = 'slide',
    animationDuration = 300,
  }: {
    items: ToastItem[];
    layout?: 'separate' | 'folder';
    position?: ToastPosition;
    duration?: number;
    animation?: 'slide' | 'none';
    animationDuration?: number;
  } = $props();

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
      onpointerenter={(event) => (hovered = event.pointerType === 'mouse')}
      onpointerleave={() => (hovered = false)}
      onfocusin={(event) =>
        (focused = event.target instanceof HTMLElement && event.target.matches(':focus-visible'))}
      onfocusout={() => (focused = false)}
    >
      {#if folder}
        <button
          class="summary"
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
          <div class="card" hidden={folded && i > 0}>
            <FieldToast
              message={item.message}
              action={item.action}
              onaction={item.onaction}
              duration={folder && expanded ? 0 : (item.duration ?? duration)}
              {animation}
              {animationDuration}
              bind:open={
                () => true,
                (open) => {
                  if (!open) dismiss(item.id);
                }
              }
            />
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
    gap: 8px;
  }
  .stack {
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
  }
  .card {
    flex: none;
  }
  .folded .cards {
    overflow: visible;
    margin-bottom: 12px;
  }
  .folded .card:first-child {
    border-radius: 20px;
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
  @media (prefers-reduced-motion: no-preference) {
    .summary :global(svg) {
      transition: transform 180ms ease;
    }
    .cards .card {
      --dy: -10px;
      --dx: 0px;
    }
    .bottom .card {
      --dy: 10px;
    }
  }
</style>
