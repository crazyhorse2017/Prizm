import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzePaletteAccessibility,
  buildGradientCss,
  describeColor,
  generateFiveColorHarmony,
  generateHarmony,
  generateShades,
  generateTints,
  getAllColorFormats,
  getContrastRatio,
  getRecommendedTextColor,
  hexToRgb,
  hwbToRgb,
  isValidHex,
  mixColors,
  normalizeHex,
  rgbToCmyk,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
  rgbToHwb,
  rgbToOklch,
  simulateColorblindness,
} from './colorMath';

test('HEX and RGB conversions match specification examples', () => {
  assert.equal(isValidHex('#16A8D9'), true);
  assert.equal(isValidHex('FF00FF'), true);
  assert.equal(isValidHex('#ZZZ'), false);
  assert.equal(normalizeHex('abc'), '#AABBCC');

  const cyanRgb = hexToRgb('#16A8D9');
  assert.deepEqual(cyanRgb, { r: 22, g: 168, b: 217 });
  assert.equal(rgbToHex(cyanRgb), '#16A8D9');

  const magentaRgb = hexToRgb('#FF00FF');
  assert.deepEqual(magentaRgb, { r: 255, g: 0, b: 255 });
});

test('HSL, HSV, HWB, CMYK, and OKLCH conversions stay consistent', () => {
  const red = { r: 255, g: 0, b: 0 };
  assert.deepEqual(rgbToHsl(red), { h: 0, s: 100, l: 50 });
  assert.deepEqual(rgbToHsv(red), { h: 0, s: 100, v: 100 });
  assert.deepEqual(rgbToHwb(red), { h: 0, w: 0, b: 0 });
  assert.deepEqual(rgbToCmyk(red), { c: 0, m: 100, y: 100, k: 0 });

  const hwbRoundTrip = hwbToRgb({ h: 210, w: 20, b: 10 });
  assert.ok(Math.abs(rgbToHwb(hwbRoundTrip).w - 20) <= 1);
  assert.ok(Math.abs(rgbToHwb(hwbRoundTrip).b - 10) <= 1);

  const oklchWhite = rgbToOklch({ r: 255, g: 255, b: 255 });
  assert.equal(oklchWhite.l, 100);
  assert.ok(oklchWhite.c < 0.005);

  const formats = getAllColorFormats('#8B75C9');
  assert.equal(formats.formatted.hex, '#8B75C9');
  assert.equal(formats.formatted.rgb, 'rgb(139, 117, 201)');
});

test('WCAG contrast ratio and recommended text color calculations are exact', () => {
  assert.equal(getContrastRatio('#000000', '#FFFFFF'), 21);
  assert.equal(getContrastRatio('#16A8D9', '#16A8D9'), 1);
  assert.equal(getRecommendedTextColor('#0B0F19'), '#FFFFFF');
  assert.equal(getRecommendedTextColor('#FFFFFF'), '#0B0F19');
});

test('Colorblindness simulation preserves white/black and alters chromatic primaries', () => {
  assert.equal(simulateColorblindness('#FFFFFF', 'deuteranopia'), '#FFFFFF');
  assert.equal(simulateColorblindness('#000000', 'protanopia'), '#000000');
  assert.notEqual(simulateColorblindness('#FF0000', 'protanopia'), '#FF0000');
  const achro = hexToRgb(simulateColorblindness('#FF0000', 'achromatopsia'));
  assert.equal(achro.r, achro.g);
  assert.equal(achro.g, achro.b);
});

test('Harmony, tints, shades, and color mixing produce valid outputs', () => {
  const comp = generateHarmony('#FF0000', 'complementary');
  assert.equal(comp.length, 2);
  assert.equal(comp[1], '#00FFFF');

  const tri = generateHarmony('#FF0000', 'triadic');
  assert.deepEqual(tri, ['#FF0000', '#00FF00', '#0000FF']);

  const five = generateFiveColorHarmony('#8B75C9', 'analogous');
  assert.equal(five.length, 5);

  assert.equal(generateTints('#8B75C9', 5).length, 5);
  assert.equal(generateShades('#8B75C9', 5).length, 5);

  const mixedBW = mixColors([
    { color: '#000000', weight: 50 },
    { color: '#FFFFFF', weight: 50 },
  ]);
  assert.notEqual(mixedBW, '#000000');
  assert.notEqual(mixedBW, '#FFFFFF');
});

