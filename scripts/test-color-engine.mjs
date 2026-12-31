import assert from 'node:assert/strict';
import {
  COLOR_PRESETS,
  contrastRatio,
  hexToOklch,
  hueDelta,
  maxGamutChroma,
  migrateAppearanceConfig,
  normalizeHex,
  oklchToHex,
  oklchToRgb,
  resolveTheme,
  rgbToOklch,
} from '../src/lib/colorEngine.ts';

function hexToRgb(hex) {
  const norm = normalizeHex(hex);
  assert.ok(norm, `Expected valid hex, got ${hex}`);
  return [
    parseInt(norm.slice(1, 3), 16) / 255,
    parseInt(norm.slice(3, 5), 16) / 255,
    parseInt(norm.slice(5, 7), 16) / 255,
  ];
}

let passed = 0;
function check(label, fn) {
  fn();
  passed += 1;
}

// 1. Hex normalization & invalid handling
check('normalizeHex short form', () => {
  assert.equal(normalizeHex('#f60'), '#FF6600');
  assert.equal(normalizeHex('f60'), '#FF6600');
  assert.equal(normalizeHex(' #3b82f6 '), '#3B82F6');
});

check('normalizeHex invalid inputs', () => {
  assert.equal(normalizeHex(''), null);
  assert.equal(normalizeHex('#12'), null);
  assert.equal(normalizeHex('#12345'), null);
  assert.equal(normalizeHex('#GGGGGG'), null);
  assert.equal(normalizeHex('not-a-color'), null);
});

// 2. Round-trip color conversion & gamut search
check('OKLCH <-> RGB round-trip for presets', () => {
  for (const preset of COLOR_PRESETS) {
    const oklch = hexToOklch(preset.hex);
    assert.ok(oklch, `hexToOklch failed for ${preset.id}`);
    const backHex = oklchToHex(oklch[0], oklch[1], oklch[2]);
    const a = hexToRgb(preset.hex);
    const b = hexToRgb(backHex);
    assert.ok(Math.abs(a[0] - b[0]) <= 2 / 255, `R mismatch for ${preset.id}`);
    assert.ok(Math.abs(a[1] - b[1]) <= 2 / 255, `G mismatch for ${preset.id}`);
    assert.ok(Math.abs(a[2] - b[2]) <= 2 / 255, `B mismatch for ${preset.id}`);

    const rgb = oklchToRgb(preset.oklch[0], preset.oklch[1], preset.oklch[2]);
    const round = rgbToOklch(rgb[0], rgb[1], rgb[2]);
    assert.ok(round[0] >= 0 && round[0] <= 1);
    assert.ok(maxGamutChroma(0.65, preset.oklch[2]) > 0.05);
  }
});

// 3. Preset list integrity
check('8 exact color presets exist', () => {
  assert.equal(COLOR_PRESETS.length, 8);
  assert.deepEqual(
    COLOR_PRESETS.map((p) => p.id),
    ['solar', 'cobalt', 'signal', 'pulse', 'ultraviolet', 'acid', 'amber', 'cyan'],
  );
});

// 4. Exhaustive matrix: 3 resolved base themes x 8 presets x 4 combinatorial modes x 2 intensities
const baseThemes = ['daylight', 'night', 'nothing'];
const intensities = ['subtle', 'harsh'];
const modes = [
  {
    name: 'normal-only',
    pick: (p) => ({ normalAccent: p, harshAccent: null, monoControlsOnHarsh: false }),
  },
  {
    name: 'harsh-only',
    pick: (p) => ({ normalAccent: null, harshAccent: p, monoControlsOnHarsh: false }),
  },
  {
    name: 'same-both',
    pick: (p) => ({ normalAccent: p, harshAccent: p, monoControlsOnHarsh: false }),
  },
  {
    name: 'harsh-mono',
    pick: (p) => ({ normalAccent: null, harshAccent: p, monoControlsOnHarsh: true }),
  },
];

