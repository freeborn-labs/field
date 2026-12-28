<script lang="ts">
  import { Shuffle } from '@lucide/svelte';

  let { amount }: { amount: number } = $props();
  import FieldMark from './FieldMark.svelte';
  import { shapes } from './shapes';
  let index = $state(0);
  let shape = $derived(shapes[index]);
</script>

<button
  type="button"
  aria-label={'Change shape, currently ' + shape.name}
  onclick={() => (index = (index + 1) % shapes.length)}
>
  <span class="figure"><FieldMark name={shape.name} {amount} /></span>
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
  .figure {
    --surface: #eef4f8;
    height: 85%;
    aspect-ratio: 1;
    transition: transform 0.35s ease;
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
    button:is(:hover, :focus-visible) .figure {
      transform: rotate(12deg) scale(1.06);
    }
    button:active .figure {
      transform: rotate(-14deg) scale(0.86);
    }
    @supports (animation-timeline: view()) {
      button {
        view-timeline-name: --bloom;
      }
      .figure {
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
