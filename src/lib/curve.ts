import tokens from './tokens.json';

type Corner = boolean | number;
export type ToggleCurve = Corner | { on: Corner; off: Corner };

export function toggleCurve(value: ToggleCurve | undefined, checked: boolean) {
  return typeof value === 'object' ? value[checked ? 'on' : 'off'] : value;
}

export function exponent(value: number) {
  return Number.isFinite(value) ? Math.max(2, Math.min(6, value)) : tokens.shape.squareExponent;
}

// CSS superellipse(k) uses a mathematical exponent of 2^k.
// Keep the same corner extent on wide controls so their straight edges stay flat.
export function curve(value: boolean | number | undefined, radius: number) {
  if (value === undefined || value === false) return {};
  const n = exponent(value === true ? tokens.shape.squareExponent : value);
  return {
    'data-field-curve': n,
    style: `--field-radius:${radius}px;--field-power:${Math.log2(n)};border-radius:var(--field-corner,${(radius * 2) / n}px)`,
  };
}

export function outline(power: number, x = 50, y = 50, radius = 50) {
  const n = exponent(power);
  const curve = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / n);
  return Array.from({ length: 160 }, (_, i) => {
    const a = (i * Math.PI) / 80;
    return [x + radius * curve(Math.cos(a)), y + radius * curve(Math.sin(a))]
      .map((v) => v.toFixed(3))
      .join(',');
  }).join(' ');
}

/**
 * Data-URI SVG mask for exact superellipse clipping in browsers without
 * CSS `corner-shape: superellipse()`. Best suited to square or near-square surfaces.
 */
export function superellipseMask(power: number = tokens.shape.squareExponent) {
  const pts = outline(power, 50, 50, 50);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="${pts}" fill="#000"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * CSS `clip-path: polygon(...)` string for exact superellipse clipping in browsers
 * without CSS `corner-shape: superellipse()`.
 */
export function superellipseClipPath(power: number = tokens.shape.squareExponent) {
  const pts = outline(power, 50, 50, 50)
    .split(' ')
    .map((pair) => {
      const [x, y] = pair.split(',');
      return `${x}% ${y}%`;
    })
    .join(',');
  return `polygon(${pts})`;
}

/**
 * Aspect-ratio-aware CSS `clip-path: polygon(...)` using `|x|^n + |y|^n = 1`
 * for each corner so wide controls keep flat straight edges without stretching.
 */
export function superellipseCorners(
  width: number,
  height: number,
  radius: number,
  power: number = tokens.shape.squareExponent,
  segments = 16,
) {
  const w = Math.max(0, width);
  const h = Math.max(0, height);
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  if (w === 0 || h === 0 || r === 0) return '';
  const n = exponent(power);
  const p = 2 / n;
  const pts: string[] = [];
  const push = (x: number, y: number) => pts.push(`${x.toFixed(2)}px ${y.toFixed(2)}px`);

  // Top-left: (0, r) -> (r, 0)
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * (Math.PI / 2);
    push(r - r * Math.cos(t) ** p, r - r * Math.sin(t) ** p);
  }
  // Top-right: (w - r, 0) -> (w, r)
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * (Math.PI / 2);
    push(w - r + r * Math.sin(t) ** p, r - r * Math.cos(t) ** p);
  }
  // Bottom-right: (w, h - r) -> (w - r, h)
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * (Math.PI / 2);
    push(w - r + r * Math.cos(t) ** p, h - r + r * Math.sin(t) ** p);
  }
  // Bottom-left: (r, h) -> (0, h - r)
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * (Math.PI / 2);
    push(r - r * Math.sin(t) ** p, h - r + r * Math.cos(t) ** p);
  }
  return `polygon(${pts.join(',')})`;
}

export type SuperellipseFallbackOptions = {
  radius?: number;
  power?: number;
  segments?: number;
};

/**
 * Svelte action that applies a manual mathematical superellipse clip-path fallback
 * via `ResizeObserver` only when CSS `corner-shape: superellipse(2)` is unsupported.
 * Zero overhead in Chromium 139+ / native corner-shape browsers.
 */
export function superellipseFallback(node: HTMLElement, options: SuperellipseFallbackOptions = {}) {
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
    if (CSS.supports('corner-shape', 'superellipse(2)')) {
      return {};
    }
  }
  if (typeof ResizeObserver === 'undefined') return {};

  let current = options;
  const resolve = () => {
    const style = getComputedStyle(node);
    const radiusRaw = current.radius ?? parseFloat(style.getPropertyValue('--field-radius'));
    const attrRaw = parseFloat(node.getAttribute('data-field-curve') ?? '');
    const powerVar = parseFloat(style.getPropertyValue('--field-power'));
    const powerRaw =
      current.power ??
      (Number.isFinite(attrRaw) ? attrRaw : Number.isFinite(powerVar) ? 2 ** powerVar : undefined);
    return {
      radius: Number.isFinite(radiusRaw) ? radiusRaw : 16,
      power:
        powerRaw !== undefined && Number.isFinite(powerRaw)
          ? powerRaw
          : tokens.shape.squareExponent,
      segments: current.segments ?? 16,
    };
  };

  const apply = (width: number, height: number) => {
    const { radius, power, segments } = resolve();
    const polygon = superellipseCorners(width, height, radius, power, segments);
    if (polygon) {
      node.style.clipPath = polygon;
      node.setAttribute('data-field-fallback', 'true');
    }
  };

  const observer = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    const { width, height } = entry.contentRect;
    apply(width, height);
  });
  observer.observe(node);

  return {
    update(next: SuperellipseFallbackOptions = {}) {
      current = next;
      const rect = node.getBoundingClientRect();
      apply(rect.width, rect.height);
    },
    destroy() {
      observer.disconnect();
      node.style.removeProperty('clip-path');
      node.removeAttribute('data-field-fallback');
    },
  };
}
