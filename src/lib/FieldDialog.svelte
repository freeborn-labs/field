<script lang="ts">
  import type { Snippet } from 'svelte';
  import { X } from '@lucide/svelte';
  let {
    title,
    open = $bindable(false),
    children,
  }: { title: string; open?: boolean; children: Snippet } = $props();
  let dialog: HTMLDialogElement;
  const id = $props.id();
  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });
</script>

<dialog
  data-field
  aria-labelledby={id}
  bind:this={dialog}
  onclose={() => {
    if (!dialog.open) open = false;
  }}
>
  <div>
    <h3 {id}>{title}</h3>
    <button type="button" aria-label="Close dialog" onclick={() => (open = false)}>
      <X size={20} aria-hidden="true" />
    </button>
  </div>
  {@render children()}
</dialog>

<style>
  dialog {
    border: none;
    background: var(--field-surface, white);
    padding: 24px;
    border-radius: 28px;
    width: min(440px, 92vw);
    max-height: 90dvh;
    overflow: auto;
    box-shadow: 0 16px 70px #12293524;
  }
  dialog::backdrop {
    background: #10263859;
  }
  div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
  }
  h3 {
    font-size: 1.28rem;
    letter-spacing: -0.04em;
    font-weight: 550;
    margin: 0;
  }
  button {
    width: 44px;
    border-radius: 50%;
    background: var(--mist);
  }
</style>
