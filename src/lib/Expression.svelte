<script lang="ts">
  import { Shuffle } from '@lucide/svelte';

  let { amount }: { amount: number } = $props();
  const shapes = [
    {
      name: 'Bloom',
      lobes: 6,
      depth: 0.46,
      power: 0.62,
      angle: 0,
      colors: '#c2afff, #8656e8',
      hole: 16,
    },
    {
      name: 'Glint',
      lobes: 4,
      depth: 0.66,
      power: 3,
      angle: 0,
      colors: '#ffb575, #fa5b65',
      hole: 0,
    },
    {
      name: 'Sunburst',
      lobes: 14,
      depth: 0.29,
      power: 1,
      angle: 0,
      colors: '#ffdf64, #ff912e',
      hole: 26,
    },
    {
      name: 'Clover',
      lobes: 4,
      depth: 0.57,
      power: 0.48,
      angle: 45,
      colors: '#9adba2, #129679',
      hole: 0,
    },
    {
      name: 'Orbit',
      lobes: 3,
      depth: 0.42,
      power: 0.8,
      angle: 0,
      colors: '#7adffe, #4776e8',
      hole: 33,
    },
  ];
  let index = $state(0);
  let shape = $derived(shapes[index]);

  // Matching vertex counts let the browser interpolate each contour, even mid-transition.
  const contour = $derived.by(() => {
    const depth = shape.depth * (0.55 + amount / 125);
    return Array.from({ length: 336 }, (_, i) => {
      const a = (i / 336) * 2 * Math.PI;
      const petal = (1 + Math.cos(shape.lobes * a)) / 2;
      const r = 49 * (1 - depth * (1 - petal ** shape.power));
      return (50 + r * Math.sin(a)).toFixed(2) + '% ' + (50 - r * Math.cos(a)).toFixed(2) + '%';
    }).join(',');
  });
</script>

<button
  type="button"
  aria-label={'Change shape, currently ' + shape.name}
  onclick={() => (index = (index + 1) % shapes.length)}
>
  <span
    class="mark"
    style:clip-path={'polygon(' + contour + ')'}
    style:rotate={shape.angle + 'deg'}
    style:background-image={'linear-gradient(145deg,' + shape.colors + ')'}
  >
    <span style:width={shape.hole + '%'}></span>
  </span>
  <span class="shuffle"><Shuffle size={16} /></span>
</button>

<style>
  button {
    position: relative;
    width: 100%;
    height: clamp(126px, 14vw, 210px);
    background: #eef4f8;
    padding: 18px;
    border-radius: 24px;
    margin-bottom: 16px;
    display: flex;
  }
  .mark {
    display: grid;
    place-items: center;
    height: 85%;
    aspect-ratio: 1;
    transition:
      clip-path 0.56s cubic-bezier(0.3, 1.48, 0.4, 1),
      rotate 0.55s ease,
      transform 0.35s ease;
  }
  .mark span {
    aspect-ratio: 1;
    border-radius: 50%;
    background: #eef4f8;
    transition: width 0.4s ease;
  }
  .shuffle {
    position: absolute;
    right: 0;
    top: 0;
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    color: #185572;
  }
  @media (prefers-reduced-motion: no-preference) {
    button:is(:hover, :focus-visible) .mark {
      transform: rotate(12deg) scale(1.06);
    }
    button:active .mark {
      transform: rotate(-14deg) scale(0.86);
    }
    @supports (animation-timeline: view()) {
      button {
        view-timeline-name: --bloom;
      }
      .mark {
        animation: blossom ease-out backwards;
        animation-timeline: --bloom;
        animation-range: entry 0% entry 95%;
      }
    }
  }
  @keyframes blossom {
    from {
      scale: 0.54;
      transform: rotate(-55deg);
    }
    78% {
      scale: 1.08;
    }
    to {
      scale: 1;
    }
  }
</style>