let matrixCount = 0;
for (const baseTheme of baseThemes) {
  for (const preset of COLOR_PRESETS) {
    for (const mode of modes) {
      for (const harshIntensity of intensities) {
        const config = {
          baseTheme,
          ...mode.pick(preset),
          harshIntensity,
        };
        const label = `${baseTheme} / ${preset.id} / ${mode.name} / ${harshIntensity}`;
        check(label, () => {
          const resolved = resolveTheme(config, false);
          assert.equal(resolved.baseTheme, baseTheme);

          const canvasRgb = hexToRgb(resolved.hex['bg-canvas']);
          const s1Rgb = hexToRgb(resolved.hex['bg-surface-1']);
          const textPrimaryRgb = hexToRgb(resolved.hex['text-primary']);
          const textSecondaryRgb = hexToRgb(resolved.hex['text-secondary']);
          const accentSolidRgb = hexToRgb(resolved.hex['accent-solid']);
          const onAccentRgb = hexToRgb(resolved.hex['on-accent']);
          const accentTextRgb = hexToRgb(resolved.hex['accent-text']);

          // Hard WCAG checks
          assert.ok(
            contrastRatio(textPrimaryRgb, canvasRgb) >= 7.0,
            `${label}: text-primary vs canvas < 7.0 (${contrastRatio(textPrimaryRgb, canvasRgb).toFixed(2)})`,
          );
          assert.ok(
            contrastRatio(textPrimaryRgb, s1Rgb) >= 7.0,
            `${label}: text-primary vs surface1 < 7.0 (${contrastRatio(textPrimaryRgb, s1Rgb).toFixed(2)})`,
          );
          assert.ok(
            contrastRatio(textSecondaryRgb, canvasRgb) >= 4.5,
            `${label}: text-secondary vs canvas < 4.5 (${contrastRatio(textSecondaryRgb, canvasRgb).toFixed(2)})`,
          );
          assert.ok(
            contrastRatio(textSecondaryRgb, s1Rgb) >= 4.5,
            `${label}: text-secondary vs surface1 < 4.5 (${contrastRatio(textSecondaryRgb, s1Rgb).toFixed(2)})`,
          );
          assert.ok(
            contrastRatio(onAccentRgb, accentSolidRgb) >= 4.5,
            `${label}: on-accent vs accent-solid < 4.5 (${contrastRatio(onAccentRgb, accentSolidRgb).toFixed(2)})`,
          );
          assert.ok(
            contrastRatio(accentTextRgb, s1Rgb) >= 4.5,
            `${label}: accent-text vs surface1 < 4.5 (${contrastRatio(accentTextRgb, s1Rgb).toFixed(2)})`,
          );

          // OLED lock for nothing
          if (baseTheme === 'nothing') {
            assert.equal(
              resolved.hex['bg-canvas'],
              '#000000',
              `${label}: nothing must lock bg-canvas to #000000`,
            );
          }

          // Lightness guardrails
          const canvasL = rgbToOklch(...canvasRgb)[0];
          const s1L = rgbToOklch(...s1Rgb)[0];
          if (baseTheme === 'daylight') {
            assert.ok(
              canvasL >= 0.91,
              `${label}: daylight canvas L too low (${canvasL.toFixed(3)})`,
            );
          }
          if (baseTheme === 'night') {
            assert.ok(canvasL <= 0.24, `${label}: night canvas L too high (${canvasL.toFixed(3)})`);
          }
          assert.ok(
            Math.abs(s1L - canvasL) >= 0.03,
            `${label}: surface1/canvas separation too small (${Math.abs(s1L - canvasL).toFixed(3)})`,
          );

          // Status pill shield check
          const expectedShield =
            config.harshAccent !== null &&
            [155, 75, 22].some((sh) => hueDelta(config.harshAccent.oklch[2], sh) <= 30);
          assert.equal(
            resolved.statusPillShield,
            expectedShield,
            `${label}: statusPillShield mismatch`,
          );
          assert.equal(resolved.tokens['--status-pill-shield'], expectedShield ? '1' : '0');

          // Phase 2 ambient/glass tokens present
          assert.ok(resolved.tokens['--field-mist'].startsWith('rgba('));
          assert.ok(resolved.tokens['--surface-highlight']);
          assert.ok(resolved.tokens['--surface-glow']);
          assert.ok(resolved.tokens['--surface-shadow']);
        });
        matrixCount += 1;
      }
    }
  }
}

// 5. Legacy migrations
check('migrateAppearanceConfig midnight', () => {
  const migrated = migrateAppearanceConfig('midnight');
  assert.deepEqual(migrated, {
    baseTheme: 'night',
    normalAccent: null,
    harshAccent: null,
    harshIntensity: 'harsh',
    monoControlsOnHarsh: false,
  });
});

check('migrateAppearanceConfig dusk', () => {
  const migrated = migrateAppearanceConfig('dusk');
  assert.equal(migrated.baseTheme, 'night');
  assert.equal(migrated.normalAccent, null);
  assert.equal(migrated.harshAccent?.id, 'cobalt');
  assert.equal(migrated.harshIntensity, 'harsh');
  assert.equal(migrated.monoControlsOnHarsh, false);
});

check('migrateAppearanceConfig day/daylight/nothing/system', () => {
  assert.equal(migrateAppearanceConfig('daylight').baseTheme, 'daylight');
  assert.equal(migrateAppearanceConfig('day').baseTheme, 'daylight');
  assert.equal(migrateAppearanceConfig('nothing').baseTheme, 'nothing');
  assert.equal(migrateAppearanceConfig('system').baseTheme, 'system');
});

check('allowNothingCanvasTint permits subtle tint', () => {
  const solar = COLOR_PRESETS.find((p) => p.id === 'solar');
  const resolved = resolveTheme({
    baseTheme: 'nothing',
    normalAccent: null,
    harshAccent: solar,
    harshIntensity: 'harsh',
    monoControlsOnHarsh: false,
    allowNothingCanvasTint: true,
  });
  assert.notEqual(resolved.hex['bg-canvas'], '#000000');
});

console.log(`PASS: ${passed} checks (${matrixCount} combinatorial theme matrix cases)`);