test('Describe color & palette analyzer & gradient CSS builder work accurately', () => {
  const info = describeColor('#16A8D9');
  assert.equal(info.family, 'Cyan');
  assert.equal(info.temperature, 'Cool');

  const analysis = analyzePaletteAccessibility(['#0B0F19', '#FFFFFF', '#8B75C9']);
  assert.equal(analysis.maxContrast > 15, true);

  const linearCss = buildGradientCss({
    type: 'linear',
    angle: 135,
    stops: [
      { id: '1', color: '#8B75C9', position: 0 },
      { id: '2', color: '#16A8D9', position: 100 },
    ],
  });
  assert.equal(linearCss, 'linear-gradient(135deg, #8B75C9 0%, #16A8D9 100%)');

  const radialCss = buildGradientCss({
    type: 'radial',
    angle: 90,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { id: '2', color: '#65BFA5', position: 100 },
      { id: '1', color: '#E58B72', position: 0 },
    ],
  });
  assert.equal(radialCss, 'radial-gradient(circle at center, #E58B72 0%, #65BFA5 100%)');
});

import { computeLinearGradientCoords, computeRadialGradientCoords } from './colorMath';

test('Gradient canvas coordinates match CSS linear and radial geometry', () => {
  // 90deg = left to right across 1600x900
  const horiz = computeLinearGradientCoords(1600, 900, 90);
  assert.ok(Math.abs(horiz.x0 - 0) < 0.01);
  assert.ok(Math.abs(horiz.x1 - 1600) < 0.01);
  assert.ok(Math.abs(horiz.y0 - 450) < 0.01);
  assert.ok(Math.abs(horiz.y1 - 450) < 0.01);

  // 180deg = top to bottom
  const vert = computeLinearGradientCoords(1600, 900, 180);
  assert.ok(Math.abs(vert.y0 - 0) < 0.01);
  assert.ok(Math.abs(vert.y1 - 900) < 0.01);

  // Radial center
  const radCenter = computeRadialGradientCoords(1600, 900, 'center');
  assert.equal(radCenter.cx, 800);
  assert.equal(radCenter.cy, 450);
  assert.ok(Math.abs(radCenter.radiusCircle - Math.hypot(800, 450)) < 0.01);

  // Radial top left
  const radTL = computeRadialGradientCoords(1600, 900, 'top left');
  assert.equal(radTL.cx, 0);
  assert.equal(radTL.cy, 0);
  assert.ok(Math.abs(radTL.radiusCircle - Math.hypot(1600, 900)) < 0.01);
});

import {
  analyzeGamutAndPrint,
  buildContrastMatrix,
  findMaxSrgbChroma,
  generateOklchScale,
  getApcaContrast,
  isOklchInSrgbGamut,
} from './colorMath';

test('OKLCH 50-950 scale, APCA scoring, wide-gamut P3/print, and conic/mesh gradients work accurately', () => {
  const scale = generateOklchScale('#8B75C9');
  assert.equal(scale.length, 11);
  assert.equal(scale[0].step, 50);
  assert.equal(scale[10].step, 950);
  assert.ok(scale[0].oklch.l > scale[5].oklch.l);
  assert.ok(scale[5].oklch.l > scale[10].oklch.l);

  const apcaDarkOnWhite = getApcaContrast('#000000', '#FFFFFF');
  assert.ok(apcaDarkOnWhite.absLc >= 100);
  assert.equal(apcaDarkOnWhite.polarity, 'BoW');

  const apcaSame = getApcaContrast('#8B75C9', '#8B75C9');
  assert.equal(apcaSame.absLc, 0);

  const matrix = buildContrastMatrix(['#0B0F19', '#8B75C9', '#FFFFFF']);
  assert.equal(matrix.length, 3);
  assert.equal(matrix[0].length, 3);

  assert.equal(isOklchInSrgbGamut({ l: 75, c: 0.34, h: 145 }), false);
  const maxC = findMaxSrgbChroma(78, 148);
  assert.ok(maxC > 0.1 && maxC < 0.32);

  const wide = analyzeGamutAndPrint('#00FF88', { l: 78, c: 0.32, h: 148 });
  assert.equal(wide.inSrgbGamut, false);
  assert.ok(wide.chromaClipped > 0);
  assert.ok(wide.linearSrgb.r < 0 || wide.linearSrgb.g > 1 || wide.linearSrgb.b < 0);
  assert.ok(wide.p3Css.startsWith('color(display-p3'));
  assert.ok(wide.printDeltaE >= 0);

  const conic = buildGradientCss({
    type: 'conic',
    angle: 45,
    radialPosition: 'center',
    stops: [
      { id: '1', color: '#8B75C9', position: 0 },
      { id: '2', color: '#16A8D9', position: 100 },
    ],
  });
  assert.equal(conic, 'conic-gradient(from 45deg at center, #8B75C9 0%, #16A8D9 100%)');

  const mesh = buildGradientCss({
    type: 'mesh',
    angle: 0,
    stops: [
      { id: '1', color: '#8B75C9', position: 0 },
      { id: '2', color: '#16A8D9', position: 100 },
    ],
  });
  assert.ok(mesh.includes('radial-gradient(circle at'));
});

