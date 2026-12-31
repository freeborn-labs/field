<script module lang="ts">
  import type { Snippet } from 'svelte';

  export type BubbleDirection = 'incoming' | 'outgoing' | 'system';
  export type BubbleGroupPosition = 'solo' | 'first' | 'middle' | 'last';
  export type MessageDeliveryStatus = 'sending' | 'sent' | 'delivered' | 'failed';

  export interface ChatBubbleProps {
    direction: BubbleDirection;
    /** Controls corner tucking & vertical spacing in consecutive message runs (default: 'solo') */
    position?: BubbleGroupPosition;
    /** Message body text (or use children snippet for rich content) */
    body?: string;
    /** Formatted timestamp string, rendered in tabular-nums */
    timestamp?: string;
    /** Optional sender label (shown above 'solo' or 'first' incoming bubbles) */
    sender?: string;
    /** Outgoing delivery state */
    status?: MessageDeliveryStatus;
    /** Optional subtle transport/trust tag (e.g. 'Direct', 'Relayed', 'RAM-Only') */
    badge?: string;
    /** Optional callback when status === 'failed' */
    onRetry?: () => void;
    /** Optional quick copy action on hover (default: false) */
    copyable?: boolean;
    /** Optional rich content slot */
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { Check, Copy, RotateCcw } from '@lucide/svelte';

  let {
    direction,
    position = 'solo',
    body = '',
    timestamp,
    sender,
    status,
    badge,
    onRetry,
    copyable = false,
    children,
  }: ChatBubbleProps = $props();

  let copied = $state(false);
  const showSender = $derived(
    direction === 'incoming' && Boolean(sender) && (position === 'solo' || position === 'first'),
  );
  const showFooterAlways = $derived(
    position === 'solo' || position === 'last' || status === 'failed',
  );
  const grouped = $derived(position === 'first' || position === 'middle');

  async function handleCopy() {
    const text = body;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
      setTimeout(() => (copied = false), 1500);
    } catch {
      // clipboard unavailable
    }
  }
</script>

