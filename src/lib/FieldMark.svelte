<script lang="ts">
  import { shapes } from './shapes';
  let {
    name,
    amount = 55,
    active = true,
    complete = false,
    hover = false,
  }: {
    name: (typeof shapes)[number]['name'];
    amount?: number;
    active?: boolean;
    complete?: boolean;
    hover?: boolean;
  } = $props();
  const shape = $derived(shapes.find((entry) => entry.name === name)!);
  // Matching vertex counts let the browser interpolate each contour, even mid-transition.
  const contour = $derived.by(() => {
    const depth = (active ? 1 : 0.35) * shape.depth * (0.55 + amount / 125);
    return Array.from({ length: 336 }, (_, i) => {
      const a = (i / 336) * 2 * Math.PI;
      const petal = (1 + Math.cos(shape.lobes * a)) / 2;
      const r = 49 * (1 - depth * (1 - petal ** shape.power));
      return (50 + r * Math.sin(a)).toFixed(2) + '% ' + (50 - r * Math.cos(a)).toFixed(2) + '%';
    }).join(',');
  });
</script>

<span data-field class={['frame', { hover }]} aria-hidden="true">
  <span
    class="mark"
    data-shape={name}
    style:clip-path={'polygon(' + contour + ')'}
    style:rotate={(active ? shape.angle : shape.angle - 35) + 'deg'}
    style:background-color={shape.color}
  >
    {#if complete}<b>✓</b>{:else}<span style:width={(active ? shape.hole : 52) + '%'}></span>{/if}
  </span>
</span>

<style>
  .frame,
  .mark {
    display: grid;
    width: 100%;
    height: 100%;
  }
  @media (prefers-reduced-motion: no-preference) {
    .hover:hover .mark,
    :global(button:enabled:is(:hover, :focus-visible)) .hover .mark {
      transform: rotate(12deg) scale(1.06);
    }
    .hover:active .mark,
    :global(button:enabled:active) .hover .mark {
      transform: rotate(-14deg) scale(0.86);
    }
  }
  .mark {
    place-items: center;
    transition:
      clip-path 0.56s cubic-bezier(0.3, 1.35, 0.4, 1),
      rotate 0.55s ease,
      transform 0.35s ease;
  }
  .mark span {
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--surface, var(--field-surface, white));
    transition: width 0.4s ease;
  }
  b {
    color: white;
    font-size: 15px;
    rotate: -45deg;
  }
</style>
