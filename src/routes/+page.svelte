<script lang="ts">
  import '@fontsource-variable/inter';
  import '@fontsource-variable/inter/wght-italic.css';
  import '../lib/field.css';
  import './site.css';
  import { ArrowDown, ArrowUpRight, Menu, X } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import {
    applyThemeToElement,
    migrateAppearanceConfig,
    resolveTheme,
    type AppearanceConfig,
    type BaseTheme,
    type ColorSeed,
    type HarshIntensity,
  } from '../lib/colorEngine';
  import Foundations from '../lib/Foundations.svelte';
  import FieldThemeSwitcher, { type FieldTheme } from '../lib/FieldThemeSwitcher.svelte';
  import Playground from '../lib/Playground.svelte';
  import Examples from '../lib/Examples.svelte';
  import tokens from '../lib/tokens.json';

  const STORAGE_KEY = 'field.site.appearance';
  const LEGACY_THEME_KEY = 'field.site.theme';

  let appearance = $state<AppearanceConfig>({
    baseTheme: 'system',
    normalAccent: null,
    harshAccent: null,
    harshIntensity: 'harsh',
    monoControlsOnHarsh: false,
  });
  let previewHarsh = $state<ColorSeed | null | undefined>(undefined);
  let previewNormal = $state<ColorSeed | null | undefined>(undefined);
  let systemDark = $state(false);
  let superellipse = $state(true);
  let circlify = $state(false);
  let hydrated = false;
  let open = $state(false);
  let trigger: HTMLButtonElement;

  const activeConfig = $derived<AppearanceConfig>({
    ...appearance,
    harshAccent: previewHarsh !== undefined ? previewHarsh : appearance.harshAccent,
    normalAccent: previewNormal !== undefined ? previewNormal : appearance.normalAccent,
  });

  const resolvedTheme = $derived(resolveTheme(activeConfig, systemDark));

  let headerTheme = $derived<FieldTheme>(
    appearance.baseTheme === 'system'
      ? 'System'
      : appearance.baseTheme === 'daylight'
        ? 'Day'
        : appearance.baseTheme === 'night'
          ? 'Night'
          : 'Nothing',
  );

  function setHeaderTheme(next: FieldTheme) {
    if (next === 'System') setBaseTheme('system');
    else if (next === 'Day') setBaseTheme('daylight');
    else if (next === 'Night') setBaseTheme('night');
    else setBaseTheme('nothing');
  }

  const hasCustomAppearance = $derived(
    appearance.baseTheme !== 'system' ||
      appearance.normalAccent !== null ||
      appearance.harshAccent !== null ||
      appearance.harshIntensity !== 'harsh' ||
      appearance.monoControlsOnHarsh,
  );

  onMount(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    systemDark = mq?.matches ?? false;
    const onMediaChange = (e: MediaQueryListEvent) => {
      systemDark = e.matches;
    };
    mq?.addEventListener('change', onMediaChange);

    try {
      const savedAppearance = localStorage.getItem(STORAGE_KEY);
      if (savedAppearance) {
        appearance = migrateAppearanceConfig(JSON.parse(savedAppearance));
      } else {
        const legacyTheme = localStorage.getItem(LEGACY_THEME_KEY);
        if (legacyTheme) {
          appearance = migrateAppearanceConfig(legacyTheme);
        }
      }
    } catch {
      // Keep defaults when storage is unavailable or malformed.
    }

    hydrated = true;

    return () => mq?.removeEventListener('change', onMediaChange);
  });

  $effect(() => {
    const root = document.documentElement;
    applyThemeToElement(root, resolvedTheme);

    if (activeConfig.baseTheme === 'system') {
      delete root.dataset.siteTheme;
    } else if (activeConfig.baseTheme === 'daylight') {
      root.dataset.siteTheme = 'Day';
    } else if (activeConfig.baseTheme === 'night') {
      root.dataset.siteTheme = 'Night';
    } else {
      root.dataset.siteTheme = 'Nothing';
    }
  });

  $effect(() => {
    const root = document.documentElement;
    root.dataset.superellipse = superellipse ? 'on' : 'off';
    root.dataset.circlify = circlify ? 'on' : 'off';
  });

  function persistAppearance(next: AppearanceConfig) {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      if (next.baseTheme === 'system') localStorage.removeItem(LEGACY_THEME_KEY);
      else if (next.baseTheme === 'daylight') localStorage.setItem(LEGACY_THEME_KEY, 'Day');
      else if (next.baseTheme === 'night') localStorage.setItem(LEGACY_THEME_KEY, 'Night');
      else localStorage.setItem(LEGACY_THEME_KEY, 'Nothing');
    } catch {
      // Keep the selection for this page when storage is unavailable.
    }
  }

  function setBaseTheme(value: BaseTheme) {
    appearance = { ...appearance, baseTheme: value };
    persistAppearance(appearance);
  }

  function setIntensity(value: HarshIntensity) {
    appearance = { ...appearance, harshIntensity: value };
    persistAppearance(appearance);
  }

  function setMonoControls(value: boolean) {
    appearance = { ...appearance, monoControlsOnHarsh: value };
    persistAppearance(appearance);
  }

  function commitHarsh(seed: ColorSeed | null) {
    previewHarsh = undefined;
    appearance = { ...appearance, harshAccent: seed };
    persistAppearance(appearance);
  }

  function commitNormal(seed: ColorSeed | null) {
    previewNormal = undefined;
    appearance = { ...appearance, normalAccent: seed };
    persistAppearance(appearance);
  }

  function resetAppearance() {
    previewHarsh = undefined;
    previewNormal = undefined;
    appearance = {
      baseTheme: 'system',
      normalAccent: null,
      harshAccent: null,
      harshIntensity: 'harsh',
      monoControlsOnHarsh: false,
    };
    persistAppearance(appearance);
  }

  const colors = Object.entries(tokens.colors)
    .filter(([name]) => ['wave', 'high', 'medium', 'low'].includes(name))
    .map(([name, value]) => '--' + name + ':' + value)
    .join(';');
  const repo = 'https://github.com/freeborn-labs/field';
