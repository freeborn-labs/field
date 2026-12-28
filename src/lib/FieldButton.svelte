<script lang="ts">
  import type { Snippet } from 'svelte';
  let {
    children,
    onclick,
    disabled = false,
    variant = 'primary',
    type = 'button',
  }: {
    children: Snippet;
    onclick?: () => void;
    disabled?: boolean;
    variant?: 'primary' | 'quiet';
    type?: 'button' | 'submit';
  } = $props();
</script>

<button class={['pill', { quiet: variant === 'quiet' }]} {type} {disabled} {onclick}>
  {@render children()}
</button>

<style>
  .quiet {
    background: transparent;
    box-shadow: inset 0 0 0 1px currentColor;
  }
</style>
