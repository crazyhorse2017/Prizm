import {
  normalizeHex,
  isValidHex,
  parseRgbInput,
  parseHslInput,
  hexToRgb,
  rgbToHex,
  rgbToHsl,
  hslToRgb,
  rgbToHsv,
  hsvToRgb,
  rgbToHwb,
  hwbToRgb,
  rgbToCmyk,
  rgbToOklch,
  oklchToRgb,
  oklabDistance,
  contrastRatio,
  wcagLevel,
  recommendedTextColor,
  simulateColorblindness,
  generateHarmony,
  generateQuickCreatePalette,
  generateTintsAndShades,
  mixColorsWeighted,
  buildGradientCss,
  computeLinearGradientCoords,
  computeRadialGradientParams,
  describeColor,
  assignPaletteRoles,
  gradePalette,
} from '../../src/utils/colorMath.js';

export function register(test, assert) {
  test('HEX and RGB conversions match spec benchmarks and reject malformed inputs', () => {
    assert.equal(normalizeHex('ff00ff'), '#FF00FF');
    assert.equal(normalizeHex('#abc'), '#AABBCC');
    assert.equal(normalizeHex('#ZZZ'), null);
    assert.equal(isValidHex('#16A8D9'), true);
    assert.equal(isValidHex('#12345'), false);

    assert.deepEqual(hexToRgb('#16A8D9'), { r: 22, g: 168, b: 217 });
    assert.deepEqual(hexToRgb('#FF00FF'), { r: 255, g: 0, b: 255 });
    assert.equal(rgbToHex({ r: 22, g: 168, b: 217 }), '#16A8D9');

    assert.equal(parseRgbInput('rgb(999, -5, 12)'), null);
    assert.deepEqual(parseRgbInput('rgb(139, 117, 201)'), { r: 139, g: 117, b: 201 });
    assert.equal(parseHslInput('hsl(400, 120%, -10%)'), null);
    assert.deepEqual(parseHslInput('hsl(256, 44%, 62%)'), { h: 256, s: 44, l: 62 });
  });

  test('HSL, HSV, HWB, CMYK, and OKLCH conversions stay consistent', () => {
    const base = hexToRgb('#8B75C9');
    const hsl = rgbToHsl(base);
    assert.equal(hsl.h, 256);
    const backFromHsl = hslToRgb(hsl);
    assert.ok(Math.abs(backFromHsl.r - base.r) <= 2);
    assert.ok(Math.abs(backFromHsl.g - base.g) <= 2);
    assert.ok(Math.abs(backFromHsl.b - base.b) <= 2);

    const hsv = rgbToHsv(base);
    const backFromHsv = hsvToRgb(hsv);
    assert.ok(Math.abs(backFromHsv.r - base.r) <= 2);

    const hwb = rgbToHwb(base);
    const backFromHwb = hwbToRgb(hwb);
    assert.ok(Math.abs(backFromHwb.r - base.r) <= 2);

    assert.deepEqual(rgbToCmyk({ r: 255, g: 0, b: 0 }), { c: 0, m: 100, y: 100, k: 0 });

    const oklch = rgbToOklch(base);
    assert.ok(oklch.l > 55 && oklch.l < 70);
    const backFromOklch = oklchToRgb(oklch);
    assert.ok(Math.abs(backFromOklch.r - base.r) <= 3);
    assert.ok(Math.abs(backFromOklch.b - base.b) <= 3);

    assert.equal(oklabDistance('#8B75C9', '#8B75C9'), 0);
    assert.ok(oklabDistance('#8B75C9', '#945FC8') < oklabDistance('#8B75C9', '#22C55E'));
  });

  test('WCAG 2.1 contrast ratio, levels, and recommended text color are exact', () => {
    assert.equal(Number(contrastRatio('#000000', '#FFFFFF').toFixed(2)), 21);
    assert.equal(Number(contrastRatio('#8B75C9', '#8B75C9').toFixed(2)), 1);
    assert.equal(wcagLevel(21), 'AAA');
    assert.equal(wcagLevel(4.6), 'AA');
    assert.equal(wcagLevel(3.2), 'AA Large');
    assert.equal(wcagLevel(2.1), 'Fail');
    assert.equal(recommendedTextColor('#0B0F19'), '#FFFFFF');
    assert.equal(recommendedTextColor('#FFFFFF'), '#0B0F19');
  });

  test('Machado-Oliveira-Fernandes CVD matrices preserve neutrals and shift primaries', () => {
    for (const mode of ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia']) {
      assert.equal(simulateColorblindness('#FFFFFF', mode), '#FFFFFF');
      assert.equal(simulateColorblindness('#000000', mode), '#000000');
      assert.notEqual(simulateColorblindness('#FF0000', mode), '#FF0000');
    }
    assert.equal(simulateColorblindness('#8B75C9', 'normal'), '#8B75C9');
  });

  test('Harmonies, Quick Create, tints/shades, and weighted mixing handle normal and edge cases', () => {
    assert.equal(generateHarmony('#8B75C9', 'complementary').length, 2);
    assert.equal(generateHarmony('#8B75C9', 'analogous').length, 3);
    assert.equal(generateHarmony('#8B75C9', 'triadic').length, 3);
    assert.equal(generateHarmony('#8B75C9', 'split-complementary').length, 3);
    assert.equal(generateHarmony('#8B75C9', 'tetradic').length, 4);
    assert.equal(generateHarmony('#8B75C9', 'monochromatic').length, 5);

    for (const mode of ['complementary', 'analogous', 'triadic', 'split-complementary', 'tetradic', 'monochromatic']) {
      assert.equal(generateQuickCreatePalette('#8B75C9', mode).length, 5);
    }

    const ts = generateTintsAndShades('#8B75C9');
    assert.equal(ts.length, 11);
    assert.ok(ts.includes('#8B75C9'));

    const zeroMix = mixColorsWeighted([
      { id: '1', hex: '#FF0000', weight: 0 },
      { id: '2', hex: '#0000FF', weight: 0 },
    ]);
    assert.match(zeroMix, /^#[0-9A-F]{6}$/);
    assert.equal(mixColorsWeighted([{ id: '1', hex: '#16A8D9', weight: 100 }]), '#16A8D9');
  });

  test('Gradient CSS builder sorts stops and canvas coords match CSS geometry', () => {
    const css = buildGradientCss({
      type: 'linear',
      angle: 135,
      radialShape: 'ellipse',
      centerX: 50,
      centerY: 50,
      stops: [
        { id: 'b', color: '#00FF00', position: 80 },
        { id: 'a', color: '#FF0000', position: 20 },
      ],
    });
    assert.ok(css.startsWith('linear-gradient(135deg, #FF0000 20%, #00FF00 80%)'));

    const coords = computeLinearGradientCoords(90, 1600, 900);
    assert.ok(Math.abs(coords.x0 - 0) < 1 && Math.abs(coords.x1 - 1600) < 1);
    assert.ok(Math.abs(coords.y0 - 450) < 1 && Math.abs(coords.y1 - 450) < 1);

    const radial = computeRadialGradientParams('circle', 50, 50, 1600, 900);
    assert.equal(radial.cx, 800);
    assert.equal(radial.cy, 450);
    assert.ok(radial.rx === radial.ry && radial.rx > 0);
  });

  test('Rule-based color description, palette role mapping, and Palette Grader work accurately', () => {
    const sky = describeColor('#16A8D9');
    assert.equal(sky.family, 'Cyan');
    assert.equal(sky.temperature, 'Cool');

    const rolesFromTwo = assignPaletteRoles(['#0B0F19', '#8B75C9']);
    assert.ok(contrastRatio(rolesFromTwo.text, rolesFromTwo.background) >= 4.5);

    const grade = gradePalette(['#0B0F19', '#181F2E', '#8B75C9', '#E0AF68', '#E5E7EB']);
    assert.ok(grade.bestContrast >= 10);
    assert.ok(grade.score >= 70);
  });
}
