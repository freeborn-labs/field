export type BaseTheme = 'system' | 'daylight' | 'night' | 'nothing';
export type ResolvedBaseTheme = 'daylight' | 'night' | 'nothing';
export type HarshIntensity = 'subtle' | 'harsh';

export interface ColorSeed {
  id: string;
  hex: string;
  oklch: [number, number, number];
}

export interface AppearanceConfig {
  baseTheme: BaseTheme;
  normalAccent: ColorSeed | null;
  harshAccent: ColorSeed | null;
  harshIntensity: HarshIntensity;
  monoControlsOnHarsh: boolean;
  allowNothingCanvasTint?: boolean;
}

export interface ResolvedTheme {
  baseTheme: ResolvedBaseTheme;
  config: AppearanceConfig;
  hex: Record<string, string>;
  tokens: Record<string, string>;
  statusPillShield: boolean;
}

export const COLOR_PRESETS: readonly ColorSeed[] = Object.freeze([
  { id: 'solar', hex: '#FF6B00', oklch: [0.69, 0.21, 44] },
  { id: 'cobalt', hex: '#3B82F6', oklch: [0.62, 0.21, 259] },
  { id: 'signal', hex: '#10B981', oklch: [0.7, 0.17, 162] },
  { id: 'pulse', hex: '#F43F5E', oklch: [0.64, 0.22, 16] },
  { id: 'ultraviolet', hex: '#8B5CF6', oklch: [0.6, 0.22, 293] },
  { id: 'acid', hex: '#84CC16', oklch: [0.77, 0.2, 130] },
  { id: 'amber', hex: '#F59E0B', oklch: [0.77, 0.18, 70] },
  { id: 'cyan', hex: '#06B6D4', oklch: [0.72, 0.15, 208] },
]);

const STATUS_HUES = {
  emerald: 155,
  amber: 75,
  crimson: 22,
} as const;

const BASE_ANCHORS: Record<
  ResolvedBaseTheme,
  {
    canvas: number;
    sidebar: number;
    surface1: number;
    surface2: number;
    borderSubtle: number;
    borderStrong: number;
    textPrimary: number;
    textSecondary: number;
  }
> = {
  daylight: {
    canvas: 0.985,
    sidebar: 0.97,
    surface1: 0.955,
    surface2: 0.915,
    borderSubtle: 0.85,
    borderStrong: 0.72,
    textPrimary: 0.16,
    textSecondary: 0.43,
  },
  night: {
    canvas: 0.185,
    sidebar: 0.21,
    surface1: 0.235,
    surface2: 0.285,
    borderSubtle: 0.33,
    borderStrong: 0.45,
    textPrimary: 0.915,
    textSecondary: 0.7,
  },
  nothing: {
    canvas: 0.0,
    sidebar: 0.075,
    surface1: 0.125,
    surface2: 0.175,
    borderSubtle: 0.235,
    borderStrong: 0.36,
    textPrimary: 0.99,
    textSecondary: 0.65,
  },
};

type WeightPair = readonly [beta: number, alpha: number];

const WEIGHT_MATRIX: Record<
  ResolvedBaseTheme,
  {
    canvas: WeightPair;
    sidebar: WeightPair;
    surface1: WeightPair;
    surface2: WeightPair;
    borderSubtle: WeightPair;
    borderStrong: WeightPair;
    textPrimary: WeightPair;
    textSecondary: WeightPair;
  }
> = {
  daylight: {
    canvas: [0.1, 0.16],
    sidebar: [0.14, 0.24],
    surface1: [0.16, 0.28],
    surface2: [0.22, 0.4],
    borderSubtle: [0.28, 0.52],
    borderStrong: [0.35, 0.68],
    textPrimary: [0.06, 0.2],
    textSecondary: [0.1, 0.3],
  },
  night: {
    canvas: [0.06, 0.2],
    sidebar: [0.08, 0.24],
    surface1: [0.1, 0.28],
    surface2: [0.14, 0.36],
    borderSubtle: [0.2, 0.46],
    borderStrong: [0.3, 0.62],
    textPrimary: [0.04, 0.12],
    textSecondary: [0.08, 0.24],
  },
  nothing: {
    canvas: [0.0, 0.0],
    sidebar: [0.03, 0.16],
    surface1: [0.06, 0.24],
    surface2: [0.1, 0.34],
    borderSubtle: [0.18, 0.48],
    borderStrong: [0.28, 0.65],
    textPrimary: [0.02, 0.08],
    textSecondary: [0.06, 0.2],
  },
};

