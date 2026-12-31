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
  data-cover-preset={active}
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
          ? 'url(#' + filterId + ') contrast(1.18) brightness(0.76) saturate(0.84)'
          : undefined}
      style:opacity={active === 'System' ? undefined : active === light ? 1 : 0}
    ></div>
  {/each}
</div>

<style>
  .sky {
    position: relative;
    display: grid;
    width: 100%;
    isolation: isolate;
    overflow: hidden;
    background: var(--bg-canvas, var(--field-canvas, var(--field-surface, transparent)));
  }
  .sky::before,
  .sky::after {
    content: '';
    grid-area: 1 / 1;
    position: relative;
    z-index: 1;
    pointer-events: none;
  }
  /* Top-down atmospheric fade blending upper sky seamlessly into the active canvas. */
  .sky::before {
    background: linear-gradient(
      to bottom,
      var(--cover-top-color, var(--bg-canvas, var(--field-canvas, var(--field-surface)))) 0%,
      transparent 52%
    );
    opacity: var(--cover-top-opacity, light-dark(0.32, 1));
  }
  /* Feathered harsh-accent harmonization without muddying glass or grass highlights. */
  .sky::after {
    background: var(--accent-harsh, transparent);
    mix-blend-mode: soft-light;
    opacity: 0.16;
    mask-image: linear-gradient(to bottom, black 0%, rgba(0, 0, 0, 0.65) 58%, transparent 100%);
  }
  .sky[data-cover-preset='Day'] {
    --cover-top-color: var(--bg-canvas, var(--field-surface, #fbfcfd));
    --cover-top-opacity: 0.28;
  }
  .sky[data-cover-preset='Night'] {
    --cover-top-color: var(--bg-canvas, var(--field-canvas, #131314));
    --cover-top-opacity: 1;
  }
  .sky[data-cover-preset='Nothing'] {
    --cover-top-color: #000000;
    --cover-top-opacity: 1;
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
    grid-area: 1 / 1;
    background-size: cover;
    background-repeat: no-repeat;
  }
  .light[data-light='Dusk'] {
    filter: sepia(0.45) hue-rotate(305deg) saturate(1.45) contrast(1.06);
  }
  @media (prefers-reduced-motion: no-preference) {
    .light {
      transition: opacity var(--fade) cubic-bezier(0.4, 0, 0.2, 1);
    }
  }
</style>
