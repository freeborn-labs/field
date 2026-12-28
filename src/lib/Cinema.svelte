<script lang="ts">
  import { FieldSidebar, FieldVideo, FieldSwitch, FieldSlider, type FieldTheme } from './index';
  let { theme }: { theme: FieldTheme } = $props();
  const films = [
    {
      name: 'Cloud Drift',
      src: '/cloud-drift.webm',
      poster: '/cloud-drift.jpg',
      length: '0:16',
      sound: 'Stereo',
      description:
        'Sunlit clouds drift across a blue sky to the sound of soft bells and synth chords.',
    },
    {
      name: 'Tide',
      src: '/tide.webm',
      poster: '/tide.webp',
      length: '0:10',
      sound: 'Silent',
      description: 'Eight waves cross beneath a golden sun.',
    },
  ];
  let index = $state(0);
  const film = $derived(films[index]);
  let loop = $state(true),
    curved = $state(true),
    power = $state(4),
    collapsed = $state(false);
</script>

<div class="cinema" data-field-theme={theme}>
  <FieldSidebar label="Short films" width="min(100%, 250px)" bind:collapsed superellipse>
    {#each films as item, i}
      <button type="button" aria-pressed={index === i} onclick={() => (index = i)}>
        <img src={item.poster} alt="" />
        <span>{item.name}<small>{item.length} · {item.sound}</small></span>
      </button>
    {/each}
    {#snippet footer()}
      <div class="preferences">
        <FieldSwitch label="Loop" bind:checked={loop} />
        <FieldSwitch label="Superellipse" bind:checked={curved} />
        {#if curved}<FieldSlider
            label="Corner exponent"
            min={2}
            max={6}
            step={0.1}
            display={power.toFixed(1)}
            bind:value={power}
            fullWidth
          />{/if}
      </div>
    {/snippet}
  </FieldSidebar>
  <div class="screen">
    {#key index}
      <FieldVideo
        label={film.name}
        src={film.src}
        poster={film.poster}
        {loop}
        superellipse={curved ? power : false}
      >
        {#if index === 0}<track
            kind="captions"
            srclang="en"
            label="English"
            src="/cloud-drift.vtt"
          />{/if}
      </FieldVideo>
    {/key}
    <div class="film-details">
      <div>
        <h3>{film.name}</h3>
        <small>{film.description}</small>
      </div>
      <a href={film.src} download>Download</a>
    </div>
  </div>
</div>

<style>
  .cinema {
    display: flex;
    align-items: stretch;
    gap: 20px;
    border-radius: 24px;
    padding: clamp(10px, 2vw, 24px);
  }
  .screen {
    min-width: 0;
    flex: 1;
    align-self: center;
  }
  .film-details {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    padding: 18px 6px 6px;
  }
  h3 {
    margin: 0 0 4px;
    font-size: 24px;
  }
  a {
    font-size: 14px;
    color: var(--field-focus);
  }
  small {
    display: block;
    line-height: 1.5;
    color: var(--secondary);
  }
  button {
    gap: 10px;
    justify-content: flex-start;
    text-align: left;
    padding: 8px;
    border-radius: 16px;
  }
  button:hover,
  button[aria-pressed='true'] {
    background: var(--selection);
  }
  img {
    width: 64px;
    aspect-ratio: 1.45;
    object-fit: cover;
    border-radius: 10px;
  }
  .preferences {
    display: grid;
    gap: 4px;
    font-size: 14px;
  }
  @media (max-width: 850px) {
    .cinema {
      flex-direction: column-reverse;
    }
    .screen {
      width: 100%;
    }
    .cinema :global(aside:not(.collapsed)) {
      width: 100%;
    }
  }
</style>
