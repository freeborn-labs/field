<script lang="ts">
  import { curve } from './curve.js';
  import type { Snippet } from 'svelte';
  let {
    superellipse,
    children,
    onclick,
    disabled = false,
    variant = 'primary',
    type = 'button',
  }: {
    children: Snippet;
    onclick?: () => void;
    disabled?: boolean;
    superellipse?: boolean | number;
    variant?: 'primary' | 'quiet';
    type?: 'button' | 'submit';
  } = $props();
</script>

<button
  data-field
  {...curve(superellipse, 22)}
  class={{ quiet: variant === 'quiet' }}
  {type}
  {disabled}
  {onclick}
>
  {@render children()}
</button>

<style>
  button {
    border-radius: 100px;
    background: var(--action);
    padding: 0 22px;
    font-weight: 520;
    transition:
      transform 0.16s,
      filter 0.16s;
    gap: 16px;
  }
  button:hover {
    filter: brightness(0.93);
  }
  button:active {
    transform: scale(0.97);
  }

  .quiet {
    background: transparent;
    box-shadow: inset 0 0 0 1px currentColor;
  }
</style>
