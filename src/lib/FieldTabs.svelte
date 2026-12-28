<script lang="ts">
  let {
    items,
    value = $bindable(),
    label,
  }: { items: string[]; value: string; label: string } = $props();
</script>

<div
  role="group"
  aria-label={label}
  style:--index={items.indexOf(value)}
  style:--count={items.length}
>
  {#each items as name}
    <button type="button" aria-pressed={value === name} onclick={() => (value = name)}>
      {name}
    </button>
  {/each}
  <svg viewBox="0 0 80 10" aria-hidden="true">
    <path
      d="M2 5 C15 0 27 0 40 5 S65 10 78 5"
      stroke="currentColor"
      stroke-width="2.5"
      fill="none"
    />
  </svg>
</div>

<style>
  div {
    display: grid;
    grid-template-columns: repeat(var(--count), 1fr);
    position: relative;
    padding-bottom: 10px;
  }
  button {
    color: #485867;
    padding: 0 12px;
  }
  [aria-pressed='true'] {
    font-weight: 600;
    color: var(--ink);
  }
  svg {
    height: 10px;
    width: calc(100% / var(--count));
    position: absolute;
    bottom: 0;
    color: var(--focus);
    transform: translateX(calc(100% * var(--index)));
    transition: transform 0.22s ease-out;
  }
  @media (max-width: 540px) {
    button {
      padding: 0 3px;
      font-size: 14px;
    }
  }
</style>
