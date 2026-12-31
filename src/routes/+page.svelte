<script lang="ts">
  import '@fontsource-variable/inter';
  import '@fontsource-variable/inter/wght-italic.css';
  import '../lib/field.css';
  import './site.css';
  import { ArrowDown, ArrowUpRight, Menu, X } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import FieldThemeSwitcher from '../lib/FieldThemeSwitcher.svelte';
  import type { FieldTheme } from '../lib/FieldCoverLight.svelte';
  import FieldMidnightFilter from '../lib/FieldMidnightFilter.svelte';
  import Foundations from '../lib/Foundations.svelte';
  import Playground from '../lib/Playground.svelte';
  import Examples from '../lib/Examples.svelte';
  import tokens from '../lib/tokens.json';
  let theme = $state<FieldTheme>('System');
  let scrolled = $state(false);
  onMount(() => {
    const saved = document.documentElement.dataset.siteTheme;
    if (saved === 'Day' || saved === 'Daylight') theme = 'Day';
    else if (saved === 'Night' || saved === 'Midnight') theme = 'Night';
    else if (saved === 'Nothing') theme = 'Nothing';
    scrolled = window.scrollY > 12;
  });
  function chooseTheme(value: FieldTheme) {
    theme = value;
    const root = document.documentElement;
    if (value === 'System') delete root.dataset.siteTheme;
    else root.dataset.siteTheme = value;
    try {
      if (value === 'System') localStorage.removeItem('field.site.theme');
      else localStorage.setItem('field.site.theme', value);
    } catch {
      // Keep the selection for this page when storage is unavailable.
    }
  }
  let open = $state(false);
  let trigger: HTMLButtonElement;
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
  onscroll={() => (scrolled = window.scrollY > 12)}
  onkeydown={(e) => {
    if (e.key === 'Escape' && open) {
      open = false;
      trigger.focus();
    }
  }}
/>
<div class="site" data-field-theme="System" style={colors}>
  <div class="hero" id="top">
    <FieldMidnightFilter id="hero-midnight-tone" />
    <div class="hero-art">
      <img
        class="landscape"
        data-hero-light="Day"
        src="/meadow.webp"
        width="1774"
        height="887"
        alt=""
        fetchpriority="high"
      />
      <img
        class="landscape"
        data-hero-light="Night"
        src="/meadow.webp"
        width="1774"
        height="887"
        alt=""
      />
    </div>
    <header class={{ scrolled }}>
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
        <FieldThemeSwitcher compact label="Site appearance" bind:value={() => theme, chooseTheme} />
      </div>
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
