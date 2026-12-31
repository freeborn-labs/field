<script module lang="ts">
  export const coverPresets = ['Day', 'Night', 'Nothing'] as const;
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
  {#each coverPresets as light}
    <div
      class="light"
      data-light={light}
      style:background-image={image}
      style:background-position={position}
      style:opacity={active === 'System' ? undefined : active === light ? 1 : 0}
    ></div>
  {/each}
  <div class="grade-overlay" aria-hidden="true"></div>
  <div class="harsh-overlay" aria-hidden="true"></div>
</div>

<style>
  .sky {
    --sky-grade-bg: transparent;
    --sky-grade-blend: multiply;
    position: relative;
    display: grid;
    width: 100%;
    isolation: isolate;
    overflow: hidden;
    border: 1px solid var(--border-subtle, transparent);
    background: var(--bg-canvas, var(--field-canvas, var(--field-surface, transparent)));
  }
  .grade-overlay,
  .harsh-overlay {
    grid-area: 1 / 1;
    position: relative;
    z-index: 1;
    pointer-events: none;
  }
  .grade-overlay {
    background: var(--sky-grade-bg);
    mix-blend-mode: var(--sky-grade-blend);
  }
  /* Feathered harsh-accent harmonization without muddying glass or grass highlights. */
  .harsh-overlay {
    background: var(--accent-harsh, transparent);
    mix-blend-mode: soft-light;
    opacity: 0.18;
    mask-image: linear-gradient(to bottom, black 0%, rgba(0, 0, 0, 0.7) 58%, transparent 100%);
  }
  .sky[data-cover-preset='Night'] {
    --sky-grade-bg: oklch(0.16 0.015 250 / 0.35);
    --sky-grade-blend: multiply;
  }
  .sky[data-cover-preset='Nothing'] {
    --sky-grade-bg: linear-gradient(
      to bottom,
      oklch(0 0 0 / 0.45) 0%,
      oklch(0 0 0 / 0.25) 50%,
      oklch(0 0 0 / 0.65) 100%
    );
    --sky-grade-blend: normal;
  }
  .system .light {
    opacity: 0;
  }
  .system [data-light='Day'] {
    opacity: 1;
  }
  @media (prefers-color-scheme: dark) {
    .system {
      --sky-grade-bg: oklch(0.16 0.015 250 / 0.35);
      --sky-grade-blend: multiply;
    }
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
  .light[data-light='Day'] {
    filter: none;
  }
  .light[data-light='Night'] {
    filter: brightness(0.42) contrast(1.18) saturate(0.72);
  }
  .light[data-light='Nothing'] {
    filter: brightness(0.28) contrast(1.32) saturate(0.45);
  }
  @media (prefers-reduced-motion: no-preference) {
    .light {
      transition: opacity var(--fade) cubic-bezier(0.4, 0, 0.2, 1);
    }
  }
</style>