const NOTHING_TINTED_CANVAS_WEIGHT: WeightPair = [0.03, 0.14];

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

const normalizeHue = (h: number): number => ((h % 360) + 360) % 360;

export function hueDelta(h1: number, h2: number): number {
  const diff = Math.abs(normalizeHue(h1) - normalizeHue(h2));
  return Math.min(diff, 360 - diff);
}

function linearToSrgb(c: number): number {
  if (c <= 0.0031308) return 12.92 * c;
  return 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function srgbToLinear(c: number): number {
  if (c <= 0.04045) return c / 12.92;
  return Math.pow((c + 0.055) / 1.055, 2.4);
}

function oklchToLinearRgbRaw(L: number, C: number, H: number): [number, number, number] {
  const hRad = (H * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [r, g, bl];
}

function isInLinearGamut(rgb: [number, number, number]): boolean {
  const eps = 1e-6;
  return (
    rgb[0] >= -eps &&
    rgb[0] <= 1 + eps &&
    rgb[1] >= -eps &&
    rgb[1] <= 1 + eps &&
    rgb[2] >= -eps &&
    rgb[2] <= 1 + eps
  );
}

function quantizeRgb(rgb: [number, number, number]): [number, number, number] {
  return [
    Math.round(clamp01(rgb[0]) * 255) / 255,
    Math.round(clamp01(rgb[1]) * 255) / 255,
    Math.round(clamp01(rgb[2]) * 255) / 255,
  ];
}

function rgbToHex(rgb: [number, number, number]): string {
  const toByte = (c: number) =>
    Math.round(clamp01(c) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toByte(rgb[0])}${toByte(rgb[1])}${toByte(rgb[2])}`;
}

function hexToRgb(hex: string): [number, number, number] | null {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  return [r, g, b];
}

function rgbToRgbaString(rgb: [number, number, number], alpha: number): string {
  const r = Math.round(clamp01(rgb[0]) * 255);
  const g = Math.round(clamp01(rgb[1]) * 255);
  const b = Math.round(clamp01(rgb[2]) * 255);
  return `rgba(${r}, ${g}, ${b}, ${Number(alpha.toFixed(3))})`;
}

export function normalizeHex(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match3 = /^#?([0-9a-fA-F])([0-9a-fA-F])([0-9a-fA-F])$/.exec(trimmed);
  if (match3) {
    const [, r, g, b] = match3;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const match6 = /^#?([0-9a-fA-F]{6})$/.exec(trimmed);
  if (match6) {
    return `#${match6[1].toUpperCase()}`;
  }
  return null;
}

export function maxGamutChroma(L: number, H: number): number {
  const lClamped = clamp01(L);
  if (lClamped <= 0 || lClamped >= 1) return 0;
  let lo = 0;
  let hi = 0.4;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) * 0.5;
    const rgb = oklchToLinearRgbRaw(lClamped, mid, H);
    if (isInLinearGamut(rgb)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return lo;
}

export function oklchToRgb(L: number, C: number, H: number): [number, number, number] {
  const lClamped = clamp01(L);
  const hNorm = normalizeHue(H);
  const maxC = maxGamutChroma(lClamped, hNorm);
  const cClamped = Math.min(Math.max(0, C), maxC);
  const [lr, lg, lb] = oklchToLinearRgbRaw(lClamped, cClamped, hNorm);
  return [clamp01(linearToSrgb(lr)), clamp01(linearToSrgb(lg)), clamp01(linearToSrgb(lb))];
}

export function rgbToOklch(r: number, g: number, b: number): [number, number, number] {
  const lr = srgbToLinear(clamp01(r));
  const lg = srgbToLinear(clamp01(g));
  const lb = srgbToLinear(clamp01(b));

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bk = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.hypot(a, bk);
  const H = C < 1e-6 ? 0 : normalizeHue((Math.atan2(bk, a) * 180) / Math.PI);
  return [clamp01(L), C, H];
}

export function hexToOklch(hex: string): [number, number, number] | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  return rgbToOklch(rgb[0], rgb[1], rgb[2]);
}

