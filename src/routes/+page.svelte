<script lang="ts">
  import '@fontsource-variable/inter';
  import '@fontsource-variable/inter/wght-italic.css';
  import '../lib/field.css';
  import './site.css';
  import {
    ArrowDown,
    ArrowUpRight,
    Menu,
    Monitor,
    Moon,
    RotateCcw,
    Square,
    Sun,
    X,
  } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import Coverlight from '../lib/Coverlight.svelte';
  import FieldSegmentedToggle, {
    type SegmentedToggleItem,
  } from '../lib/FieldSegmentedToggle.svelte';
  import FieldSwitch from '../lib/FieldSwitch.svelte';
  import FreebornColorPicker from '../lib/FreebornColorPicker.svelte';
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
  import Playground from '../lib/Playground.svelte';
  import Examples from '../lib/Examples.svelte';
  import tokens from '../lib/tokens.json';

  const STORAGE_KEY = 'field.site.appearance';
  const LEGACY_THEME_KEY = 'field.site.theme';

  const baseThemeItems: readonly SegmentedToggleItem<BaseTheme>[] = [
    { value: 'system', label: 'System', icon: Monitor },
    { value: 'daylight', label: 'Day', icon: Sun },
    { value: 'night', label: 'Night', icon: Moon },
    { value: 'nothing', label: 'Nothing', icon: Square },
  ];

  const intensityItems: readonly SegmentedToggleItem<HarshIntensity>[] = [
    { value: 'subtle', label: 'Subtle' },
    { value: 'harsh', label: 'Harsh' },
  ];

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
  <div id="top" class="hero-shell">
    <Coverlight
      variant="hero"
      media={{
        daylight: '/meadow.webp',
        dark: '/meadow.webp',
        alt: '',
        objectPosition: 'right 78%',
      }}
      atmosphere="balanced"
      harshTint="auto"
      bleedTop
      bleedBottom
    >
      {#snippet header()}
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
          </nav>
          <div class="site-theme">
            <FieldSegmentedToggle
              label="Site appearance"
              items={baseThemeItems}
              bind:value={() => appearance.baseTheme, setBaseTheme}
            />
          </div>
        </header>
      {/snippet}

      <div class="intro">
        <h1>Field</h1>
        <p>The design system for Freeborn Labs.</p>
        <a class="pill dark" href="#components">Explore components <ArrowDown size={18} /></a>
      </div>

      {#snippet footer()}
        <div class="caption">
          <span>Freedom is our <em>nature.</em></span><a href="#foundations">
            Foundations <ArrowDown size={16} />
          </a>
        </div>
      {/snippet}
    </Coverlight>
  </div>

  <div class="appearance-strip" role="region" aria-label="Live appearance controls">
    <div class="appearance-inner">
      <div class="appearance-group">
        <span class="appearance-label">Base</span>
        <div class="appearance-base">
          <FieldSegmentedToggle
            label="Base theme"
            items={baseThemeItems}
            size={36}
            bind:value={() => appearance.baseTheme, setBaseTheme}
          />
        </div>
      </div>

      <div class="appearance-group appearance-picker-group">
        <div class="appearance-heading">
          <span class="appearance-label">Harsh Scheme</span>
          <span class="appearance-desc">
            Tints the entire UI: canvas, cards, borders, and cover.
          </span>
        </div>
        <div class="appearance-picker-row">
          <FreebornColorPicker
            mode="harsh"
            label="Harsh scheme"
            value={appearance.harshAccent}
            bind:intensity={() => appearance.harshIntensity, setIntensity}
            onPreview={(seed) => (previewHarsh = seed)}
            onChange={commitHarsh}
          />
          {#if activeConfig.harshAccent}
            <div class="derived-swatches" aria-label="Derived surface colors">
              <span class="derived-chip">
                <i style:background={resolvedTheme.hex['bg-canvas']}></i>Canvas
              </span>
              <span class="derived-chip">
                <i style:background={resolvedTheme.hex['bg-surface-1']}></i>Card
              </span>
              <span class="derived-chip">
                <i style:background={resolvedTheme.hex['border-strong']}></i>Border
              </span>
            </div>
          {/if}
        </div>
      </div>

      <div class="appearance-group appearance-picker-group">
        <div class="appearance-heading">
          <span class="appearance-label">Normal Accent</span>
          <span class="appearance-desc">
            Colors only interactive controls: buttons, switches, and focus rings.
          </span>
        </div>
        <FreebornColorPicker
          mode="normal"
          label="Normal accent"
          value={appearance.normalAccent}
          onPreview={(seed) => (previewNormal = seed)}
          onChange={commitNormal}
        />
      </div>

      <div class="appearance-group appearance-toggles">
        <div class="appearance-intensity">
          <FieldSegmentedToggle
            label="Harsh intensity"
            items={intensityItems}
            size={34}
            bind:value={() => appearance.harshIntensity, setIntensity}
          />
        </div>
        <FieldSwitch
          label="Mono controls"
          bind:checked={() => appearance.monoControlsOnHarsh, setMonoControls}
        />
        <FieldSwitch label="Superellipse" bind:checked={superellipse} />
        <FieldSwitch label="Circlify" bind:checked={circlify} />
        {#if hasCustomAppearance}
          <button
            type="button"
            class="appearance-reset"
            onclick={resetAppearance}
            aria-label="Reset appearance"
            title="Reset appearance"
          >
            <RotateCcw size={15} />
            <span>Reset</span>
          </button>
        {/if}
      </div>
    </div>
  </div>

  <main>
    <section id="foundations">
      <h2>Foundations</h2>
      <Foundations />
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
