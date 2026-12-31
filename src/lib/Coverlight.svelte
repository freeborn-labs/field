<script module lang="ts">
  import type { Snippet } from 'svelte';

  export interface CoverlightMediaObject {
    daylight: string;
    dark: string;
    alt?: string;
    objectPosition?: string;
  }

  export interface CoverlightProps {
    variant?: 'hero' | 'banner' | 'ambient';
    media?: string | CoverlightMediaObject;
    contentAlign?: 'left' | 'right' | 'center';
    atmosphere?: 'clean' | 'balanced' | 'dramatic';
    harshTint?: 'auto' | 'none' | 'strong';
    bleedTop?: boolean;
    bleedBottom?: boolean;
    reducedEffects?: boolean;
    header?: Snippet;
    children?: Snippet;
    footer?: Snippet;
  }
</script>

<script lang="ts">
  let {
    variant = 'ambient',
    media,
    contentAlign = 'left',
    atmosphere = 'balanced',
    harshTint = 'auto',
    bleedTop = true,
    bleedBottom = true,
    reducedEffects = false,
    header,
    children,
    footer,
  }: CoverlightProps = $props();

  const isDualMedia = $derived(typeof media === 'object' && media !== null);
  const mediaAlt = $derived(typeof media === 'object' && media !== null ? (media.alt ?? '') : '');
  const objectPosition = $derived(
    typeof media === 'object' && media !== null && media.objectPosition
      ? media.objectPosition
      : 'center',
  );
  const hasMedia = $derived(Boolean(media));
</script>

<section
  data-field
  class={['coverlight', `variant-${variant}`, `align-${contentAlign}`, `atmo-${atmosphere}`]}
  data-harsh-tint={harshTint}
  data-has-media={hasMedia ? 'true' : 'false'}
  data-bleed-top={bleedTop ? 'true' : 'false'}
  data-bleed-bottom={bleedBottom ? 'true' : 'false'}
  data-reduced-effects={reducedEffects ? 'true' : undefined}
