<script module lang="ts">
  export const coverPresets = ['Daylight', 'Dusk', 'Midnight'] as const;
  export const fieldThemes = ['System', ...coverPresets] as const;
  export type FieldTheme = (typeof fieldThemes)[number];
  export type CoverPreset = (typeof coverPresets)[number];
</script>

<script lang="ts">
  let {
    src,
    preset = 'System',
    alt = '',
    position = 'center',
    height = 'clamp(114px, 24vw, 340px)',
    duration = 850,
  }: {
    src: string;
    preset?: FieldTheme;
    alt?: string;
    position?: string;
    height?: string;
    duration?: number;
  } = $props();

  const id = $props.id();
  const filterId = 'midnight-tone-' + id;
  const image = $derived('url(' + JSON.stringify(src) + ')');
</script>

<div
  data-field
  class={['sky', { system: preset === 'System' }]}
  style:height
  role={alt ? 'img' : undefined}
  aria-label={alt || undefined}
  aria-hidden={!alt}
  style:--fade={Math.max(0, duration) + 'ms'}
>
  <!-- Map luminance to navy shadows and silver-blue highlights. -->
  <svg width="0" height="0" aria-hidden="true" style="position:absolute">
    <filter id={filterId} color-interpolation-filters="sRGB">
      <feColorMatrix type="saturate" values="0.12" />
      <feComponentTransfer>
        <feFuncR type="table" tableValues=".01 .02 .03 .045 .07 .10 .16 .25 .58" />
        <feFuncG type="table" tableValues=".025 .04 .065 .095 .14 .20 .29 .41 .70" />
        <feFuncB type="table" tableValues=".065 .095 .15 .22 .3 .39 .51 .64 .87" />
      </feComponentTransfer>
    </filter>
  </svg>
  {#each coverPresets as light}
    <div
      class="light"
      data-light={light}
      style:background-image={image}
      style:background-position={position}
      style:filter={light === 'Midnight' ? 'url(#' + filterId + ')' : undefined}
      style:opacity={preset === 'System' ? undefined : preset === light ? 1 : 0}
    ></div>
  {/each}
</div>

<style>
  .sky {
    display: grid;
    width: 100%;
    isolation: isolate;
    overflow: hidden;
  }
  .system .light {
    opacity: 0;
  }
  .system [data-light='Daylight'] {
    opacity: 1;
  }
  @media (prefers-color-scheme: dark) {
    .system [data-light='Daylight'] {
      opacity: 0;
    }
    .system [data-light='Midnight'] {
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
