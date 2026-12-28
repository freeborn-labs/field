<script lang="ts">
  let {
    items,
    value = $bindable(),
    label,
  }: { items: string[]; value: string; label: string } = $props();
  let forward = $state(true);
  function choose(name: string) {
    forward = items.indexOf(name) > items.indexOf(value);
    value = name;
  }
</script>

<div
  data-field
  role="group"
  aria-label={label}
  style:--index={items.indexOf(value)}
  style:--count={items.length}
>
  {#each items as name}
    <button type="button" aria-pressed={value === name} onclick={() => choose(name)}>
      {name}
    </button>
  {/each}
  <span class="indicator" data-forward={forward} aria-hidden="true">
    <svg viewBox="0 0 80 12" preserveAspectRatio="none">
      <path
        d="M0 6 q20 -8 40 0 t40 0 40 0 40 0"
        stroke="currentColor"
        stroke-width="2.4"
        vector-effect="non-scaling-stroke"
        fill="none"
      />
    </svg>
  </span>
</div>

<style>
  div {
    display: grid;
    grid-template-columns: repeat(var(--count), 1fr);
    position: relative;
    padding-bottom: 10px;
  }
  button {
    color: var(--field-secondary, #485867);
    padding: 0 12px;
  }
  [aria-pressed='true'] {
    font-weight: 600;
    color: var(--ink);
  }
  .indicator {
    --slot: calc(100% / var(--count));
    --inset: max(6px, calc((var(--slot) - 78px) / 2));
    position: absolute;
    bottom: 0;
    left: calc(var(--index) * var(--slot) + var(--inset));
    right: calc(100% - (var(--index) + 1) * var(--slot) + var(--inset));
    color: var(--focus);
    pointer-events: none;
    transition:
      left 0.38s cubic-bezier(0.22, 0.8, 0.28, 1),
      right 0.38s cubic-bezier(0.22, 0.8, 0.28, 1);
    transition-delay: 0s, 85ms;
  }
  .indicator[data-forward='true'] {
    transition-delay: 85ms, 0s;
  }
  svg {
    display: block;
    width: 100%;
    height: 12px;
    overflow: hidden;
  }
  @media (prefers-reduced-motion: no-preference) {
    path {
      animation: ripple 2.9s linear infinite;
    }
  }
  @keyframes ripple {
    from {
      transform: translateX(-80px);
    }
    to {
      transform: translateX(0);
    }
  }
  @media (max-width: 540px) {
    button {
      padding: 0 3px;
      font-size: 14px;
    }
  }
</style>