{#if direction === 'system'}
  <div data-field class="chat-system" role="status">
    {#if children}{@render children()}{:else}{body}{/if}
  </div>
{:else}
  <div
    data-field
    class={[
      'chat-row',
      direction,
      `pos-${position}`,
      { grouped, failed: status === 'failed', sending: status === 'sending' },
    ]}
  >
    {#if showSender}
      <div class="chat-sender">{sender}</div>
    {/if}

    <div class="chat-line">
      {#if copyable && direction === 'outgoing' && body}
        <button
          type="button"
          class="chat-copy"
          aria-label={copied ? 'Copied' : 'Copy message'}
          title={copied ? 'Copied' : 'Copy'}
          onclick={handleCopy}
        >
          {#if copied}
            <Check size={13} aria-hidden="true" />
          {:else}
            <Copy size={13} aria-hidden="true" />
          {/if}
        </button>
      {/if}

      <div class={['chat-bubble', direction, `pos-${position}`]}>
        <div class="chat-body">
          {#if children}{@render children()}{:else}{body}{/if}
        </div>
      </div>

      {#if copyable && direction === 'incoming' && body}
        <button
          type="button"
          class="chat-copy"
          aria-label={copied ? 'Copied' : 'Copy message'}
          title={copied ? 'Copied' : 'Copy'}
          onclick={handleCopy}
        >
          {#if copied}
            <Check size={13} aria-hidden="true" />
          {:else}
            <Copy size={13} aria-hidden="true" />
          {/if}
        </button>
      {/if}
    </div>

    {#if timestamp || badge || status === 'failed'}
      <div class={['chat-meta', { always: showFooterAlways }]}>
        {#if status === 'failed'}
          <span class="chat-failed">
            Failed
            {#if onRetry}
              ·
              <button type="button" class="chat-retry" onclick={onRetry}>
                <RotateCcw size={11} aria-hidden="true" />
                Retry
              </button>
            {/if}
          </span>
        {/if}
        {#if timestamp}
          <span class="chat-time">{timestamp}</span>
        {/if}
        {#if badge}
          <span class="chat-badge">· {badge}</span>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  .chat-system {
    width: 100%;
    text-align: center;
    font-family: var(--font-sans, inherit);
    font-size: 12px;
    color: var(--text-secondary, var(--field-secondary, #8e9196));
    padding: 6px 0;
  }

  .chat-row {
    --bubble-r: clamp(8px, var(--field-radius-card, var(--field-radius, 18px)), 20px);
    --bubble-r-tight: 5px;
    display: flex;
    flex-direction: column;
    min-width: 0;
    margin-bottom: 14px;
  }

  .chat-row.grouped {
    margin-bottom: 3px;
  }

  .chat-row.outgoing {
    align-items: flex-end;
  }

  .chat-row.incoming {
    align-items: flex-start;
  }

  .chat-row.sending .chat-bubble {
    opacity: 0.78;
  }

  .chat-sender {
    font-family: var(--font-sans, inherit);
    font-size: 11.5px;
    font-weight: 560;
    color: var(--text-secondary, var(--field-secondary));
    margin: 0 4px 3px;
  }

  .chat-line {
    display: flex;
    align-items: center;
    gap: 6px;
    max-width: min(72%, 560px);
    min-width: 0;
  }

  .chat-bubble {
    min-width: 0;
    padding: 9px 14px;
    border-radius: var(--bubble-r);
    font-family: var(--font-sans, inherit);
    font-size: 14px;
    line-height: 1.45;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .chat-bubble.outgoing {
    background: var(--accent-solid, var(--field-focus, #3b82f6));
    color: var(--on-accent, #ffffff);
  }

  .chat-bubble.incoming {
    background: var(--bg-surface-1, var(--field-surface, #1e1f20));
    color: var(--text-primary, var(--field-ink, #e3e2e6));
    border: 1px solid var(--border-subtle, var(--field-divider, #333538));
    box-shadow: inset 0 1px 0 oklch(1 0 0 / 0.04);
  }

  .chat-row.failed .chat-bubble {
    border: 1px solid var(--status-crimson, #f06e60);
  }

  /* Corner tucking on alignment side only */
  .chat-bubble.outgoing.pos-solo {
    border-bottom-right-radius: var(--bubble-r-tight);
  }
  .chat-bubble.outgoing.pos-first {
    border-bottom-right-radius: var(--bubble-r-tight);
  }
  .chat-bubble.outgoing.pos-middle {
    border-top-right-radius: var(--bubble-r-tight);
    border-bottom-right-radius: var(--bubble-r-tight);
  }
  .chat-bubble.outgoing.pos-last {
    border-top-right-radius: var(--bubble-r-tight);
  }

  .chat-bubble.incoming.pos-solo {
    border-bottom-left-radius: var(--bubble-r-tight);
  }
  .chat-bubble.incoming.pos-first {
    border-bottom-left-radius: var(--bubble-r-tight);
  }
  .chat-bubble.incoming.pos-middle {
    border-top-left-radius: var(--bubble-r-tight);
    border-bottom-left-radius: var(--bubble-r-tight);
  }
  .chat-bubble.incoming.pos-last {
    border-top-left-radius: var(--bubble-r-tight);
  }

  .chat-body :global(code) {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 13px;
    padding: 1px 5px;
    border-radius: 6px;
    background: oklch(0 0 0 / 0.16);
  }

  .chat-copy {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    min-width: 24px;
    min-height: 24px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--text-secondary, var(--field-secondary));
    opacity: 0;
    cursor: pointer;
    flex: none;
    transition:
      opacity 140ms ease,
      background-color 140ms ease,
      color 140ms ease;
  }

  .chat-row:hover .chat-copy,
  .chat-row:focus-within .chat-copy {
    opacity: 1;
  }

  .chat-copy:hover {
    background: var(--bg-surface-2, var(--field-mist));
    color: var(--text-primary, var(--field-ink));
  }

  .chat-meta {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    margin: 3px 4px 0;
    font-family: var(--font-sans, inherit);
    font-size: 11px;
    color: var(--text-secondary, var(--field-secondary));
    font-variant-numeric: tabular-nums;
    opacity: 0;
    max-height: 0;
    overflow: hidden;
    transition: opacity 140ms ease;
  }

  .chat-meta.always,
  .chat-row:hover .chat-meta,
  .chat-row:focus-within .chat-meta {
    opacity: 1;
    max-height: 24px;
  }

  .chat-failed {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--status-crimson, #f06e60);
    font-weight: 560;
  }

  .chat-retry {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    min-height: 0;
    height: auto;
    padding: 0 2px;
    border: 0;
    background: transparent;
    color: var(--status-crimson, #f06e60);
    font: inherit;
    font-weight: 600;
    text-decoration: underline;
    cursor: pointer;
  }
</style>
