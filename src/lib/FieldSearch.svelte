<script lang="ts">
  import { Search, X } from '@lucide/svelte';
  let {
    label,
    value = $bindable(''),
    disabled = false,
  }: { label: string; value?: string; disabled?: boolean } = $props();
  let input: HTMLInputElement;
</script>

<div data-field>
  <Search size={18} aria-hidden="true" />
  <input
    bind:this={input}
    type="search"
    {disabled}
    aria-label={label}
    placeholder={label}
    bind:value
  />
  {#if value}<button
      type="button"
      aria-label="Clear search"
      {disabled}
      onclick={() => {
        value = '';
        input.focus();
      }}
    >
      <X size={16} aria-hidden="true" />
    </button>{/if}
</div>

<style>
  div {
    display: flex;
    align-items: center;
    background: var(--mist);
    gap: 10px;
    padding-left: 16px;
    border-radius: 24px;
    min-height: 44px;
    width: min(100%, 340px);
  }
  input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: none;
    padding: 0 12px 0 0;
    height: 44px;
  }
  input::placeholder {
    color: var(--secondary);
  }
  input::-webkit-search-cancel-button {
    appearance: none;
  }
  div:focus-within {
    outline: 3px solid var(--focus);
    outline-offset: 3px;
  }
  input:focus-visible {
    outline: none;
  }
  div:has(:disabled) {
    opacity: 0.5;
  }
  button {
    width: 44px;
    border-radius: 50%;
  }
</style>