export function oklchToHex(L: number, C: number, H: number): string {
  return rgbToHex(oklchToRgb(L, C, H));
}

export function colorSeedFromHex(hex: string, id = 'custom'): ColorSeed | null {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  const oklch = hexToOklch(norm);
  if (!oklch) return null;
  return { id, hex: norm, oklch };
}

export function relativeLuminance(rgb: [number, number, number]): number {
  const r = srgbToLinear(clamp01(rgb[0]));
  const g = srgbToLinear(clamp01(rgb[1]));
  const b = srgbToLinear(clamp01(rgb[2]));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(
  rgbA: [number, number, number],
  rgbB: [number, number, number],
): number {
  const lA = relativeLuminance(rgbA);
  const lB = relativeLuminance(rgbB);
  const lighter = Math.max(lA, lB);
  const darker = Math.min(lA, lB);
  return (lighter + 0.05) / (darker + 0.05);
}

function searchContrastDirection(
  fgL: number,
  fgC: number,
  fgH: number,
  bgRgb: [number, number, number],
  minRatio: number,
  goDark: boolean,
): [number, number, number] | null {
  const startRgb = quantizeRgb(oklchToRgb(fgL, fgC, fgH));
  if (contrastRatio(startRgb, bgRgb) >= minRatio) {
    return [fgL, Math.min(fgC, maxGamutChroma(fgL, fgH)), normalizeHue(fgH)];
  }
  const bound = goDark ? 0 : 1;
  const endRgb = quantizeRgb(oklchToRgb(bound, 0, fgH));
  if (contrastRatio(endRgb, bgRgb) < minRatio) {
    return null;
  }

  let lo = goDark ? 0 : fgL;
  let hi = goDark ? fgL : 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) * 0.5;
    const midC = Math.min(fgC, maxGamutChroma(mid, fgH));
    const midRgb = quantizeRgb(oklchToRgb(mid, midC, fgH));
    if (contrastRatio(midRgb, bgRgb) >= minRatio) {
      if (goDark) lo = mid;
      else hi = mid;
    } else {
      if (goDark) hi = mid;
      else lo = mid;
    }
  }
  const chosenL = goDark ? lo : hi;
  const chosenC = Math.min(fgC, maxGamutChroma(chosenL, fgH));
  const checkRgb = quantizeRgb(oklchToRgb(chosenL, chosenC, fgH));
  if (contrastRatio(checkRgb, bgRgb) >= minRatio) {
    return [chosenL, chosenC, normalizeHue(fgH)];
  }
  return [bound, 0, normalizeHue(fgH)];
}

export function ensureContrast(
  fgL: number,
  fgC: number,
  fgH: number,
  bgRgb: [number, number, number],
  minRatio: number,
  preferDark: boolean,
): [number, number, number] {
  const qBg = quantizeRgb(bgRgb);
  const first = searchContrastDirection(fgL, fgC, fgH, qBg, minRatio, preferDark);
  if (first) return first;
  const second = searchContrastDirection(fgL, fgC, fgH, qBg, minRatio, !preferDark);
  if (second) return second;
  return preferDark ? [0, 0, normalizeHue(fgH)] : [1, 0, normalizeHue(fgH)];
}

