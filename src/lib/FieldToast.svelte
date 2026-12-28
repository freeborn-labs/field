<script lang="ts">
  import { X } from '@lucide/svelte';
  let {
    message,
    open = $bindable(false),
    action,
    onaction,
  }: {
    message: string;
    open?: boolean;
    action?: string;
    onaction?: () => void;
  } = $props();
</script>

<div data-field aria-live="polite" aria-atomic="true">
  {#if open}
    <div class="toast">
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
