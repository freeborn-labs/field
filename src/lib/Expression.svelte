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
  <span class="figure"><FieldMark name={shape.name} {amount} hover /></span>
  <span class="shuffle"><Shuffle size={16} /></span>
</button>

<style>
  button {
    position: relative;
    width: 100%;
    height: clamp(126px, 14vw, 210px);
    background: var(--sample-surface);
    padding: 18px;
    border-radius: 24px;
    margin-bottom: 16px;
    display: flex;
  }
  .figure {
    --surface: var(--sample-surface);
    height: 85%;
    aspect-ratio: 1;
  }
  .shuffle {
    position: absolute;
    right: 0;
    top: 0;
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    color: var(--focus);
  }
  @media (prefers-reduced-motion: no-preference) {
    @supports (animation-timeline: view()) {
      button {
        view-timeline-name: --bloom;
      }
      .figure {
        animation: blossom ease-out both;
        animation-timeline: --bloom;
        animation-range: entry 0% entry 95%;
      }
    }
  }
  @keyframes blossom {
    from {
      scale: 0.54;
      rotate: -55deg;
    }
    78% {
      scale: 1.08;
    }
    to {
      scale: 1;
    }
  }
</style>