function ensureContrastAgainstBoth(
  fgL: number,
  fgC: number,
  fgH: number,
  bgA: [number, number, number],
  bgB: [number, number, number],
  minRatio: number,
  preferDark: boolean,
): [number, number, number] {
  let current = ensureContrast(fgL, fgC, fgH, bgA, minRatio, preferDark);
  let rgb = quantizeRgb(oklchToRgb(current[0], current[1], current[2]));
  if (contrastRatio(rgb, quantizeRgb(bgB)) < minRatio) {
    current = ensureContrast(current[0], current[1], current[2], bgB, minRatio, preferDark);
    rgb = quantizeRgb(oklchToRgb(current[0], current[1], current[2]));
    if (contrastRatio(rgb, quantizeRgb(bgA)) < minRatio) {
      return preferDark ? [0, 0, normalizeHue(fgH)] : [1, 0, normalizeHue(fgH)];
    }
  }
  return current;
}

function deriveSurface(
  baseL: number,
  weight: WeightPair,
  harshSeed: ColorSeed | null,
  k: number,
  minL = 0,
  maxL = 1,
): [number, number, number] {
  if (!harshSeed || (weight[0] === 0 && weight[1] === 0)) {
    return [clamp(baseL, minL, maxL), 0, 0];
  }
  const [beta, alpha] = weight;
  const [lh, ch, hh] = harshSeed.oklch;
  const cEff = Math.min(ch, 0.22);
  const L = clamp(baseL + alpha * k * (lh - baseL), minL, maxL);
  const C = Math.min(beta * cEff * k, maxGamutChroma(L, hh));
  return [L, C, normalizeHue(hh)];
}

function fmtOklch(l: number, c: number, h: number): string {
  return `oklch(${l.toFixed(4)} ${c.toFixed(4)} ${normalizeHue(h).toFixed(2)})`;
}