</script>

<svelte:head>
  <meta name="color-scheme" content="light dark" />
  <title>Freeborn Field — Design system</title><meta
    name="description"
    content="Explore Freeborn Field through interactive shapes, Svelte components and working interface examples."
  />
</svelte:head>
<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && open) {
      open = false;
      trigger.focus();
    }
  }}
/>
<div class="site" style={colors}>
  <section id="top" class="hero">
    <img class="hero-bg" src="/meadow.webp" alt="" />
    <div class="hero-scrim" aria-hidden="true"></div>
    <header>
      <a href="#top" class="brand" onclick={() => (open = false)}>
        <img src="/field.svg" alt="" width="39" />Freeborn Field
      </a>
      <button
        class="menu"
        bind:this={trigger}
        aria-expanded={open}
        aria-controls="links"
        aria-label="Menu"
        onclick={() => (open = !open)}
      >
        {#if open}<X />{:else}<Menu />{/if}
      </button>
      <nav id="links" class={{ open }}>
        {#each ['Foundations', 'Components', 'Examples'] as name}
          <a href={'#' + name.toLowerCase()} onclick={() => (open = false)}>{name}</a>
        {/each}
        <a href={repo}>GitHub <ArrowUpRight size={17} /></a>
        <div class="nav-theme-wrap">
          <FieldThemeSwitcher
            compact
            label="Theme"
            bind:value={() => headerTheme, setHeaderTheme}
          />
        </div>
      </nav>
    </header>

    <div class="intro">
      <h1>Field</h1>
      <p>The design system for Freeborn Labs.</p>
      <a class="pill dark" href="#components">Explore components <ArrowDown size={18} /></a>
    </div>

    <div class="caption">
      <span>Freedom is our <em>nature.</em></span><a href="#foundations">
        Foundations <ArrowDown size={16} />
      </a>
    </div>
  </section>

  <main>
    <section id="foundations">
      <h2>Foundations</h2>
      <Foundations
        baseTheme={appearance.baseTheme}
        harshAccent={appearance.harshAccent}
        normalAccent={appearance.normalAccent}
        harshIntensity={appearance.harshIntensity}
        monoControlsOnHarsh={appearance.monoControlsOnHarsh}
        derivedColors={activeConfig.harshAccent
          ? {
              canvas: resolvedTheme.hex['bg-canvas'],
              card: resolvedTheme.hex['bg-surface-1'],
              border: resolvedTheme.hex['border-strong'],
            }
          : null}
        {hasCustomAppearance}
        bind:superellipse
        bind:circlify
        onBaseThemeChange={setBaseTheme}
        onHarshIntensityChange={setIntensity}
        onMonoControlsChange={setMonoControls}
        onHarshPreview={(seed) => (previewHarsh = seed)}
        onHarshChange={commitHarsh}
        onNormalPreview={(seed) => (previewNormal = seed)}
        onNormalChange={commitNormal}
        onResetAppearance={resetAppearance}
      />
    </section>
    <section id="components">
      <h2>Components</h2>
      <Playground />
    </section>
    <section id="examples">
      <h2>Examples</h2>
      <Examples />
    </section>
  </main>
  <footer>
    <a class="brand" href="#top"><img src="/field.svg" alt="" width="34" />Freeborn Field</a><a
      href={repo}
    >
      Source on GitHub ↗
    </a>
  </footer>
</div>
