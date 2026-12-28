<script lang="ts">
  import { curve } from './curve.js';
  let {
    name,
    size = 32,
    superellipse = false,
  }: { name: string; size?: number; superellipse?: boolean | number } = $props();
  const initials = $derived(
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => Array.from(word)[0])
      .join('')
      .toUpperCase() || '?',
  );
</script>

<span
  data-field
  role="img"
  aria-label={name.trim() || 'Unknown'}
  title={name}
  {...curve(superellipse, size / 2)}
  style:width={size + 'px'}
  style:height={size + 'px'}
  style:font-size={size * 0.38 + 'px'}
>
  {initials}
</span>

<style>
  span {
    display: inline-grid;
    place-items: center;
    border-radius: 50%;
    background: var(--field-fill, var(--field-avatar, #dfdbff));
    font-weight: 600;
    line-height: 1;
    flex-shrink: 0;
  }
</style>