export function resolveTheme(config: AppearanceConfig, systemPrefersDark = false): ResolvedTheme {
  const baseTheme: ResolvedBaseTheme =
    config.baseTheme === 'system' ? (systemPrefersDark ? 'night' : 'daylight') : config.baseTheme;

  const isDaylight = baseTheme === 'daylight';
  const anchors = BASE_ANCHORS[baseTheme];
  const weights = WEIGHT_MATRIX[baseTheme];
  const k = config.harshIntensity === 'subtle' ? 0.55 : 1.0;
  const harsh = config.harshAccent;
  const normal = config.normalAccent;

  // Canvas
  const canvasWeight =
    baseTheme === 'nothing' && config.allowNothingCanvasTint
      ? NOTHING_TINTED_CANVAS_WEIGHT
      : weights.canvas;
  const canvasMinL = baseTheme === 'daylight' ? 0.92 : 0;
  const canvasMaxL = baseTheme === 'night' ? 0.23 : baseTheme === 'nothing' ? 0.12 : 1;

  const canvasOklch: [number, number, number] =
    baseTheme === 'nothing' && !config.allowNothingCanvasTint
      ? [0, 0, 0]
      : deriveSurface(anchors.canvas, canvasWeight, harsh, k, canvasMinL, canvasMaxL);

  const sidebarOklch = deriveSurface(anchors.sidebar, weights.sidebar, harsh, k);

  let surface1Oklch = deriveSurface(anchors.surface1, weights.surface1, harsh, k);
  // Enforce |L_s1 - L_canvas| >= 0.035
  if (Math.abs(surface1Oklch[0] - canvasOklch[0]) < 0.035) {
    const adjustedL = isDaylight
      ? clamp01(canvasOklch[0] - 0.035)
      : clamp01(canvasOklch[0] + 0.035);
    surface1Oklch = [
      adjustedL,
      Math.min(surface1Oklch[1], maxGamutChroma(adjustedL, surface1Oklch[2])),
      surface1Oklch[2],
    ];
  }

  let surface2Oklch = deriveSurface(anchors.surface2, weights.surface2, harsh, k);
  if (Math.abs(surface2Oklch[0] - surface1Oklch[0]) < 0.03) {
    const adjustedL = isDaylight
      ? clamp01(surface1Oklch[0] - 0.035)
      : clamp01(surface1Oklch[0] + 0.035);
    surface2Oklch = [
      adjustedL,
      Math.min(surface2Oklch[1], maxGamutChroma(adjustedL, surface2Oklch[2])),
      surface2Oklch[2],
    ];
  }

  const borderSubtleOklch = deriveSurface(anchors.borderSubtle, weights.borderSubtle, harsh, k);
  const borderStrongOklch = deriveSurface(anchors.borderStrong, weights.borderStrong, harsh, k);

  const canvasRgb = quantizeRgb(oklchToRgb(...canvasOklch));
  const sidebarRgb = quantizeRgb(oklchToRgb(...sidebarOklch));
  const surface1Rgb = quantizeRgb(oklchToRgb(...surface1Oklch));
  const surface2Rgb = quantizeRgb(oklchToRgb(...surface2Oklch));
  const borderSubtleRgb = quantizeRgb(oklchToRgb(...borderSubtleOklch));
  const borderStrongRgb = quantizeRgb(oklchToRgb(...borderStrongOklch));

  // Text primary & secondary — HARD WCAG checks against canvas & surface1
  const rawTextPrimary = deriveSurface(anchors.textPrimary, weights.textPrimary, harsh, k);
  const textPrimaryOklch = ensureContrastAgainstBoth(
    rawTextPrimary[0],
    rawTextPrimary[1],
    rawTextPrimary[2],
    canvasRgb,
    surface1Rgb,
    7.0,
    isDaylight,
  );
  const textPrimaryRgb = quantizeRgb(oklchToRgb(...textPrimaryOklch));

  const rawTextSecondary = deriveSurface(anchors.textSecondary, weights.textSecondary, harsh, k);
  const textSecondaryOklch = ensureContrastAgainstBoth(
    rawTextSecondary[0],
    rawTextSecondary[1],
    rawTextSecondary[2],
    canvasRgb,
    surface1Rgb,
    4.5,
    isDaylight,
  );
  const textSecondaryRgb = quantizeRgb(oklchToRgb(...textSecondaryOklch));

  // Accent derivation
  const useMonoControls =
    (harsh === null && normal === null) || (config.monoControlsOnHarsh && harsh !== null);
  const accentSeed = normal ?? harsh;

  let accentSolidOklch: [number, number, number];
  let accentHoverOklch: [number, number, number];
  let accentSoftOklch: [number, number, number];
  let onAccentOklch: [number, number, number];
  let accentTextOklch: [number, number, number];

  if (useMonoControls || !accentSeed) {
    accentSolidOklch = isDaylight ? [0.14, 0, 0] : [0.98, 0, 0];
    accentHoverOklch = isDaylight ? [0.24, 0, 0] : [0.9, 0, 0];
    accentSoftOklch = isDaylight ? [0.9, 0, 0] : [0.26, 0, 0];
    const solidRgb = quantizeRgb(oklchToRgb(...accentSolidOklch));
    onAccentOklch = ensureContrast(isDaylight ? 0.99 : 0.12, 0, 0, solidRgb, 4.5, !isDaylight);
    accentTextOklch = ensureContrastAgainstBoth(
      textPrimaryOklch[0],
      0,
      0,
      canvasRgb,
      surface1Rgb,
      4.5,
      isDaylight,
    );
  } else {
    const [al0, ac0, ah0] = accentSeed.oklch;
    const ah = normalizeHue(ah0);
    let al = isDaylight ? clamp(al0, 0.48, 0.64) : clamp(al0, 0.62, 0.78);

    // Same-hue boost when Harsh is active and |ΔH| < 25°
    if (harsh && hueDelta(ah, harsh.oklch[2]) < 25) {
      if (Math.abs(al - surface1Oklch[0]) < 0.35) {
        al = isDaylight ? clamp01(surface1Oklch[0] - 0.35) : clamp01(surface1Oklch[0] + 0.35);
      }
    }

    const ac = Math.min(ac0, maxGamutChroma(al, ah));
    accentSolidOklch = [al, ac, ah];
    const accentSolidRgb = quantizeRgb(oklchToRgb(...accentSolidOklch));

    const hoverL = isDaylight ? clamp01(al - 0.06) : clamp01(al + 0.06);
    accentHoverOklch = [hoverL, Math.min(ac, maxGamutChroma(hoverL, ah)), ah];

    const softL = isDaylight
      ? clamp(surface1Oklch[0] - 0.03, 0.84, 0.95)
      : clamp(surface1Oklch[0] + 0.08, 0.2, 0.38);
    accentSoftOklch = [softL, Math.min(ac * 0.35, maxGamutChroma(softL, ah)), ah];

    // --on-accent: crisp white if it clears 4.5:1 against accent-solid, else crisp dark
    const crispWhiteRgb = quantizeRgb(oklchToRgb(0.99, 0.01, ah));
    const useWhiteOnAccent = contrastRatio(crispWhiteRgb, accentSolidRgb) >= 4.5;
    onAccentOklch = useWhiteOnAccent
      ? ensureContrast(0.99, 0.01, ah, accentSolidRgb, 4.5, false)
      : ensureContrast(0.14, 0.02, ah, accentSolidRgb, 4.5, true);

    // --accent-text: contrast-verified >= 4.5:1 against bg-surface-1 (and canvas)
    accentTextOklch = ensureContrastAgainstBoth(
      al,
      Math.min(ac, 0.2),
      ah,
      surface1Rgb,
      canvasRgb,
      4.5,
      isDaylight,
    );
  }

  const accentSolidRgb = quantizeRgb(oklchToRgb(...accentSolidOklch));
  const accentHoverRgb = quantizeRgb(oklchToRgb(...accentHoverOklch));
  const accentSoftRgb = quantizeRgb(oklchToRgb(...accentSoftOklch));
  const onAccentRgb = quantizeRgb(oklchToRgb(...onAccentOklch));
  const accentTextRgb = quantizeRgb(oklchToRgb(...accentTextOklch));

  // Semantic status protection
  const statusPillShield =
    harsh !== null &&
    (hueDelta(harsh.oklch[2], STATUS_HUES.emerald) <= 30 ||
      hueDelta(harsh.oklch[2], STATUS_HUES.amber) <= 30 ||
      hueDelta(harsh.oklch[2], STATUS_HUES.crimson) <= 30);

  const emeraldOklch = ensureContrast(
    isDaylight ? 0.5 : 0.72,
    0.16,
    STATUS_HUES.emerald,
    surface1Rgb,
    4.5,
    isDaylight,
  );
  const amberOklch = ensureContrast(
    isDaylight ? 0.52 : 0.78,
    0.15,
    STATUS_HUES.amber,
    surface1Rgb,
    4.5,
    isDaylight,
  );
  const crimsonOklch = ensureContrast(
    isDaylight ? 0.52 : 0.68,
    0.19,
    STATUS_HUES.crimson,
    surface1Rgb,
    4.5,
    isDaylight,
  );

  const emeraldHex = rgbToHex(quantizeRgb(oklchToRgb(...emeraldOklch)));
  const amberHex = rgbToHex(quantizeRgb(oklchToRgb(...amberOklch)));
  const crimsonHex = rgbToHex(quantizeRgb(oklchToRgb(...crimsonOklch)));

  // Phase 2: Adaptive Coverlight Glass, Tonal Depth & Ambient Lighting
  const fieldMistRgba = isDaylight
    ? rgbToRgbaString(surface1Rgb, 0.74)
    : baseTheme === 'nothing'
      ? rgbToRgbaString(surface1Rgb, 0.78)
      : rgbToRgbaString(surface1Rgb, 0.68);

  const surfaceHighlight = isDaylight
    ? 'rgba(255, 255, 255, 0.72)'
    : baseTheme === 'nothing'
      ? 'rgba(255, 255, 255, 0.10)'
      : 'rgba(255, 255, 255, 0.08)';

  const glowRgb = accentSeed ? quantizeRgb(oklchToRgb(...accentSeed.oklch)) : accentSolidRgb;
  const surfaceGlow = isDaylight
    ? rgbToRgbaString(glowRgb, accentSeed ? 0.14 : 0.06)
    : baseTheme === 'nothing'
      ? rgbToRgbaString(glowRgb, accentSeed ? 0.22 : 0.08)
      : rgbToRgbaString(glowRgb, accentSeed ? 0.18 : 0.07);

  const shadowToneRgb = harsh
    ? quantizeRgb(
        oklchToRgb(isDaylight ? 0.22 : 0.05, Math.min(0.06, harsh.oklch[1] * 0.35), harsh.oklch[2]),
      )
    : isDaylight
      ? ([0.08, 0.11, 0.16] as [number, number, number])
      : ([0, 0, 0] as [number, number, number]);

  const surfaceShadow = isDaylight
    ? `0 1px 2px ${rgbToRgbaString(shadowToneRgb, 0.06)}, 0 4px 12px ${rgbToRgbaString(shadowToneRgb, 0.04)}`
    : `0 1px 2px ${rgbToRgbaString(shadowToneRgb, 0.4)}, 0 8px 24px ${rgbToRgbaString(shadowToneRgb, 0.28)}`;

  const hex: Record<string, string> = {
    'bg-canvas': rgbToHex(canvasRgb),
    'bg-sidebar': rgbToHex(sidebarRgb),
    'bg-surface-1': rgbToHex(surface1Rgb),
    'bg-surface-2': rgbToHex(surface2Rgb),
    'border-subtle': rgbToHex(borderSubtleRgb),
    'border-strong': rgbToHex(borderStrongRgb),
    'text-primary': rgbToHex(textPrimaryRgb),
    'text-secondary': rgbToHex(textSecondaryRgb),
    'accent-solid': rgbToHex(accentSolidRgb),
    'accent-hover': rgbToHex(accentHoverRgb),
    'accent-soft': rgbToHex(accentSoftRgb),
    'on-accent': rgbToHex(onAccentRgb),
    'accent-text': rgbToHex(accentTextRgb),
    'status-emerald': emeraldHex,
    'status-amber': amberHex,
    'status-crimson': crimsonHex,
  };

  const tokens: Record<string, string> = {
    // Semantic tokens
    '--bg-canvas': hex['bg-canvas'],
    '--bg-sidebar': hex['bg-sidebar'],
    '--bg-surface-1': hex['bg-surface-1'],
    '--bg-surface-2': hex['bg-surface-2'],
    '--border-subtle': hex['border-subtle'],
    '--border-strong': hex['border-strong'],
    '--text-primary': hex['text-primary'],
    '--text-secondary': hex['text-secondary'],
    '--accent-solid': hex['accent-solid'],
    '--accent-hover': hex['accent-hover'],
    '--accent-soft': hex['accent-soft'],
    '--on-accent': hex['on-accent'],
    '--accent-text': hex['accent-text'],
    '--status-emerald': emeraldHex,
    '--status-amber': amberHex,
    '--status-crimson': crimsonHex,
    '--status-pill-shield': statusPillShield ? '1' : '0',
    '--surface-highlight': surfaceHighlight,
    '--surface-glow': surfaceGlow,
    '--surface-shadow': surfaceShadow,
    '--accent-harsh': harsh ? harsh.hex : 'transparent',

    // Exact OKLCH diagnostics / advanced CSS usage
    '--accent-solid-oklch': fmtOklch(...accentSolidOklch),
    '--on-accent-oklch': fmtOklch(...onAccentOklch),

    // Bridge legacy --field-* tokens
    '--field-canvas': hex['bg-canvas'],
    '--field-surface': hex['bg-surface-1'],
    '--field-ink': hex['text-primary'],
    '--field-secondary': hex['text-secondary'],
    '--field-mist': fieldMistRgba,
    '--field-action': hex['accent-soft'],
    '--field-selection': hex['accent-soft'],
    '--field-focus': hex['accent-text'],
    '--field-contrast': hex['on-accent'],
    '--field-border': hex['border-strong'],
    '--field-divider': hex['border-subtle'],
    '--field-avatar': hex['bg-surface-2'],
    '--field-track': hex['border-strong'],
    '--ink': hex['text-primary'],
    '--secondary': hex['text-secondary'],
    '--focus': hex['accent-text'],
    '--divider': hex['border-subtle'],
  };

  return {
    baseTheme,
    config,
    hex,
    tokens,
    statusPillShield,
  };
}

