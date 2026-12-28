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
