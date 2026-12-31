<script module lang="ts">
  let activeClose: (() => void) | null = null;
</script>

<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import {
    COLOR_PRESETS,
    contrastRatio,
    hexToOklch,
    maxGamutChroma,
    normalizeHex,
    oklchToHex,
    oklchToRgb,
    resolveTheme,
    type ColorSeed,
    type ResolvedBaseTheme,
  } from './colorEngine';

  interface Props {
    mode?: 'harsh' | 'normal';
    value?: ColorSeed | null;
    intensity?: 'subtle' | 'harsh';
    onPreview?: (seed: ColorSeed | null) => void;
    onChange?: (seed: ColorSeed | null) => void;
    label?: string;
    disabled?: boolean;
  }

  let {
    mode = 'normal',
    value = $bindable<ColorSeed | null>(null),
    intensity = $bindable<'subtle' | 'harsh'>('harsh'),
    onPreview,
    onChange,
    label,
    disabled = false,
  }: Props = $props();

  const PAD_W = 240;
  const PAD_H = 148;
  const MAX_CHROMA = 0.26;
  const HUE_STOPS = 24;

  const hueGradient = Array.from({ length: HUE_STOPS + 1 }, (_, i) => {
    const h = (i / HUE_STOPS) * 360;
    return `${oklchToHex(0.7, 0.18, h)} ${((i / HUE_STOPS) * 100).toFixed(1)}%`;
  }).join(', ');

  let open = $state(false);
  let placeAbove = $state(false);
  let alignEnd = $state(false);
  let readoutFormat = $state<'hex' | 'oklch'>('hex');
  let eyeDropperSupported = $state(false);
  let detectedBase = $state<ResolvedBaseTheme>('daylight');

  // Local editing state while popover is open (and synced from value when closed)
  let draftL = $state(0.65);
  let draftC = $state(0.18);
  let draftH = $state(44);
  let hexInput = $state('#FF6B00');
  let hexFocused = $state(false);

  let preOpenValue: ColorSeed | null = null;
  let dirtySinceOpen = false;
  let draggingTarget: 'pad' | 'hue' | null = null;
  let rafId: number | null = null;
  let pendingPreview: ColorSeed | null | undefined = undefined;
  let lastDrawnHue = Number.NaN;

  let rootEl = $state<HTMLDivElement | null>(null);
  let triggerEl = $state<HTMLButtonElement | null>(null);
  let popoverEl = $state<HTMLDivElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);

  const isPresetActive = (preset: ColorSeed): boolean =>
    value !== null &&
    (value.id === preset.id || value.hex.toUpperCase() === preset.hex.toUpperCase());

  const isCustomActive = $derived(
    value !== null && !COLOR_PRESETS.some((preset) => isPresetActive(preset)),
  );

  const currentHex = $derived(oklchToHex(draftL, draftC, draftH));
  const currentRgb = $derived(oklchToRgb(draftL, draftC, draftH));

  const customIconColor = $derived.by(() => {
    if (!value) return 'currentColor';
    const rgb = oklchToRgb(...value.oklch);
    return contrastRatio(rgb, [0, 0, 0]) >= contrastRatio(rgb, [1, 1, 1]) ? '#111111' : '#FFFFFF';
  });

  const pillTextColor = $derived(
    contrastRatio(currentRgb, [0.067, 0.067, 0.067]) >= contrastRatio(currentRgb, [1, 1, 1])
      ? '#111111'
      : '#FFFFFF',
  );

  const oklchReadout = $derived(
    `${draftL.toFixed(2)} ${draftC.toFixed(3)} ${Math.round(((draftH % 360) + 360) % 360)}°`,
  );

  const currentSeed = $derived<ColorSeed>({
    id: 'custom',
    hex: currentHex,
    oklch: [draftL, draftC, ((draftH % 360) + 360) % 360],
  });

  const harshPreview = $derived.by(() => {
    if (mode !== 'harsh') return null;
    const resolved = resolveTheme(
      {
        baseTheme: detectedBase,
        normalAccent: null,
        harshAccent: currentSeed,
        harshIntensity: intensity,
        monoControlsOnHarsh: false,
      },
      detectedBase !== 'daylight',
    );
    return {
      canvas: resolved.hex['bg-canvas'],
      card: resolved.hex['bg-surface-1'],
      border: resolved.hex['border-strong'],
    };
  });

  const thumbX = $derived(Math.min(1, Math.max(0, draftC / MAX_CHROMA)) * 100);
  const thumbY = $derived(Math.min(1, Math.max(0, 1 - draftL)) * 100);
  const hueThumbX = $derived(Math.min(1, Math.max(0, (((draftH % 360) + 360) % 360) / 360)) * 100);

  function cloneSeed(seed: ColorSeed | null): ColorSeed | null {
    if (!seed) return null;
    return {
      id: seed.id,
      hex: seed.hex,
      oklch: [seed.oklch[0], seed.oklch[1], seed.oklch[2]],
    };
  }

  function detectBaseTheme(): ResolvedBaseTheme {
    if (typeof document === 'undefined') return 'daylight';
    const themed = rootEl?.closest('[data-theme], [data-field-theme]') as HTMLElement | null;
    const attr = (
      themed?.getAttribute('data-theme') ||
      themed?.getAttribute('data-field-theme') ||
      document.documentElement.getAttribute('data-theme') ||
      ''
    ).toLowerCase();
    if (attr === 'nothing') return 'nothing';
    if (attr === 'night' || attr === 'midnight' || attr === 'dusk') return 'night';
    if (attr === 'daylight' || attr === 'day') return 'daylight';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'night' : 'daylight';
  }

  function syncDraftFromSeed(seed: ColorSeed | null) {
    const source = seed ?? COLOR_PRESETS[0];
    draftL = Math.min(0.99, Math.max(0.01, source.oklch[0]));
    draftH = ((source.oklch[2] % 360) + 360) % 360;
    const maxC = Math.min(MAX_CHROMA, maxGamutChroma(draftL, draftH));
    draftC = Math.min(Math.max(0, source.oklch[1]), maxC);
    if (!hexFocused) {
      hexInput = oklchToHex(draftL, draftC, draftH);
    }
  }

  function setDraggingFlag(active: boolean) {
    if (typeof document === 'undefined') return;
    if (active) {
      document.documentElement.dataset.themeDragging = 'true';
    } else {
      delete document.documentElement.dataset.themeDragging;
    }
  }

  function schedulePreview(seed: ColorSeed | null) {
    pendingPreview = seed;
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      if (pendingPreview !== undefined) {
        const next = pendingPreview;
        pendingPreview = undefined;
        onPreview?.(next);
      }
    });
  }

  function cancelPendingPreview() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    pendingPreview = undefined;
  }

  function drawTonePad(force = false) {
    const canvas = canvasEl;
    if (!canvas) return;
    const hNorm = ((draftH % 360) + 360) % 360;
    if (!force && Math.abs(hNorm - lastDrawnHue) < 0.01) return;
    lastDrawnHue = hNorm;

    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    const pxW = Math.round(PAD_W * dpr);
    const pxH = Math.round(PAD_H * dpr);
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(pxW, pxH);
    const data = img.data;

    for (let y = 0; y < pxH; y++) {
      const L = 1 - y / (pxH - 1);
      const maxC = maxGamutChroma(L, hNorm);
      for (let x = 0; x < pxW; x++) {
        const C = (x / (pxW - 1)) * MAX_CHROMA;
        const idx = (y * pxW + x) * 4;
        const inGamut = C <= maxC + 1e-4;
        const [r, g, b] = oklchToRgb(L, Math.min(C, maxC), hNorm);

        if (inGamut) {
          data[idx] = Math.round(r * 255);
          data[idx + 1] = Math.round(g * 255);
          data[idx + 2] = Math.round(b * 255);
          data[idx + 3] = 255;
        } else {
          // Subtly mask out-of-gamut region so the sRGB boundary stays clear.
          const cell = (Math.floor(x / (4 * dpr)) + Math.floor(y / (4 * dpr))) & 1;
          const veil = cell === 0 ? 0.56 : 0.44;
          const bg = cell === 0 ? 115 : 140;
          data[idx] = Math.round(r * 255 * veil + bg * (1 - veil));
          data[idx + 1] = Math.round(g * 255 * veil + bg * (1 - veil));
          data[idx + 2] = Math.round(b * 255 * veil + bg * (1 - veil));
          data[idx + 3] = 255;
        }
      }
    }

    ctx.putImageData(img, 0, 0);
  }

  function updatePlacement() {
    if (!triggerEl || typeof window === 'undefined') return;
    const rect = triggerEl.getBoundingClientRect();
    const popH = popoverEl?.offsetHeight || 310;
    const popW = 264;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    placeAbove = spaceBelow < popH + 12 && spaceAbove > spaceBelow;
    alignEnd = rect.left + popW > window.innerWidth - 12 && rect.right > popW;
  }

  function buildDraftSeed(): ColorSeed {
    const hNorm = ((draftH % 360) + 360) % 360;
    const hex = oklchToHex(draftL, draftC, hNorm);
    return {
      id: 'custom',
      hex,
      oklch: [draftL, draftC, hNorm],
    };
  }

  function applyDraft(previewOnly: boolean) {
    const next = buildDraftSeed();
    value = next;
    dirtySinceOpen = true;
    if (!hexFocused) {
      hexInput = next.hex;
    }
    if (previewOnly) {
      schedulePreview(next);
    } else {
      cancelPendingPreview();
      onPreview?.(next);
      onChange?.(next);
    }
  }

  async function openPopover() {
    if (disabled) return;
    if (activeClose && activeClose !== commitAndClose) {
      activeClose();
    }
    preOpenValue = cloneSeed(value);
    dirtySinceOpen = false;
    detectedBase = detectBaseTheme();
    syncDraftFromSeed(value);
    lastDrawnHue = Number.NaN;
    open = true;
    activeClose = commitAndClose;
    await tick();
    updatePlacement();
    drawTonePad(true);
  }

  function closePopover(commit: boolean) {
    if (!open) return;
    open = false;
    draggingTarget = null;
    setDraggingFlag(false);
    cancelPendingPreview();
    if (activeClose === commitAndClose) {
      activeClose = null;
    }

    if (commit) {
      if (dirtySinceOpen) {
        onChange?.(cloneSeed(value));
      }
    } else {
      value = cloneSeed(preOpenValue);
      syncDraftFromSeed(value);
      onPreview?.(cloneSeed(value));
    }
    dirtySinceOpen = false;
  }

  function commitAndClose() {
    closePopover(true);
  }

  function revertAndClose() {
    closePopover(false);
    triggerEl?.focus();
  }

  function togglePopover() {
    if (disabled) return;
    if (open) {
      commitAndClose();
    } else {
      void openPopover();
    }
  }

  function selectReset() {
    if (disabled) return;
    if (open) {
      closePopover(false);
    }
    value = null;
    dirtySinceOpen = false;
    onPreview?.(null);
    onChange?.(null);
  }

  function selectPreset(preset: ColorSeed) {
    if (disabled) return;
    const next = cloneSeed(preset)!;
    value = next;
    syncDraftFromSeed(next);
    dirtySinceOpen = false;
    if (open) {
      drawTonePad();
      closePopover(false);
      // Restore preset because closePopover(false) reverts to preOpenValue
      value = next;
      syncDraftFromSeed(next);
    }
    onPreview?.(next);
    onChange?.(next);
  }

  function setFromPadEvent(event: PointerEvent, previewOnly: boolean) {
    const canvas = canvasEl;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    const nextL = Math.min(0.99, Math.max(0.01, 1 - ny));
    const maxC = Math.min(MAX_CHROMA, maxGamutChroma(nextL, draftH));
    const nextC = Math.min(maxC, nx * MAX_CHROMA);
    draftL = nextL;
    draftC = nextC;
    applyDraft(previewOnly);
  }

  function handlePadPointerDown(event: PointerEvent) {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    draggingTarget = 'pad';
    setDraggingFlag(true);
    setFromPadEvent(event, true);
  }

  function handlePadPointerMove(event: PointerEvent) {
    if (draggingTarget !== 'pad') return;
    setFromPadEvent(event, true);
  }

  function handlePadPointerUp(event: PointerEvent) {
    if (draggingTarget !== 'pad') return;
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }
    draggingTarget = null;
    setDraggingFlag(false);
    setFromPadEvent(event, false);
  }

  function setFromHueEvent(event: PointerEvent, previewOnly: boolean) {
    const rail = event.currentTarget as HTMLElement;
    const rect = rail.getBoundingClientRect();
    const nx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    draftH = nx * 360;
    const maxC = Math.min(MAX_CHROMA, maxGamutChroma(draftL, draftH));
    if (draftC > maxC) {
      draftC = maxC;
    }
    drawTonePad();
    applyDraft(previewOnly);
  }

  function handleHuePointerDown(event: PointerEvent) {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    draggingTarget = 'hue';
    setDraggingFlag(true);
    setFromHueEvent(event, true);
  }

  function handleHuePointerMove(event: PointerEvent) {
    if (draggingTarget !== 'hue') return;
    setFromHueEvent(event, true);
  }

  function handleHuePointerUp(event: PointerEvent) {
    if (draggingTarget !== 'hue') return;
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }
    draggingTarget = null;
    setDraggingFlag(false);
    setFromHueEvent(event, false);
  }

  function handlePadKeydown(event: KeyboardEvent) {
    const step = event.shiftKey ? 0.05 : 0.01;
    let handled = true;
    if (event.key === 'ArrowUp') {
      draftL = Math.min(0.99, Math.max(0.01, draftL + step));
    } else if (event.key === 'ArrowDown') {
      draftL = Math.min(0.99, Math.max(0.01, draftL - step));
    } else if (event.key === 'ArrowRight') {
      const maxC = Math.min(MAX_CHROMA, maxGamutChroma(draftL, draftH));
      draftC = Math.min(maxC, draftC + step);
    } else if (event.key === 'ArrowLeft') {
      draftC = Math.max(0, draftC - step);
    } else if (event.key === 'Enter') {
      onChange?.(buildDraftSeed());
      return;
    } else {
      handled = false;
    }
    if (!handled) return;
    event.preventDefault();
    const maxC = Math.min(MAX_CHROMA, maxGamutChroma(draftL, draftH));
    if (draftC > maxC) draftC = maxC;
    applyDraft(false);
  }

  function handleHueKeydown(event: KeyboardEvent) {
    const step = event.shiftKey ? 15 : 2;
    let handled = true;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      draftH = (draftH + step) % 360;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      draftH = (draftH - step + 360) % 360;
    } else if (event.key === 'Enter') {
      onChange?.(buildDraftSeed());
      return;
    } else {
      handled = false;
    }
    if (!handled) return;
    event.preventDefault();
    const maxC = Math.min(MAX_CHROMA, maxGamutChroma(draftL, draftH));
    if (draftC > maxC) draftC = maxC;
    drawTonePad();
    applyDraft(false);
  }

  function commitHexInput() {
    const norm = normalizeHex(hexInput);
    if (!norm) {
      hexInput = currentHex;
      return;
    }
    const oklch = hexToOklch(norm);
    if (!oklch) {
      hexInput = currentHex;
      return;
    }
    draftL = Math.min(0.99, Math.max(0.01, oklch[0]));
    draftH = ((oklch[2] % 360) + 360) % 360;
    const maxC = Math.min(MAX_CHROMA, maxGamutChroma(draftL, draftH));
    draftC = Math.min(Math.max(0, oklch[1]), maxC);
    hexInput = norm;
    drawTonePad();
    const next: ColorSeed = { id: 'custom', hex: norm, oklch: [draftL, draftC, draftH] };
    value = next;
    dirtySinceOpen = true;
    onPreview?.(next);
    onChange?.(next);
  }

  function handleHexKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitHexInput();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      revertAndClose();
    }
  }

  function handleHexBlur() {
    hexFocused = false;
    commitHexInput();
  }

  async function pickWithEyeDropper() {
    if (typeof window === 'undefined' || !('EyeDropper' in window)) return;
    try {
      const EyeDropperCtor = (
        window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }
      ).EyeDropper;
      const result = await new EyeDropperCtor().open();
      const norm = normalizeHex(result.sRGBHex);
      if (!norm) return;
      hexInput = norm;
      commitHexInput();
    } catch {
      // User dismissed EyeDropper.
    }
  }

  function setIntensity(next: 'subtle' | 'harsh') {
    if (intensity === next) return;
    intensity = next;
    onPreview?.(cloneSeed(value));
    onChange?.(cloneSeed(value));
  }

  function handleWindowPointerDown(event: PointerEvent) {
    if (!open) return;
    const target = event.target as Node | null;
    if (target && rootEl?.contains(target)) return;
    commitAndClose();
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      revertAndClose();
    }
  }

  function handleWindowResize() {
    if (open) updatePlacement();
  }

  onMount(() => {
    eyeDropperSupported = typeof window !== 'undefined' && 'EyeDropper' in window;
    detectedBase = detectBaseTheme();
    if (value) {
      syncDraftFromSeed(value);
    }
  });

  onDestroy(() => {
    cancelPendingPreview();
    setDraggingFlag(false);
    if (activeClose === commitAndClose) {
      activeClose = null;
    }
  });

  $effect(() => {
    if (!open && value) {
      syncDraftFromSeed(value);
    }
  });