export function applyThemeToElement(el: HTMLElement, resolved: ResolvedTheme): void {
  el.setAttribute('data-theme', resolved.baseTheme);
  el.style.colorScheme = resolved.baseTheme === 'daylight' ? 'light' : 'dark';
  for (const [prop, value] of Object.entries(resolved.tokens)) {
    el.style.setProperty(prop, value);
  }
}

function normalizeSeed(raw: unknown): ColorSeed | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<ColorSeed>;
  if (typeof candidate.hex === 'string') {
    const norm = normalizeHex(candidate.hex);
    if (!norm) return null;
    const oklch =
      Array.isArray(candidate.oklch) &&
      candidate.oklch.length === 3 &&
      candidate.oklch.every((n) => typeof n === 'number' && Number.isFinite(n))
        ? ([candidate.oklch[0], candidate.oklch[1], candidate.oklch[2]] as [number, number, number])
        : hexToOklch(norm);
    if (!oklch) return null;
    return {
      id: typeof candidate.id === 'string' && candidate.id.trim() ? candidate.id : 'custom',
      hex: norm,
      oklch,
    };
  }
  return null;
}

const DEFAULT_APPEARANCE: AppearanceConfig = {
  baseTheme: 'system',
  normalAccent: null,
  harshAccent: null,
  harshIntensity: 'harsh',
  monoControlsOnHarsh: false,
};

