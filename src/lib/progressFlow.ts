export type Wave = {
  wavelength: number;
  amplitude: number;
  /** Percentage of the segment over which the wave settles toward its outer edge. */
  taper: number;
};

export const waves = {
  Wave: { wavelength: 48, amplitude: 6, taper: 0 },
  Ripple: { wavelength: 28, amplitude: 3, taper: 0 },
  'Long wave': { wavelength: 144, amplitude: 4.5, taper: 0 },
  'Tapered wave': { wavelength: 144, amplitude: 4.5, taper: 75 },
  Flat: { wavelength: 48, amplitude: 0, taper: 0 },
} as const;

export type WavePreset = keyof typeof waves;
export const progressPresets = {
  Classic: ['Wave', 'Flat'],
  Continuous: ['Wave', 'Wave'],
  Swell: ['Wave', 'Long wave'],
  Settle: ['Wave', 'Tapered wave'],
  Ripples: ['Ripple', 'Ripple'],
  Build: ['Flat', 'Wave'],
  Still: ['Flat', 'Flat'],
} as const satisfies Record<string, readonly [WavePreset, WavePreset]>;

export type ProgressFlow = {
  preset?: keyof typeof progressPresets;
  before?: Partial<Wave>;
  after?: Partial<Wave>;
  thickness?: number;
  reverse?: boolean;
};

function limit(n: number | undefined, fallback: number, min: number, max: number) {
  return n !== undefined && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function resolve(base: Wave, custom?: Partial<Wave>): Wave {
  return {
    wavelength: limit(custom?.wavelength, base.wavelength, 20, 240),
    amplitude: limit(custom?.amplitude, base.amplitude, 0, 12),
    taper: limit(custom?.taper, base.taper, 0, 100),
  };
}

export function resolveFlow(flow: ProgressFlow, style: 'flat' | 'match' | 'long' | 'tapered') {
  const legacy = {
    flat: 'Classic',
    match: 'Continuous',
    long: 'Swell',
    tapered: 'Settle',
  } as const;
  const [a, b] = progressPresets[flow.preset ?? legacy[style]];
  const before = resolve(waves[a], flow.before);
  const after = resolve(style === 'match' && !flow.preset ? before : waves[b], flow.after);
  return { before, after, thickness: limit(flow.thickness, 6, 2, 8) };
}

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

// Integrate the changing frequency across the join, so both paths share one
// phase even when one side has much longer waves. Phase is measured in cycles.
export function rail(
  before: Wave,
  after: Wave,
  split: number,
  end: number,
  phase: number,
  fillEnd = split,
  restStart = split,
) {
  const left = before.amplitude ? 1 / before.wavelength : 1 / after.wavelength;
  const right = after.amplitude ? 1 / after.wavelength : left;
  const blend = Math.min(32, before.wavelength / 2, after.wavelength / 2);
  const start = before.amplitude ? split - (after.amplitude ? blend / 2 : blend) : split;
  const width = before.amplitude ? blend : blend / 2;
  const step = Math.min(6, before.wavelength / 8, after.wavelength / 8);
  function height(x: number) {
    const u = (x - start) / width;
    const t = clamp(u);
    const integral = width * (t ** 3 * (1 - t / 2) + Math.max(0, u - 1));
    const angle = 2 * Math.PI * (x * left + (right - left) * integral - phase);
    let amplitude = before.amplitude + (after.amplitude - before.amplitude) * smooth(t);

    const leading = x < split;
    const taper = leading ? before.taper : after.taper;
    if (taper) {
      const distance = Math.abs(x - split);
      const reach = ((leading ? split - 4 : end - split) * taper) / 100;
      amplitude *= smooth(clamp((reach - distance) / Math.max(1, reach * 0.72)));
    }
    return 10 - amplitude * Math.sin(angle);
  }
  function path(from: number, to: number, flat: boolean) {
    if (flat) return `M${from} 10H${to}`;
    let d = `M${from} ${height(from)}`;
    const slope = (x: number) => (height(x + 0.01) - height(x - 0.01)) / 0.02;
    let y = height(from),
      m = slope(from);
    for (let x = from; x < to; x += step) {
      const next = Math.min(x + step, to);
      const h = (next - x) / 3;
      const nextY = height(next),
        nextM = slope(next);
      d += `C${x + h} ${y + h * m} ${next - h} ${nextY - h * nextM} ${next} ${nextY}`;
      y = nextY;
      m = nextM;
    }
    return d;
  }
  return {
    fill: path(4, fillEnd, !before.amplitude),
    remaining: path(restStart, end, !after.amplitude),
    offset: height(split) - 10,
  };
}