</script>

<svelte:window
  onpointerdown={handleWindowPointerDown}
  onkeydown={handleWindowKeydown}
  onresize={handleWindowResize}
  onscroll={handleWindowResize}
/>

<div
  bind:this={rootEl}
  class={['fcp', { disabled }]}
  data-field
  aria-label={label}
  role={label ? 'group' : undefined}
>
  <div class="fcp-bar">
    <button
      type="button"
      class={['fcp-reset', { active: value === null }]}
      aria-pressed={value === null}
      {disabled}
      onclick={selectReset}
    >
      {mode === 'harsh' ? 'Off' : 'Auto'}
    </button>

    <div
      class="fcp-swatches"
      role="group"
      aria-label={label ? `${label} presets` : 'Color presets'}
    >
      {#each COLOR_PRESETS as preset (preset.id)}
        <button
          type="button"
          class={['fcp-swatch', { active: isPresetActive(preset) }]}
          style:background-color={preset.hex}
          title={`${preset.id[0].toUpperCase()}${preset.id.slice(1)} (${preset.hex})`}
          aria-label={`${preset.id} ${preset.hex}`}
          aria-pressed={isPresetActive(preset)}
          {disabled}
          onclick={() => selectPreset(preset)}
        ></button>
      {/each}

      <button
        bind:this={triggerEl}
        type="button"
        class={['fcp-custom', { active: isCustomActive, open }]}
        style:background={isCustomActive && value ? value.hex : undefined}
        style:color={isCustomActive ? customIconColor : undefined}
        title="Custom color"
        aria-label="Custom color"
        aria-expanded={open}
        aria-haspopup="dialog"
        {disabled}
        onclick={togglePopover}
      >
        {#if isCustomActive}
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <line x1="21" x2="14" y1="4" y2="4" />
            <line x1="10" x2="3" y1="4" y2="4" />
            <line x1="21" x2="12" y1="12" y2="12" />
            <line x1="8" x2="3" y1="12" y2="12" />
            <line x1="21" x2="16" y1="20" y2="20" />
            <line x1="12" x2="3" y1="20" y2="20" />
            <line x1="14" x2="14" y1="2" y2="6" />
            <line x1="8" x2="8" y1="10" y2="14" />
            <line x1="16" x2="16" y1="18" y2="22" />
          </svg>
        {/if}
      </button>
    </div>
  </div>

  {#if open}
    <div
      bind:this={popoverEl}
      class={['fcp-popover', { above: placeAbove, 'align-end': alignEnd }]}
      role="dialog"
      aria-label={label ? `${label} picker` : 'Color picker'}
    >
      <div
        class="fcp-pad"
        role="slider"
        tabindex="0"
        aria-label="Tone and chroma"
        aria-valuetext={`Lightness ${Math.round(draftL * 100)}%, chroma ${draftC.toFixed(3)}`}
        aria-valuenow={Math.round(draftL * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        onpointerdown={handlePadPointerDown}
        onpointermove={handlePadPointerMove}
        onpointerup={handlePadPointerUp}
        onpointercancel={handlePadPointerUp}
        onkeydown={handlePadKeydown}
      >
        <canvas
          bind:this={canvasEl}
          class="fcp-canvas"
          style:width={`${PAD_W}px`}
          style:height={`${PAD_H}px`}
        ></canvas>
        <span
          class="fcp-reticle"
          style:left={`${thumbX}%`}
          style:top={`${thumbY}%`}
          style:background-color={currentHex}
          aria-hidden="true"
        ></span>
      </div>

      <div
        class="fcp-hue"
        role="slider"
        tabindex="0"
        aria-label="Hue"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(((draftH % 360) + 360) % 360)}
        aria-valuetext={`${Math.round(((draftH % 360) + 360) % 360)} degrees`}
        style:background={`linear-gradient(to right, ${hueGradient})`}
        onpointerdown={handleHuePointerDown}
        onpointermove={handleHuePointerMove}
        onpointerup={handleHuePointerUp}
        onpointercancel={handleHuePointerUp}
        onkeydown={handleHueKeydown}
      >
        <span
          class="fcp-hue-thumb"
          style:left={`${hueThumbX}%`}
          style:background-color={oklchToHex(0.7, 0.18, draftH)}
          aria-hidden="true"
        ></span>
      </div>

      <div class="fcp-value-bar">
        {#if readoutFormat === 'hex'}
          <input
            type="text"
            class="fcp-hex"
            aria-label="Hex color"
            spellcheck="false"
            autocomplete="off"
            value={hexInput}
            onfocus={() => {
              hexFocused = true;
            }}
            oninput={(e) => {
              hexInput = (e.currentTarget as HTMLInputElement).value;
            }}
            onkeydown={handleHexKeydown}
            onblur={handleHexBlur}
          />
        {:else}
          <span class="fcp-oklch" aria-label="OKLCH color">{oklchReadout}</span>
        {/if}

        <button
          type="button"
          class="fcp-format"
          title="Toggle Hex / OKLCH readout"
          aria-label={`Showing ${readoutFormat === 'hex' ? 'Hex' : 'OKLCH'}. Click to switch format.`}
          onclick={() => {
            readoutFormat = readoutFormat === 'hex' ? 'oklch' : 'hex';
          }}
        >
          {readoutFormat === 'hex' ? 'HEX' : 'OKLCH'}
        </button>

        {#if eyeDropperSupported}
          <button
            type="button"
            class="fcp-eyedropper"
            title="Pick color from screen"
            aria-label="Pick color from screen"
            onclick={pickWithEyeDropper}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="m2 22 1-1h3l9-9" />
              <path d="M3 21v-3l9-9" />
              <path
                d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"
              />
            </svg>
          </button>
        {/if}
      </div>

      <div class="fcp-footer">
        {#if mode === 'harsh' && harshPreview}
          <div class="fcp-math-swatches" aria-label="Derived surface colors">
            <span class="fcp-mini" title={`Canvas ${harshPreview.canvas}`}>
              <i style:background-color={harshPreview.canvas}></i>
              Canvas
            </span>
            <span class="fcp-mini" title={`Card ${harshPreview.card}`}>
              <i style:background-color={harshPreview.card}></i>
              Card
            </span>
            <span class="fcp-mini" title={`Border ${harshPreview.border}`}>
              <i style:background-color={harshPreview.border}></i>
              Border
            </span>
          </div>

          <div class="fcp-intensity" role="radiogroup" aria-label="Tint intensity">
            <button
              type="button"
              role="radio"
              aria-checked={intensity === 'subtle'}
              class={{ active: intensity === 'subtle' }}
              onclick={() => setIntensity('subtle')}
            >
              Subtle
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={intensity === 'harsh'}
              class={{ active: intensity === 'harsh' }}
              onclick={() => setIntensity('harsh')}
            >
              Harsh
            </button>
          </div>
        {:else}
          <div class="fcp-normal-footer">
            <span class="fcp-normal-label">Accent preview</span>
            <span
              class="fcp-preview-pill"
              style:background-color={currentHex}
              style:color={pillTextColor}
            >
              Preview
            </span>
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .fcp {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    max-width: 100%;
    font-family: inherit;
  }

  .fcp.disabled {
    opacity: 0.5;
    pointer-events: none;
  }

  .fcp-bar {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  .fcp-reset {
    height: 24px;
    padding: 0 10px;
    border-radius: 999px;
    border: 1px solid var(--border-strong, var(--field-border, #c8d0d8));
    background: var(--bg-surface-1, var(--field-surface, #fff));
    color: var(--text-secondary, var(--field-secondary, #4b5563));
    font-size: 12px;
    font-weight: 550;
    line-height: 1;
    cursor: pointer;
    transition:
      background-color 0.16s ease,
      color 0.16s ease,
      border-color 0.16s ease;
  }

  .fcp-reset.active {
    background: var(--text-primary, var(--field-ink, #111));
    color: var(--bg-surface-1, var(--field-surface, #fff));
    border-color: var(--text-primary, var(--field-ink, #111));
  }

  .fcp-swatches {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 7px;
  }

  .fcp-swatch,
  .fcp-custom {
    position: relative;
    width: 24px;
    height: 24px;
    padding: 0;
    border-radius: 999px;
    border: 1px solid rgb(0 0 0 / 14%);
    cursor: pointer;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition:
      transform 0.14s ease,
      box-shadow 0.14s ease;
  }

  .fcp-swatch:hover:not(:disabled),
  .fcp-custom:hover:not(:disabled) {
    transform: scale(1.08);
  }

  .fcp-swatch.active,
  .fcp-custom.active,
  .fcp-custom.open {
    box-shadow:
      0 0 0 2px var(--bg-surface-1, var(--field-surface, #fff)),
      0 0 0 4px var(--text-primary, var(--field-ink, #111));
  }

  .fcp-custom:not(.active) {
    border: none;
    background: conic-gradient(
      from 0deg,
      oklch(0.7 0.2 0),
      oklch(0.7 0.2 60),
      oklch(0.7 0.2 120),
      oklch(0.7 0.2 180),
      oklch(0.7 0.2 240),
      oklch(0.7 0.2 300),
      oklch(0.7 0.2 360)
    );
  }

  .fcp-custom:not(.active)::after {
    content: '';
    width: 12px;
    height: 12px;
    border-radius: 999px;
    background: var(--bg-surface-1, var(--field-surface, #fff));
  }

  .fcp-swatch:focus-visible,
  .fcp-custom:focus-visible,
  .fcp-reset:focus-visible,
  .fcp-pad:focus-visible,
  .fcp-hue:focus-visible,
  .fcp-format:focus-visible,
  .fcp-eyedropper:focus-visible,
  .fcp-intensity button:focus-visible {
    outline: 2px solid var(--accent-text, var(--field-focus, #2563eb));
    outline-offset: 2px;
  }

  .fcp-popover {
    position: absolute;
    top: calc(100% + 10px);
    left: 0;
    z-index: 60;
    width: 264px;
    box-sizing: border-box;
    padding: 12px;
    border-radius: 14px;
    background: var(--bg-surface-1, var(--field-surface, #fff));
    border: 1px solid var(--border-subtle, var(--field-divider, rgb(0 0 0 / 12%)));
    box-shadow:
      0 12px 32px rgb(0 0 0 / 18%),
      0 2px 6px rgb(0 0 0 / 8%);
    display: grid;
    gap: 10px;
  }

  .fcp-popover.above {
    top: auto;
    bottom: calc(100% + 10px);
  }

  .fcp-popover.align-end {
    left: auto;
    right: 0;
  }

  .fcp-pad {
    position: relative;
    width: 240px;
    height: 148px;
    border-radius: 10px;
    overflow: hidden;
    cursor: crosshair;
    touch-action: none;
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 12%);
  }

  .fcp-canvas {
    display: block;
    width: 240px;
    height: 148px;
  }

  .fcp-reticle {
    position: absolute;
    width: 14px;
    height: 14px;
    border-radius: 999px;
    transform: translate(-50%, -50%);
    pointer-events: none;
    box-shadow:
      0 0 0 2px #fff,
      0 0 0 3.5px rgb(0 0 0 / 75%),
      0 1px 4px rgb(0 0 0 / 35%);
  }

  .fcp-hue {
    position: relative;
    width: 240px;
    height: 14px;
    border-radius: 999px;
    cursor: ew-resize;
    touch-action: none;
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 12%);
  }

  .fcp-hue-thumb {
    position: absolute;
    top: 50%;
    width: 14px;
    height: 14px;
    border-radius: 999px;
    transform: translate(-50%, -50%);
    pointer-events: none;
    box-shadow:
      0 0 0 2px #fff,
      0 0 0 3.5px rgb(0 0 0 / 75%),
      0 1px 3px rgb(0 0 0 / 30%);
  }

  .fcp-value-bar {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .fcp-hex,
  .fcp-oklch {
    flex: 1 1 auto;
    min-width: 0;
    height: 30px;
    padding: 0 8px;
    border-radius: 8px;
    border: 1px solid var(--border-subtle, var(--field-divider, rgb(0 0 0 / 12%)));
    background: var(--bg-canvas, var(--field-canvas, rgb(0 0 0 / 3%)));
    color: var(--text-primary, var(--field-ink, #111));
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    line-height: 28px;
    box-sizing: border-box;
  }

  .fcp-hex:focus {
    outline: 2px solid var(--accent-text, var(--field-focus, #2563eb));
    outline-offset: -1px;
  }

  .fcp-oklch {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .fcp-format,
  .fcp-eyedropper {
    height: 30px;
    padding: 0 8px;
    border-radius: 8px;
    border: 1px solid var(--border-subtle, var(--field-divider, rgb(0 0 0 / 12%)));
    background: var(--bg-surface-2, var(--field-canvas, rgb(0 0 0 / 4%)));
    color: var(--text-secondary, var(--field-secondary, #4b5563));
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.03em;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .fcp-eyedropper {
    width: 30px;
    padding: 0;
  }

  .fcp-footer {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--border-subtle, var(--field-divider, rgb(0 0 0 / 10%)));
  }

  .fcp-math-swatches {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }

  .fcp-mini {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--text-secondary, var(--field-secondary, #4b5563));
  }

  .fcp-mini i {
    width: 12px;
    height: 12px;
    border-radius: 4px;
    border: 1px solid rgb(0 0 0 / 14%);
    flex-shrink: 0;
  }

  .fcp-intensity {
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: 2px;
    border-radius: 8px;
    background: var(--bg-surface-2, var(--field-canvas, rgb(0 0 0 / 5%)));
    border: 1px solid var(--border-subtle, var(--field-divider, rgb(0 0 0 / 10%)));
  }

  .fcp-intensity button {
    height: 24px;
    border-radius: 6px;
    border: none;
    background: transparent;
    color: var(--text-secondary, var(--field-secondary, #4b5563));
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }

  .fcp-intensity button.active {
    background: var(--bg-surface-1, var(--field-surface, #fff));
    color: var(--text-primary, var(--field-ink, #111));
    box-shadow: 0 1px 2px rgb(0 0 0 / 10%);
  }

  .fcp-normal-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .fcp-normal-label {
    font-size: 11px;
    color: var(--text-secondary, var(--field-secondary, #4b5563));
  }

  .fcp-preview-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 24px;
    padding: 0 12px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.01em;
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 8%);
  }

  @media (prefers-reduced-motion: reduce) {
    .fcp-reset,
    .fcp-swatch,
    .fcp-custom {
      transition: none;
    }
  }
</style>