export function migrateAppearanceConfig(raw: unknown): AppearanceConfig {
  if (typeof raw === 'string') {
    const key = raw.trim().toLowerCase();
    if (key === 'midnight') {
      return {
        baseTheme: 'night',
        normalAccent: null,
        harshAccent: null,
        harshIntensity: 'harsh',
        monoControlsOnHarsh: false,
      };
    }
    if (key === 'dusk') {
      const cobalt = COLOR_PRESETS.find((p) => p.id === 'cobalt') ?? null;
      return {
        baseTheme: 'night',
        normalAccent: null,
        harshAccent: cobalt ? { ...cobalt, oklch: [...cobalt.oklch] } : null,
        harshIntensity: 'harsh',
        monoControlsOnHarsh: false,
      };
    }
    if (key === 'daylight' || key === 'day') {
      return { ...DEFAULT_APPEARANCE, baseTheme: 'daylight' };
    }
    if (key === 'nothing') {
      return { ...DEFAULT_APPEARANCE, baseTheme: 'nothing' };
    }
    if (key === 'night') {
      return { ...DEFAULT_APPEARANCE, baseTheme: 'night' };
    }
    if (key === 'system') {
      return { ...DEFAULT_APPEARANCE, baseTheme: 'system' };
    }
    return { ...DEFAULT_APPEARANCE };
  }

  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const rawBase =
      typeof obj.baseTheme === 'string' ? obj.baseTheme.trim().toLowerCase() : 'system';
    const baseTheme: BaseTheme =
      rawBase === 'daylight' || rawBase === 'day'
        ? 'daylight'
        : rawBase === 'night' || rawBase === 'midnight'
          ? 'night'
          : rawBase === 'nothing'
            ? 'nothing'
            : 'system';

    const harshIntensity: HarshIntensity = obj.harshIntensity === 'subtle' ? 'subtle' : 'harsh';
    return {
      baseTheme,
      normalAccent: normalizeSeed(obj.normalAccent),
      harshAccent: normalizeSeed(obj.harshAccent),
      harshIntensity,
      monoControlsOnHarsh: Boolean(obj.monoControlsOnHarsh),
      ...(obj.allowNothingCanvasTint !== undefined
        ? { allowNothingCanvasTint: Boolean(obj.allowNothingCanvasTint) }
        : {}),
    };
  }

  return { ...DEFAULT_APPEARANCE };
}
