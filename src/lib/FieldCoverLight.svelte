<script module lang="ts">
  export const coverPresets = ['Day', 'Dusk', 'Night', 'Nothing'] as const;
  export const fieldThemes = ['System', ...coverPresets] as const;
  export type FieldTheme = (typeof fieldThemes)[number];
  export type CoverPreset = (typeof coverPresets)[number];
  type LegacyTheme = FieldTheme | 'Daylight' | 'Midnight';
  function normalizePreset(value: LegacyTheme): FieldTheme {
    if (value === 'Daylight') return 'Day';
    if (value === 'Midnight') return 'Night';
    return value;
  }
</script>

<script lang="ts">
  import FieldMidnightFilter from './FieldMidnightFilter.svelte';
  let {
    src,
    preset = 'System',
    alt = '',
    position = 'center',
    height = 'clamp(114px, 24vw, 340px)',
    duration = 850,
  }: {
    src: string;
    preset?: LegacyTheme;
    alt?: string;
    position?: string;
    height?: string;
    duration?: number;
  } = $props();

  const id = $props.id();
  const filterId = 'midnight-tone-' + id;
  const image = $derived('url(' + JSON.stringify(src) + ')');
  const active = $derived(normalizePreset(preset));
</script>

<div
  data-field
  class={['sky', { system: active === 'System' }]}
  style:height
  role={alt ? 'img' : undefined}
  aria-label={alt || undefined}
  aria-hidden={!alt}
  style:--fade={Math.max(0, duration) + 'ms'}
>
  <FieldMidnightFilter id={filterId} />
  {#each coverPresets as light}
    <div
      class="light"
      data-light={light}
      style:background-image={image}
      style:background-position={position}
      style:filter={light === 'Night'
        ? 'url(#' + filterId + ')'
        : light === 'Nothing'
          ? 'url(#' + filterId + ') brightness(0.45) contrast(1.25)'
          : undefined}
      style:opacity={active === 'System' ? undefined : active === light ? 1 : 0}
    ></div>
  {/each}
</div>

<style>
  .sky {
    display: grid;
    width: 100%;
    isolation: isolate;
    overflow: hidden;
    background: #131314;
  }
  .system .light {
    opacity: 0;
  }
  .system [data-light='Day'] {
    opacity: 1;
  }
  @media (prefers-color-scheme: dark) {
    .system [data-light='Day'] {
      opacity: 0;
    }
    .system [data-light='Night'] {
      opacity: 1;
    }
  }
  .light {
    grid-area: 1/1;
    background-size: cover;
    background-repeat: no-repeat;
    /* Keep brightness steady as the two exposures overlap. */
    mix-blend-mode: plus-lighter;
  }
  .light[data-light='Dusk'] {
    filter: sepia(0.5) hue-rotate(305deg) saturate(1.6);
  }
  @media (prefers-reduced-motion: no-preference) {
    .light {
      transition: opacity var(--fade) cubic-bezier(0.4, 0, 0.2, 1);
    }
  }
</style>