>
  <div class="coverlight-backdrop" aria-hidden={mediaAlt ? undefined : 'true'}>
    {#if isDualMedia && typeof media === 'object' && media !== null}
      <img
        class="coverlight-img layer-day"
        src={media.daylight}
        alt={mediaAlt}
        style:object-position={objectPosition}
      />
      <img
        class="coverlight-img layer-dark"
        src={media.dark}
        alt=""
        aria-hidden="true"
        style:object-position={objectPosition}
      />
    {:else if typeof media === 'string'}
      <img
        class="coverlight-img layer-single"
        src={media}
        alt=""
        style:object-position={objectPosition}
      />
    {:else}
      <div class="coverlight-ambient-glow" aria-hidden="true"></div>
    {/if}

    <div class="coverlight-grade-overlay" aria-hidden="true"></div>
    <div class="coverlight-directional-scrim" aria-hidden="true"></div>
    {#if bleedTop && variant === 'hero'}
      <div class="coverlight-bleed-top" aria-hidden="true"></div>
    {/if}
    {#if bleedBottom && variant === 'hero'}
      <div class="coverlight-bleed-bottom" aria-hidden="true"></div>
    {/if}
    {#if harshTint !== 'none'}
      <div class="coverlight-harsh-tint" aria-hidden="true"></div>
    {/if}
  </div>

  {#if header}
    <div class="coverlight-header">
      {@render header()}
    </div>
  {/if}

  {#if children}
    <div class="coverlight-body">
      {@render children()}
    </div>
  {/if}

  {#if footer}
    <div class="coverlight-footer">
      {@render footer()}
    </div>
  {/if}
</section>

<style>
  .coverlight {
    --cover-gutter: clamp(24px, 4vw, 40px);
    --cover-top-stop: 52%;
    --cover-bottom-stop: 36%;
    --cover-glow-alpha: 0.9;
    --cover-scrim-alpha: 0.48;
    --cover-harsh-opacity: 0.18;
    --cover-canvas: var(--bg-canvas, var(--field-canvas, var(--field-surface, #131314)));
    --cover-day-opacity: 1;
    --cover-dark-opacity: 0;
    --cover-single-filter: none;
    --cover-dark-filter: brightness(0.42) contrast(1.18) saturate(0.72);
    --cover-grade-bg: transparent;
    --cover-grade-blend: multiply;
    --cover-top-color: var(--cover-canvas);
    --cover-scrim-color: light-dark(
      color-mix(in oklch, var(--cover-canvas) 82%, transparent),
      oklch(0 0 0 / 0.62)
    );

    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    width: 100%;
    overflow: hidden;
    background: var(--cover-canvas);
    color: var(--text-primary, var(--field-ink));
  }

  .variant-hero {
    min-height: clamp(440px, 82dvh, 920px);
  }
  .variant-banner {
    min-height: clamp(220px, 34vw, 400px);
    border: 1px solid var(--border-subtle, transparent);
  }
  .variant-ambient {
    min-height: clamp(160px, 24vw, 320px);
    border: 1px solid var(--border-subtle, transparent);
  }

  .atmo-clean {
    --cover-top-stop: 34%;
    --cover-bottom-stop: 26%;
    --cover-glow-alpha: 0.45;
    --cover-scrim-alpha: 0.28;
  }
  .atmo-balanced {
    --cover-top-stop: 52%;
    --cover-bottom-stop: 36%;
    --cover-glow-alpha: 0.9;
    --cover-scrim-alpha: 0.48;
  }
  .atmo-dramatic {
    --cover-top-stop: 66%;
    --cover-bottom-stop: 48%;
    --cover-glow-alpha: 1;
    --cover-scrim-alpha: 0.68;
  }

  .coverlight[data-harsh-tint='none'] {
    --cover-harsh-opacity: 0;
  }
  .coverlight[data-harsh-tint='auto'] {
    --cover-harsh-opacity: 0.18;
  }
  .coverlight[data-harsh-tint='strong'] {
    --cover-harsh-opacity: 0.24;
  }

  /* Theme-aware dual-asset switching & Nothing OLED black-point boost. */
  @media (prefers-color-scheme: dark) {
    :global(
        :root:not([data-theme='daylight']):not([data-site-theme='Day']):not(
            [data-site-theme='Daylight']
          )
      )
      .coverlight {
      --cover-day-opacity: 0;
      --cover-dark-opacity: 1;
      --cover-single-filter: brightness(0.42) contrast(1.18) saturate(0.72);
      --cover-grade-bg: oklch(0.16 0.015 250 / 0.35);
      --cover-grade-blend: multiply;
    }
  }
  :global([data-theme='daylight']) .coverlight,
  :global([data-site-theme='Day']) .coverlight,
  :global([data-site-theme='Daylight']) .coverlight,
  :global([data-field-theme='Day']) .coverlight,
  :global([data-field-theme='Daylight']) .coverlight {
    --cover-day-opacity: 1;
    --cover-dark-opacity: 0;
    --cover-single-filter: none;
    --cover-grade-bg: transparent;
    --cover-grade-blend: multiply;
  }
  :global([data-theme='night']) .coverlight,
  :global([data-site-theme='Night']) .coverlight,
  :global([data-site-theme='Midnight']) .coverlight,
  :global([data-field-theme='Night']) .coverlight,
  :global([data-field-theme='Midnight']) .coverlight {
    --cover-day-opacity: 0;
    --cover-dark-opacity: 1;
    --cover-dark-filter: brightness(0.42) contrast(1.18) saturate(0.72);
    --cover-single-filter: brightness(0.42) contrast(1.18) saturate(0.72);
    --cover-grade-bg: oklch(0.16 0.015 250 / 0.35);
    --cover-grade-blend: multiply;
  }
  :global([data-theme='nothing']) .coverlight,
  :global([data-site-theme='Nothing']) .coverlight,
  :global([data-field-theme='Nothing']) .coverlight {
    --cover-day-opacity: 0;
    --cover-dark-opacity: 1;
    --cover-top-color: #000000;
    --cover-dark-filter: brightness(0.28) contrast(1.32) saturate(0.45);
    --cover-single-filter: brightness(0.28) contrast(1.32) saturate(0.45);
    --cover-grade-bg: linear-gradient(
      to bottom,
      oklch(0 0 0 / 0.45) 0%,
      oklch(0 0 0 / 0.25) 50%,
      oklch(0 0 0 / 0.65) 100%
    );
    --cover-grade-blend: normal;
  }

  .coverlight-backdrop {
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background: var(--cover-canvas);
  }

  .coverlight-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .layer-day {
    opacity: var(--cover-day-opacity);
  }
  .layer-dark {
    opacity: var(--cover-dark-opacity);
    filter: var(--cover-dark-filter);
  }
  .layer-single {
    filter: var(--cover-single-filter);
  }

  @media (prefers-reduced-motion: no-preference) {
    .layer-day,
    .layer-dark {
      transition: opacity 0.85s cubic-bezier(0.4, 0, 0.2, 1);
    }
  }

  /* Pure OKLCH ambient glow when no media is supplied. */
  .coverlight-ambient-glow {
    position: absolute;
    inset: 0;
    opacity: var(--cover-glow-alpha);
    background:
      radial-gradient(
        ellipse 80% 65% at 20% 10%,
        var(--surface-glow, transparent) 0%,
        transparent 70%
      ),
      radial-gradient(
        ellipse 65% 55% at 85% 90%,
        var(--surface-glow, transparent) 0%,
        transparent 72%
      );
  }

  .coverlight-grade-overlay {
    position: absolute;
    inset: 0;
    background: var(--cover-grade-bg);
    mix-blend-mode: var(--cover-grade-blend);
  }

  /* Directional scrim protects foreground text based on contentAlign. */
  .coverlight-directional-scrim {
    position: absolute;
    inset: 0;
    opacity: var(--cover-scrim-alpha);
  }
  .align-left .coverlight-directional-scrim {
    background: linear-gradient(to right, var(--cover-scrim-color) 0%, transparent 66%);
  }
  .align-right .coverlight-directional-scrim {
    background: linear-gradient(to left, var(--cover-scrim-color) 0%, transparent 66%);
  }
  .align-center .coverlight-directional-scrim {
    background: radial-gradient(
      ellipse 70% 60% at 50% 50%,
      var(--cover-scrim-color) 0%,
      transparent 76%
    );
  }
  .coverlight[data-has-media='false'] .coverlight-directional-scrim {
    opacity: 0;
  }

  .coverlight-bleed-top {
    position: absolute;
    inset: 0 0 auto;
    height: var(--cover-top-stop);
    opacity: var(--cover-top-opacity, light-dark(0.62, 1));
    background: linear-gradient(to bottom, var(--cover-top-color) 0%, transparent 100%);
  }
  .coverlight-bleed-bottom {
    position: absolute;
    inset: auto 0 0;
    height: var(--cover-bottom-stop);
    background: linear-gradient(
      to top,
      var(--cover-canvas) 0%,
      color-mix(in oklch, var(--cover-canvas) 55%, transparent) 42%,
      transparent 100%
    );
  }

  .coverlight-harsh-tint {
    position: absolute;
    inset: 0;
    background: var(--accent-harsh, transparent);
    mix-blend-mode: soft-light;
    opacity: var(--cover-harsh-opacity);
    mask-image: linear-gradient(to bottom, black 0%, rgba(0, 0, 0, 0.7) 58%, transparent 100%);
  }

  /* Unified horizontal gutter shared across header, body, and footer slots. */
  .coverlight-header,
  .coverlight-body,
  .coverlight-footer {
    position: relative;
    z-index: 1;
    width: 100%;
    padding-inline: var(--cover-gutter);
  }
  .coverlight-header {
    padding-top: clamp(14px, 2vw, 24px);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
  }
  .coverlight-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding-block: clamp(24px, 4vw, 56px);
  }
  .align-left .coverlight-body {
    align-items: flex-start;
    text-align: left;
  }
  .align-right .coverlight-body {
    align-items: flex-end;
    text-align: right;
  }
  .align-center .coverlight-body {
    align-items: center;
    text-align: center;
  }
  .coverlight-footer {
    padding-bottom: max(16px, clamp(16px, 2.2vw, 28px), env(safe-area-inset-bottom));
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
  }
  .coverlight[data-has-media='true'] .coverlight-footer {
    min-height: 96px;
    align-items: flex-end;
    padding-top: 36px;
    background: linear-gradient(
      to bottom,
      transparent 0%,
      light-dark(color-mix(in oklch, var(--cover-canvas) 68%, transparent), oklch(0 0 0 / 0.56))
        100%
    );
  }

  /* Low-effects fallback: disable blur, radial glow washes, and image transitions. */
  .coverlight[data-reduced-effects='true'],
  :global([data-reduced-effects='true']) .coverlight {
    background: var(--bg-surface-1, var(--cover-canvas));
  }
  .coverlight[data-reduced-effects='true'] .coverlight-ambient-glow,
  :global([data-reduced-effects='true']) .coverlight .coverlight-ambient-glow,
  .coverlight[data-reduced-effects='true'] .coverlight-harsh-tint,
  :global([data-reduced-effects='true']) .coverlight .coverlight-harsh-tint {
    display: none;
  }
  .coverlight[data-reduced-effects='true'] .coverlight-img,
  :global([data-reduced-effects='true']) .coverlight .coverlight-img {
    transition: none;
  }
  .coverlight[data-reduced-effects='true'] :global(*),
  :global([data-reduced-effects='true']) .coverlight :global(*) {
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
  @media (prefers-reduced-motion: reduce) {
    .coverlight-ambient-glow,
    .coverlight-harsh-tint {
      display: none;
    }
    .coverlight-img {
      transition: none !important;
    }
    .coverlight :global(*) {
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }
  }
</style>
