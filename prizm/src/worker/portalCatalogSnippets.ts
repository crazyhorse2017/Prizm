import type { PortalCatalogItemDefinition } from './portalCatalog.ts';

/**
 * Snippets batch 1 of the 120-product catalog (src/data/marketplaceCatalog.ts): ten dependency-free
 * JavaScript modules. Server-only, like portalCatalog.ts. Behaviour is tested in
 * tests/suites/marketplaceSnippets.test.ts. Prices are placeholders until the owner approves them.
 */
export const SNIPPET_ITEMS_BATCH_1: readonly PortalCatalogItemDefinition[] = [
  {
    id: "universal-color-conversion-functions",
    title: "Universal Color Conversion Functions",
    label: "Color Conversion - Prizm",
    category: 'snippet',
    description: "Lightweight utilities for converting between HEX, RGB, HSL, HSV, LAB, LCH, OKLab, and OKLCH color spaces.",
    tagline: "One convert() call between eight color spaces, no dependencies.",
    badge: "Package · Color Math",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM", "CIE Lab", "OKLab"],
    tags: ["color", "conversion", "oklch", "lab"],
    previewColors: ["#8B75C9", "#E89378", "#65BFA5"],
    files: {
      "package.json": `{
  "name": "@prizm-color/convert",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/colorConvert.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/colorConvert.js": `// Channels: rgb 0-255, hsl/hsv saturation and lightness 0-100, hue 0-360,
// lab/lch L 0-100, oklab/oklch L 0-1.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const normHue = (h) => ((h % 360) + 360) % 360;

// Hex
export function parseHex(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h)) throw new Error('Invalid hex color: ' + hex);
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
}

export function toHex({ r, g, b, a = 1 }) {
  const c = (v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b) + (a < 1 ? c(a * 255) : '');
}

// Hue shared by HSL and HSV
function hueOf(r, g, b, max, d) {
  if (!d) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return normHue(h * 60);
}

// HSL
export function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return { h: hueOf(r, g, b, max, d), s: s * 100, l: l * 100 };
}

export function hslToRgb({ h, s, l }) {
  h = normHue(h); s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return { r: f(0), g: f(8), b: f(4) };
}

// HSV
export function rgbToHsv({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  return { h: hueOf(r, g, b, max, d), s: max ? (d / max) * 100 : 0, v: max * 100 };
}

export function hsvToRgb({ h, s, v }) {
  h = normHue(h); s /= 100; v /= 100;
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return { r: f(5), g: f(3), b: f(1) };
}

// sRGB transfer curve
const toLinear = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.sign(c) * Math.abs(c) ** (1 / 2.4) - 0.055);

// CIE Lab (D65)
const WHITE = [0.95047, 1, 1.08883];
const EPS = 216 / 24389;
const KAPPA = 24389 / 27;

export function rgbToLab({ r, g, b }) {
  const R = toLinear(r), G = toLinear(g), B = toLinear(b);
  const xyz = [
    0.4124564 * R + 0.3575761 * G + 0.1804375 * B,
    0.2126729 * R + 0.7151522 * G + 0.072175 * B,
    0.0193339 * R + 0.119192 * G + 0.9503041 * B,
  ];
  const [fx, fy, fz] = xyz.map((v, i) => {
    const t = v / WHITE[i];
    return t > EPS ? Math.cbrt(t) : (KAPPA * t + 16) / 116;
  });
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

export function labToRgb({ L, a, b }) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const inv = (f) => (f ** 3 > EPS ? f ** 3 : (116 * f - 16) / KAPPA);
  const X = inv(fx) * WHITE[0];
  const Y = (L > KAPPA * EPS ? fy ** 3 : L / KAPPA) * WHITE[1];
  const Z = inv(fz) * WHITE[2];
  return {
    r: fromLinear(3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z),
    g: fromLinear(-0.969266 * X + 1.8760108 * Y + 0.041556 * Z),
    b: fromLinear(0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z),
  };
}

// Polar forms: LCH from Lab, OKLCH from OKLab
const toPolar = (L, a, b) => ({ L, C: Math.hypot(a, b), H: normHue((Math.atan2(b, a) * 180) / Math.PI) });
const fromPolar = (L, C, H) => ({ L, a: C * Math.cos((H * Math.PI) / 180), b: C * Math.sin((H * Math.PI) / 180) });

export const labToLch = ({ L, a, b }) => toPolar(L, a, b);
export const lchToLab = ({ L, C, H }) => fromPolar(L, C, H);

// OKLab (Bjorn Ottosson)
export function rgbToOklab({ r, g, b }) {
  const R = toLinear(r), G = toLinear(g), B = toLinear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

export function oklabToRgb({ L, a, b }) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
}

export const oklabToOklch = ({ L, a, b }) => toPolar(L, a, b);
export const oklchToOklab = ({ L, C, H }) => fromPolar(L, C, H);

// One entry point: convert(value, from, to)
const TO_RGB = {
  hex: parseHex,
  rgb: (c) => c,
  hsl: hslToRgb,
  hsv: hsvToRgb,
  lab: labToRgb,
  lch: (c) => labToRgb(lchToLab(c)),
  oklab: oklabToRgb,
  oklch: (c) => oklabToRgb(oklchToOklab(c)),
};
const FROM_RGB = {
  hex: toHex,
  rgb: (c) => c,
  hsl: rgbToHsl,
  hsv: rgbToHsv,
  lab: rgbToLab,
  lch: (c) => labToLch(rgbToLab(c)),
  oklab: rgbToOklab,
  oklch: (c) => oklabToOklch(rgbToOklab(c)),
};

export const COLOR_SPACES = Object.keys(TO_RGB);

export function convert(value, from, to) {
  if (!TO_RGB[from] || !FROM_RGB[to]) throw new Error('Unknown color space: ' + (TO_RGB[from] ? to : from));
  return FROM_RGB[to](TO_RGB[from](value));
}

// True when an rgb color fits sRGB (useful after Lab or OKLCH edits)
export function inGamut({ r, g, b }, tolerance = 0.5) {
  return [r, g, b].every((v) => v >= -tolerance && v <= 255 + tolerance);
}`,
      "README.md": `# Universal Color Conversion Functions

Convert colors between HEX, RGB, HSL, HSV, CIE Lab, CIE LCH, OKLab and OKLCH. Plain JavaScript, no dependencies.

## Use it
\`\`\`js
import { convert, parseHex, toHex, inGamut } from '@prizm-color/convert';

convert('#8b75c9', 'hex', 'oklch'); // { L: 0.62, C: 0.13, H: 294.5 }
convert({ h: 210, s: 80, l: 50 }, 'hsl', 'hex'); // '#1980e6'
\`\`\`

Spaces: hex, rgb, hsl, hsv, lab, lch, oklab, oklch. Every space also has direct functions (rgbToHsl, oklabToRgb and so on).

## Ranges
- rgb: 0 to 255
- hsl and hsv: hue 0 to 360, the rest 0 to 100
- lab and lch: L 0 to 100 (D65 white point)
- oklab and oklch: L 0 to 1

Lab, LCH and OKLCH can describe colors outside sRGB. inGamut(rgb) tells you, and toHex clamps them.`,
    },
  },
  {
    id: "color-difference-calculator",
    title: "Color Difference Calculator",
    label: "Color Difference - Prizm",
    category: 'snippet',
    description: "Implements CIE76, CIE94, and CIEDE2000 color difference calculations for perceptual color comparison.",
    tagline: "Delta E in three standards, checked against published test data.",
    badge: "Package · Color Math",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM", "CIEDE2000", "CIE Lab"],
    tags: ["delta-e", "ciede2000", "color", "comparison"],
    previewColors: ["#5B9BF8", "#31394D", "#E89378"],
    files: {
      "package.json": `{
  "name": "@prizm-color/difference",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/colorDifference.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/colorDifference.js": `// Inputs are hex strings or CIE Lab objects { L, a, b } (D65).

// Hex to Lab
function hexToLab(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error('Invalid hex color: ' + hex);
  const lin = (i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const R = lin(0), G = lin(2), B = lin(4);
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const fx = f((0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047);
  const fy = f(0.2126729 * R + 0.7151522 * G + 0.072175 * B);
  const fz = f((0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

export const toLab = (c) => (typeof c === 'string' ? hexToLab(c) : c);

// CIE76: straight distance in Lab
export function deltaE76(c1, c2) {
  const a = toLab(c1), b = toLab(c2);
  return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
}

// CIE94: graphic arts weights by default, textiles with { textiles: true }
export function deltaE94(c1, c2, { textiles = false } = {}) {
  const x = toLab(c1), y = toLab(c2);
  const kL = textiles ? 2 : 1, K1 = textiles ? 0.048 : 0.045, K2 = textiles ? 0.014 : 0.015;
  const C1 = Math.hypot(x.a, x.b), C2 = Math.hypot(y.a, y.b);
  const dL = x.L - y.L, dC = C1 - C2;
  const dH2 = Math.max(0, (x.a - y.a) ** 2 + (x.b - y.b) ** 2 - dC ** 2);
  const SC = 1 + K1 * C1, SH = 1 + K2 * C1;
  return Math.sqrt((dL / kL) ** 2 + (dC / SC) ** 2 + dH2 / SH ** 2);
}

// CIEDE2000 (Sharma, Wu and Dalal formulation)
export function deltaE2000(c1, c2, { kL = 1, kC = 1, kH = 1 } = {}) {
  const x = toLab(c1), y = toLab(c2);
  const rad = Math.PI / 180;
  const Cbar = (Math.hypot(x.a, x.b) + Math.hypot(y.a, y.b)) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cbar ** 7 / (Cbar ** 7 + 25 ** 7)));
  const a1 = (1 + G) * x.a, a2 = (1 + G) * y.a;
  const C1 = Math.hypot(a1, x.b), C2 = Math.hypot(a2, y.b);
  const hue = (a, b) => (a === 0 && b === 0 ? 0 : (Math.atan2(b, a) / rad + 360) % 360);
  const h1 = hue(a1, x.b), h2 = hue(a2, y.b);

  // Differences
  const dL = y.L - x.L;
  const dC = C2 - C1;
  let dh = 0;
  if (C1 * C2 !== 0) {
    dh = h2 - h1;
    if (dh > 180) dh -= 360;
    else if (dh < -180) dh += 360;
  }
  const dH = 2 * Math.sqrt(C1 * C2) * Math.sin((dh / 2) * rad);

  // Means
  const Lbar = (x.L + y.L) / 2;
  const Cbar2 = (C1 + C2) / 2;
  let hbar = h1 + h2;
  if (C1 * C2 !== 0) {
    if (Math.abs(h1 - h2) <= 180) hbar /= 2;
    else hbar = h1 + h2 < 360 ? (h1 + h2 + 360) / 2 : (h1 + h2 - 360) / 2;
  }

  // Weighting functions and rotation term
  const T =
    1 -
    0.17 * Math.cos((hbar - 30) * rad) +
    0.24 * Math.cos(2 * hbar * rad) +
    0.32 * Math.cos((3 * hbar + 6) * rad) -
    0.2 * Math.cos((4 * hbar - 63) * rad);
  const SL = 1 + (0.015 * (Lbar - 50) ** 2) / Math.sqrt(20 + (Lbar - 50) ** 2);
  const SC = 1 + 0.045 * Cbar2;
  const SH = 1 + 0.015 * Cbar2 * T;
  const RC = 2 * Math.sqrt(Cbar2 ** 7 / (Cbar2 ** 7 + 25 ** 7));
  const RT = -Math.sin(2 * 30 * Math.exp(-(((hbar - 275) / 25) ** 2)) * rad) * RC;

  const l = dL / (kL * SL), c = dC / (kC * SC), h = dH / (kH * SH);
  return Math.sqrt(l * l + c * c + h * h + RT * c * h);
}

// Pick a method by name: '76', '94' or '2000' (default)
export function colorDifference(c1, c2, method = '2000', options) {
  if (method === '76') return deltaE76(c1, c2);
  if (method === '94') return deltaE94(c1, c2, options);
  if (method === '2000') return deltaE2000(c1, c2, options);
  throw new Error('Unknown method: ' + method);
}

// Rough reading of a CIEDE2000 value
export function describeDifference(dE) {
  if (dE < 1) return 'not perceptible';
  if (dE < 2) return 'perceptible on close look';
  if (dE < 10) return 'perceptible at a glance';
  if (dE < 50) return 'clearly different colors';
  return 'opposite colors';
}`,
      "README.md": `# Color Difference Calculator

How different two colors look, as Delta E. Takes hex strings or CIE Lab objects.

## Use it
\`\`\`js
import { deltaE2000, deltaE94, deltaE76, colorDifference, describeDifference } from '@prizm-color/difference';

const dE = deltaE2000('#8b75c9', '#8d77cb'); // about 0.73
describeDifference(dE); // 'not perceptible'
colorDifference('#ff0000', '#ee0000', '94', { textiles: true });
\`\`\`

## Which one
- CIEDE2000: the current standard and the closest to what people see. Use this one by default.
- CIE94: older, simpler; graphic arts weights by default, textiles weights with { textiles: true }.
- CIE76: plain distance in Lab; fast, but overstates differences in saturated colors.

CIEDE2000 follows the Sharma, Wu and Dalal formulation and matches their published test pairs.`,
    },
  },
  {
    id: "palette-generation-algorithm",
    title: "Palette Generation Algorithm",
    label: "Palette Generator - Prizm",
    category: 'snippet',
    description: "Generates complementary, analogous, triadic, tetradic, and custom color palettes from a single seed color.",
    tagline: "Color harmonies in OKLCH that keep the seed’s lightness.",
    badge: "Package · Color Math",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM", "OKLCH", "Gamut mapping"],
    tags: ["palette", "harmony", "oklch", "generator"],
    previewColors: ["#8B75C9", "#BF6F32", "#009C81"],
    files: {
      "package.json": `{
  "name": "@prizm-color/palettes",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/paletteGenerator.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/paletteGenerator.js": `// Harmonies are built in OKLCH, so each color keeps the seed's perceived
// lightness and chroma; chroma is reduced only when a color falls outside sRGB.

// Hue offsets for each scheme
export const SCHEMES = {
  complementary: [0, 180],
  analogous: [-30, 0, 30],
  triadic: [0, 120, 240],
  tetradic: [0, 60, 180, 240],
  square: [0, 90, 180, 270],
  splitComplementary: [0, 150, 210],
};

// Hex and OKLCH conversions
function hexToOklch(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error('Invalid hex color: ' + hex);
  const lin = (i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const R = lin(0), G = lin(2), B = lin(4);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const b = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(a, b), H: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
}

function oklchToLinear({ L, C, H }) {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const fits = (lch) => oklchToLinear(lch).every((v) => v >= -1e-4 && v <= 1 + 1e-4);

// Lower chroma until the color fits sRGB, then write it as hex
export function oklchToHex(lch) {
  let color = { ...lch, H: ((lch.H % 360) + 360) % 360 };
  if (!fits(color)) {
    let lo = 0, hi = color.C;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (fits({ ...color, C: mid })) lo = mid;
      else hi = mid;
    }
    color = { ...color, C: lo };
  }
  const enc = (c) => {
    const v = Math.min(1, Math.max(0, c));
    const s = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
    return Math.round(s * 255).toString(16).padStart(2, '0');
  };
  return '#' + oklchToLinear(color).map(enc).join('');
}

// Rotate the seed's hue by each offset
export function generatePalette(seed, scheme = 'analogous', { spread } = {}) {
  const base = hexToOklch(seed);
  let offsets = Array.isArray(scheme) ? scheme : SCHEMES[scheme];
  if (!offsets) throw new Error('Unknown scheme: ' + scheme);
  if (scheme === 'analogous' && spread) offsets = [-spread, 0, spread];
  return offsets.map((off) => oklchToHex({ ...base, H: base.H + off }));
}

// Same hue at even lightness steps, light to dark
export function monochromatic(seed, count = 5, { lightest = 0.95, darkest = 0.3 } = {}) {
  const base = hexToOklch(seed);
  return Array.from({ length: count }, (_, i) => {
    const L = count === 1 ? base.L : lightest - ((lightest - darkest) * i) / (count - 1);
    return oklchToHex({ ...base, L });
  });
}

// Custom rule: any hue offsets with optional lightness and chroma per color
export function customPalette(seed, steps) {
  const base = hexToOklch(seed);
  return steps.map(({ hue = 0, lightness, chroma }) =>
    oklchToHex({ L: lightness ?? base.L, C: chroma ?? base.C, H: base.H + hue })
  );
}`,
      "README.md": `# Palette Generation Algorithm

Builds palettes from one seed color. Hues are rotated in OKLCH, so every color keeps the seed's perceived lightness. When a color falls outside sRGB, its chroma is lowered until it fits.

## Use it
\`\`\`js
import { generatePalette, monochromatic, customPalette, SCHEMES } from '@prizm-color/palettes';

generatePalette('#8b75c9', 'triadic'); // ['#8b75c9', '#bf6f32', '#009c81']
generatePalette('#8b75c9', 'analogous', { spread: 20 });
generatePalette('#8b75c9', [0, 45, 90]); // your own hue offsets
monochromatic('#8b75c9', 5); // light to dark
customPalette('#8b75c9', [{ hue: 0 }, { hue: 180, lightness: 0.85, chroma: 0.05 }]);
\`\`\`

Schemes: complementary, analogous, triadic, tetradic, square, splitComplementary.`,
    },
  },
  {
    id: "wcag-contrast-calculation-utility",
    title: "WCAG Contrast Calculation Utility",
    label: "WCAG Contrast - Prizm",
    category: 'snippet',
    description: "Calculates relative luminance and contrast ratios, evaluates WCAG AA/AAA compliance, and identifies accessible foreground combinations.",
    tagline: "Contrast ratios, AA and AAA checks, and fixes for failing colors.",
    badge: "Package · Accessibility",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM", "WCAG 2.2"],
    tags: ["wcag", "contrast", "accessibility", "a11y"],
    previewColors: ["#31394D", "#F6F7F9", "#767676"],
    files: {
      "package.json": `{
  "name": "@prizm-color/wcag-contrast",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/wcagContrast.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/wcagContrast.js": `// WCAG 2.x contrast. Ratios are compared unrounded, as the spec requires.

export const THRESHOLDS = {
  normal: { AA: 4.5, AAA: 7 },
  large: { AA: 3, AAA: 4.5 },
  ui: { AA: 3 },
};

// Hex to 0-255 channels
function parseHex(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error('Invalid hex color: ' + hex);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

// Relative luminance, 0 (black) to 1 (white)
export function relativeLuminance(hex) {
  const [r, g, b] = parseHex(hex).map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Contrast ratio, 1 to 21
export function contrastRatio(foreground, background) {
  const a = relativeLuminance(foreground), b = relativeLuminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// Pass or fail for each level
export function evaluateContrast(foreground, background) {
  const ratio = contrastRatio(foreground, background);
  return {
    ratio,
    label: (Math.floor(ratio * 100) / 100).toFixed(2) + ':1',
    normal: { AA: ratio >= 4.5, AAA: ratio >= 7 },
    large: { AA: ratio >= 3, AAA: ratio >= 4.5 },
    ui: { AA: ratio >= 3 },
  };
}

// Highest level reached for normal or large text
export function wcagLevel(foreground, background, { largeText = false } = {}) {
  const ratio = contrastRatio(foreground, background);
  const t = largeText ? THRESHOLDS.large : THRESHOLDS.normal;
  return ratio >= t.AAA ? 'AAA' : ratio >= t.AA ? 'AA' : 'Fail';
}

// Candidates that pass on a background, best contrast first
export function accessibleForegrounds(background, candidates, { level = 'AA', largeText = false } = {}) {
  const min = (largeText ? THRESHOLDS.large : THRESHOLDS.normal)[level];
  return candidates
    .map((color) => ({ color, ratio: contrastRatio(color, background) }))
    .filter((c) => c.ratio >= min)
    .sort((a, b) => b.ratio - a.ratio);
}

// Black or white, whichever reads better
export function bestTextColor(background) {
  return contrastRatio('#000000', background) >= contrastRatio('#ffffff', background) ? '#000000' : '#ffffff';
}

// Nearest version of a color that reaches the target ratio, by mixing toward black or white
export function adjustForContrast(foreground, background, target = 4.5) {
  if (contrastRatio(foreground, background) >= target) return foreground;
  const fg = parseHex(foreground);
  let best = null;
  for (const end of [[0, 0, 0], [255, 255, 255]]) {
    for (let t = 0.01; t <= 1.0001; t += 0.01) {
      const mixed = toHex(fg.map((v, i) => v + (end[i] - v) * t));
      if (contrastRatio(mixed, background) >= target) {
        if (!best || t < best.t) best = { t, color: mixed };
        break;
      }
    }
  }
  return best ? best.color : null;
}`,
      "README.md": `# WCAG Contrast Calculation Utility

WCAG 2.x contrast checks for text and interface colors.

## Use it
\`\`\`js
import { contrastRatio, evaluateContrast, wcagLevel, accessibleForegrounds, bestTextColor, adjustForContrast } from '@prizm-color/wcag-contrast';

contrastRatio('#777777', '#ffffff'); // 4.48
evaluateContrast('#777777', '#ffffff'); // { label: '4.47:1', normal: { AA: false, ... }, large: { AA: true, ... } }
wcagLevel('#31394d', '#f6f7f9'); // 'AAA'
accessibleForegrounds('#ffffff', ['#999999', '#555555', '#8b75c9']); // [{ color: '#555555', ratio: 7.46 }]
bestTextColor('#8b75c9'); // '#000000'
adjustForContrast('#999999', '#ffffff'); // '#767676', the closest passing color
\`\`\`

## Levels
- Normal text: AA 4.5, AAA 7
- Large text (24px, or 18.66px bold): AA 3, AAA 4.5
- Interface parts and graphics: 3

Ratios are compared unrounded, as WCAG requires. The label rounds down, so 4.499 never shows as 4.50.`,
    },
  },
  {
    id: "css-token-parser",
    title: "CSS Token Parser",
    label: "CSS Token Parser - Prizm",
    category: 'snippet',
    description: "Extracts CSS custom properties, groups semantic tokens, and converts them into structured JavaScript or JSON objects.",
    tagline: "Custom properties out of any stylesheet, as objects or JSON.",
    badge: "Package · Design Tokens",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM", "CSS Custom Properties"],
    tags: ["css", "tokens", "parser", "json"],
    previewColors: ["#65BFA5", "#31394D", "#8B75C9"],
    files: {
      "package.json": `{
  "name": "@prizm-color/css-tokens",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/cssTokenParser.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/cssTokenParser.js": `// Reads CSS custom properties without a full CSS parser. Handles comments,
// quoted strings, url() values and nested blocks such as @media.

// Split the stylesheet into declarations, tracking which block each sits in
export function parseCustomProperties(css) {
  const text = String(css).replace(/\\/\\*[\\s\\S]*?\\*\\//g, '');
  const tokens = [];
  const blocks = [];
  let buf = '';
  let quote = '';
  let parens = 0;

  const collect = () => {
    const m = /^\\s*(--[A-Za-z0-9_-]+)\\s*:([\\s\\S]*)$/.exec(buf);
    if (m && blocks.length) {
      tokens.push({ name: m[1], value: m[2].trim(), selector: blocks[blocks.length - 1], within: blocks.slice(0, -1) });
    }
    buf = '';
  };

  for (const ch of text) {
    if (quote) {
      buf += ch;
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
    } else if (ch === '(') {
      parens++;
      buf += ch;
    } else if (ch === ')') {
      parens = Math.max(0, parens - 1);
      buf += ch;
    } else if (parens === 0 && ch === '{') {
      blocks.push(buf.trim());
      buf = '';
    } else if (parens === 0 && ch === '}') {
      collect();
      blocks.pop();
    } else if (parens === 0 && ch === ';') {
      collect();
    } else {
      buf += ch;
    }
  }
  return tokens;
}

// Replace var(--x) references with their values (fallbacks used when x is missing).
// Top-level values win over ones inside @media and similar blocks.
export function resolveReferences(tokens) {
  const values = new Map();
  for (const t of tokens) if (!t.within.length || !values.has(t.name)) values.set(t.name, t.value);
  for (const t of tokens) if (!t.within.length) values.set(t.name, t.value);
  const resolve = (value, depth) => {
    if (depth > 10) return value;
    return value.replace(/var\\(\\s*(--[A-Za-z0-9_-]+)\\s*(?:,\\s*([^()]*(?:\\([^()]*\\)[^()]*)*))?\\)/g, (all, name, fallback) => {
      if (values.has(name)) return resolve(values.get(name), depth + 1);
      return fallback !== undefined ? resolve(fallback.trim(), depth + 1) : all;
    });
  };
  return tokens.map((t) => ({ ...t, value: resolve(t.value, 0) }));
}

// Group by the first part of the name: --color-primary -> color
export function groupTokens(tokens) {
  const groups = {};
  for (const t of tokens) {
    const group = t.name.slice(2).split('-')[0] || 'other';
    (groups[group] ||= []).push(t);
  }
  return groups;
}

// Nested object: --color-primary-500 -> { color: { primary: { 500: value } } }
// Tokens inside @media and similar blocks are left out unless includeNested is true.
export function toObject(tokens, { selector, includeNested = false } = {}) {
  const out = {};
  for (const t of tokens) {
    if (selector && t.selector !== selector) continue;
    if (!includeNested && t.within.length) continue;
    const parts = t.name.slice(2).split('-').filter(Boolean);
    let node = out;
    parts.forEach((part, i) => {
      const last = i === parts.length - 1;
      if (last) {
        if (node[part] && typeof node[part] === 'object') node[part].DEFAULT = t.value;
        else node[part] = t.value;
      } else {
        if (typeof node[part] === 'string') node[part] = { DEFAULT: node[part] };
        node = node[part] ||= {};
      }
    });
  }
  return out;
}

// JSON text, optionally with references resolved first
export function toJson(css, { resolve = true, selector, includeNested } = {}) {
  const tokens = parseCustomProperties(css);
  return JSON.stringify(toObject(resolve ? resolveReferences(tokens) : tokens, { selector, includeNested }), null, 2);
}`,
      "README.md": `# CSS Token Parser

Reads the custom properties (--name: value) in a stylesheet and turns them into data.

## Use it
\`\`\`js
import { parseCustomProperties, resolveReferences, groupTokens, toObject, toJson } from '@prizm-color/css-tokens';

const css = ':root { --color-primary: #8b75c9; --color-primary-hover: var(--color-primary); }';
parseCustomProperties(css); // [{ name, value, selector: ':root', within: [] }, ...]
toJson(css); // { "color": { "primary": { "DEFAULT": "#8b75c9", "hover": "#8b75c9" } } }
groupTokens(parseCustomProperties(css)); // { color: [...] }
\`\`\`

## Notes
- Comments, quoted strings and url() values containing ; or { are handled.
- Tokens inside @media or similar blocks keep that context in \`within\`. toObject and toJson leave them out unless you pass { includeNested: true }, and resolveReferences prefers top-level values.
- toObject({ selector: ':root' }) keeps one selector only.
- When a name is both a value and a group (--color-primary and --color-primary-500), the value is stored as DEFAULT.`,
    },
  },
  {
    id: "responsive-breakpoint-manager",
    title: "Responsive Breakpoint Manager",
    label: "Breakpoint Manager - Prizm",
    category: 'snippet',
    description: "Provides centralized breakpoint definitions, viewport detection, and responsive state utilities.",
    tagline: "One set of breakpoints for media queries, checks and change events.",
    badge: "Package · Layout",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM", "matchMedia"],
    tags: ["responsive", "breakpoints", "media-queries"],
    previewColors: ["#5B9BF8", "#65BFA5", "#F6F7F9"],
    files: {
      "package.json": `{
  "name": "@prizm-color/breakpoints",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/breakpoints.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/breakpoints.js": `// Default widths match common CSS framework breakpoints (px).
export const DEFAULT_BREAKPOINTS = { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 };

export function createBreakpoints(points = DEFAULT_BREAKPOINTS) {
  const entries = Object.entries(points).sort((a, b) => a[1] - b[1]);
  const names = entries.map(([n]) => n);
  const hasWindow = typeof window !== 'undefined' && typeof window.matchMedia === 'function';

  const width = (name) => {
    if (!(name in points)) throw new Error('Unknown breakpoint: ' + name);
    return points[name];
  };

  // Media queries; "down" stops just below the width so up and down never overlap
  const up = (name) => '(min-width: ' + width(name) + 'px)';
  const down = (name) => '(max-width: ' + (width(name) - 0.02) + 'px)';
  const between = (from, to) => up(from) + ' and ' + down(to);
  const only = (name) => {
    const next = names[names.indexOf(name) + 1];
    return next ? between(name, next) : up(name);
  };

  // Live checks against the viewport
  const matches = (query) => hasWindow && window.matchMedia(query).matches;

  // Largest breakpoint reached, or null below the smallest; pass a width to test without a window
  const current = (viewportWidth) => {
    let found = null;
    for (const [name, w] of entries) {
      const reached = viewportWidth === undefined ? matches(up(name)) : viewportWidth >= w;
      if (reached) found = name;
    }
    return found;
  };

  // Call back when the current breakpoint changes; returns an unsubscribe function
  const subscribe = (callback) => {
    if (!hasWindow) return () => {};
    const lists = names.map((n) => window.matchMedia(up(n)));
    let last = current();
    const onChange = () => {
      const next = current();
      if (next !== last) {
        last = next;
        callback(next);
      }
    };
    lists.forEach((l) => l.addEventListener('change', onChange));
    return () => lists.forEach((l) => l.removeEventListener('change', onChange));
  };

  return {
    points: Object.fromEntries(entries),
    up,
    down,
    between,
    only,
    matches,
    isUp: (name) => matches(up(name)),
    isDown: (name) => matches(down(name)),
    current,
    subscribe,
  };
}`,
      "README.md": `# Responsive Breakpoint Manager

Define breakpoints once and use them for media queries, viewport checks and change events.

## Use it
\`\`\`js
import { createBreakpoints } from '@prizm-color/breakpoints';

const bp = createBreakpoints(); // sm 640, md 768, lg 1024, xl 1280, 2xl 1536
bp.up('md'); // '(min-width: 768px)'
bp.down('md'); // '(max-width: 767.98px)'
bp.only('md'); // md up to just below lg
bp.isUp('lg'); // true on wide screens
bp.current(); // 'lg', or null below sm
const stop = bp.subscribe((name) => console.log('now', name));
\`\`\`

Pass your own widths in pixels: createBreakpoints({ phone: 0, tablet: 700, desktop: 1100 }).

Safe to import during server rendering: checks return false and subscribe does nothing without a window.`,
    },
  },
  {
    id: "clipboard-management-utility",
    title: "Clipboard Management Utility",
    label: "Clipboard Utility - Prizm",
    category: 'snippet',
    description: "Provides cross-browser clipboard operations for text, HTML, images, and formatted code with fallback support.",
    tagline: "Copy text, rich HTML, code and PNG images, with a fallback for older browsers.",
    badge: "Package · Browser",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM", "Clipboard API"],
    tags: ["clipboard", "copy", "browser"],
    previewColors: ["#31394D", "#8B75C9", "#F6F7F9"],
    files: {
      "package.json": `{
  "name": "@prizm-color/clipboard",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/clipboard.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/clipboard.js": `// Every copy function returns { ok, method }: method is 'async' (Clipboard API),
// 'legacy' (copy event fallback) or 'none'.

const hasAsync = () => typeof navigator !== 'undefined' && !!navigator.clipboard;
const hasItem = () => typeof ClipboardItem !== 'undefined' && hasAsync() && typeof navigator.clipboard.write === 'function';

// Fallback for older browsers and blocked permissions: fill the copy event ourselves
function copyWithEvent(data) {
  if (typeof document === 'undefined') return false;
  const onCopy = (event) => {
    for (const [type, value] of Object.entries(data)) event.clipboardData.setData(type, value);
    event.preventDefault();
  };
  document.addEventListener('copy', onCopy);
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    document.removeEventListener('copy', onCopy);
  }
}

// Plain text from HTML, for the text/plain half of rich copies
function htmlToText(html) {
  if (typeof DOMParser !== 'undefined') return new DOMParser().parseFromString(html, 'text/html').body.textContent || '';
  return html.replace(/<[^>]*>/g, '');
}

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Text
export async function copyText(text) {
  if (hasAsync()) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, method: 'async' };
    } catch {
      // fall through to the legacy path
    }
  }
  const ok = copyWithEvent({ 'text/plain': text });
  return { ok, method: ok ? 'legacy' : 'none' };
}

// HTML with a plain-text version for apps that cannot paste rich text
export async function copyHtml(html, plainText = htmlToText(html)) {
  if (hasItem()) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' }),
        }),
      ]);
      return { ok: true, method: 'async' };
    } catch {
      // fall through
    }
  }
  const ok = copyWithEvent({ 'text/html': html, 'text/plain': plainText });
  return { ok, method: ok ? 'legacy' : 'none' };
}

// Code: plain text plus a <pre><code> block that keeps formatting when pasted into docs
export function copyCode(code, { language } = {}) {
  const cls = language ? ' class="language-' + escapeHtml(language) + '"' : '';
  return copyHtml('<pre><code' + cls + '>' + escapeHtml(code) + '</code></pre>', code);
}

// Images: a PNG Blob or a canvas. Needs the Clipboard API; there is no fallback.
export async function copyImage(source) {
  if (!hasItem()) return { ok: false, method: 'none' };
  try {
    const blob =
      typeof HTMLCanvasElement !== 'undefined' && source instanceof HTMLCanvasElement
        ? await new Promise((resolve, reject) => source.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas is empty'))), 'image/png'))
        : source;
    if (!(blob instanceof Blob) || blob.type !== 'image/png') throw new Error('Copy images as PNG');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return { ok: true, method: 'async' };
  } catch {
    return { ok: false, method: 'none' };
  }
}

// Read text back (needs permission; returns null when refused)
export async function readText() {
  if (!hasAsync() || typeof navigator.clipboard.readText !== 'function') return null;
  try {
    return await navigator.clipboard.readText();
  } catch {
    return null;
  }
}

// What this browser can do
export function clipboardSupport() {
  return {
    text: hasAsync() || (typeof document !== 'undefined' && typeof document.execCommand === 'function'),
    html: hasItem() || (typeof document !== 'undefined' && typeof document.execCommand === 'function'),
    image: hasItem(),
    read: hasAsync() && typeof navigator.clipboard.readText === 'function',
  };
}`,
      "README.md": `# Clipboard Management Utility

Copy to the clipboard the same way in every browser.

## Use it
\`\`\`js
import { copyText, copyHtml, copyCode, copyImage, readText, clipboardSupport } from '@prizm-color/clipboard';

await copyText('#8b75c9'); // { ok: true, method: 'async' }
await copyHtml('<strong>Bold</strong> text'); // rich text plus a plain version
await copyCode('const a = 1;', { language: 'js' }); // keeps formatting in docs and email
await copyImage(canvas); // a canvas or a PNG Blob
await readText(); // null when the browser refuses
\`\`\`

## Notes
- Every copy returns { ok, method }. method is 'async' (Clipboard API), 'legacy' (fallback) or 'none'.
- The fallback fills the browser's copy event directly, so it never puts your HTML into the page.
- Browsers only allow copying during a user action such as a click.
- Images need the Clipboard API and must be PNG; there is no fallback for them.`,
    },
  },
  {
    id: "debounce-throttle-toolkit",
    title: "Debounce & Throttle Toolkit",
    label: "Debounce and Throttle - Prizm",
    category: 'snippet',
    description: "Reusable timing utilities for controlling high-frequency events such as search inputs, scrolling, resizing, and pointer movement.",
    tagline: "Debounce, throttle and once-per-frame calls with cancel and flush.",
    badge: "Package · Events",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM"],
    tags: ["debounce", "throttle", "events", "performance"],
    previewColors: ["#E89378", "#5B9BF8", "#31394D"],
    files: {
      "package.json": `{
  "name": "@prizm-color/timing",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/timing.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/timing.js": `// Debounce: run after calls stop for \`wait\` ms.
// leading runs on the first call of a burst; maxWait forces a run at least that often.
export function debounce(fn, wait = 200, { leading = false, trailing = true, maxWait } = {}) {
  let timer;
  let maxTimer;
  let lastArgs;
  let lastThis;
  let result;

  const run = () => {
    const args = lastArgs, ctx = lastThis;
    lastArgs = lastThis = undefined;
    result = fn.apply(ctx, args);
    return result;
  };

  const stop = () => {
    clearTimeout(timer);
    clearTimeout(maxTimer);
    timer = maxTimer = undefined;
  };

  // Calls stopped: finish the burst
  const onIdle = () => {
    const pending = lastArgs !== undefined;
    stop();
    if (trailing && pending) run();
    else lastArgs = lastThis = undefined;
  };

  // Calls keep coming: run the latest one anyway
  const onMaxWait = () => {
    maxTimer = undefined;
    if (lastArgs !== undefined) run();
  };

  function debounced(...args) {
    const startsBurst = timer === undefined;
    lastArgs = args;
    lastThis = this;
    clearTimeout(timer);
    timer = setTimeout(onIdle, wait);
    if (maxWait !== undefined && maxTimer === undefined) maxTimer = setTimeout(onMaxWait, maxWait);
    if (startsBurst && leading) run();
    return result;
  }

  debounced.cancel = () => {
    stop();
    lastArgs = lastThis = undefined;
  };
  debounced.flush = () => {
    const pending = lastArgs !== undefined;
    stop();
    return pending ? run() : result;
  };
  debounced.pending = () => timer !== undefined;
  return debounced;
}

// Throttle: at most one run per \`wait\` ms, on the leading and trailing edges
export function throttle(fn, wait = 100, { leading = true, trailing = true } = {}) {
  return debounce(fn, wait, { leading, trailing, maxWait: wait });
}

// One run per animation frame with the latest arguments (pointer moves, scroll, resize)
export function rafThrottle(fn) {
  let frame = 0;
  let lastArgs;
  let lastThis;
  const schedule = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (cb) => setTimeout(cb, 16);
  const unschedule = typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : clearTimeout;

  function throttled(...args) {
    lastArgs = args;
    lastThis = this;
    if (!frame) {
      frame = schedule(() => {
        frame = 0;
        fn.apply(lastThis, lastArgs);
      });
    }
  }
  throttled.cancel = () => {
    if (frame) unschedule(frame);
    frame = 0;
  };
  return throttled;
}`,
      "README.md": `# Debounce & Throttle Toolkit

Control how often a function runs during fast events.

## Use it
\`\`\`js
import { debounce, throttle, rafThrottle } from '@prizm-color/timing';

// Search: run 300 ms after typing stops
input.addEventListener('input', debounce((e) => search(e.target.value), 300));

// Scroll: at most every 100 ms
window.addEventListener('scroll', throttle(updateHeader, 100));

// Pointer: once per animation frame, with the latest event
canvas.addEventListener('pointermove', rafThrottle(draw));
\`\`\`

## Options
- debounce(fn, wait, { leading, trailing, maxWait }): leading runs on the first call; maxWait forces a run at least that often.
- throttle(fn, wait, { leading, trailing })
- Each returned function has cancel(); debounced ones also have flush() and pending().`,
    },
  },
  {
    id: "local-storage-state-manager",
    title: "Local Storage State Manager",
    label: "Local Storage State - Prizm",
    category: 'snippet',
    description: "Provides structured local storage access with JSON serialization, expiration, validation, and change synchronization.",
    tagline: "Typed, expiring local storage values that stay in sync across tabs.",
    badge: "Package · State",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM", "Web Storage"],
    tags: ["localstorage", "state", "storage", "sync"],
    previewColors: ["#65BFA5", "#8B75C9", "#31394D"],
    files: {
      "package.json": `{
  "name": "@prizm-color/stored-state",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/storedState.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/storedState.js": `// Values are stored as JSON: { v: version, value, exp: expiry time in ms or null }.
// When storage is blocked (private mode, sandboxed frames) the store falls back to memory.

// Use localStorage only if it really works here
function pickStorage() {
  try {
    const s = window.localStorage;
    s.setItem('__prizm_probe__', '1');
    s.removeItem('__prizm_probe__');
    return s;
  } catch {
    return null;
  }
}

export function createStoredState(key, { defaultValue = null, ttl, validate, version = 1, storage } = {}) {
  const store = storage === undefined ? (typeof window === 'undefined' ? null : pickStorage()) : storage;
  const memory = new Map();
  const listeners = new Set();

  const readRaw = () => (store ? store.getItem(key) : memory.get(key) ?? null);
  const writeRaw = (raw) => (store ? store.setItem(key, raw) : memory.set(key, raw));
  const removeRaw = () => (store ? store.removeItem(key) : memory.delete(key));
  const notify = (value) => listeners.forEach((fn) => fn(value));

  // Stored text to value: wrong version, expired or invalid data gives the default
  function decode(raw) {
    if (raw == null) return defaultValue;
    try {
      const entry = JSON.parse(raw);
      if (!entry || entry.v !== version) return defaultValue;
      if (entry.exp && Date.now() > entry.exp) {
        removeRaw();
        return defaultValue;
      }
      if (validate && !validate(entry.value)) return defaultValue;
      return entry.value;
    } catch {
      return defaultValue;
    }
  }

  const get = () => decode(readRaw());

  // Returns false when the value is invalid or storage is full
  function set(value, options = {}) {
    if (validate && !validate(value)) return false;
    const life = options.ttl ?? ttl;
    try {
      writeRaw(JSON.stringify({ v: version, value, exp: life ? Date.now() + life : null }));
    } catch {
      return false;
    }
    notify(value);
    return true;
  }

  const update = (fn, options) => set(fn(get()), options);

  function remove() {
    removeRaw();
    notify(defaultValue);
  }

  // Changes from this tab and, through the storage event, from other tabs
  let onStorage = null;
  function subscribe(fn) {
    listeners.add(fn);
    if (!onStorage && store && typeof window !== 'undefined') {
      onStorage = (event) => {
        if (event.storageArea === store && event.key === key) notify(decode(event.newValue));
      };
      window.addEventListener('storage', onStorage);
    }
    return () => {
      listeners.delete(fn);
      if (!listeners.size && onStorage) {
        window.removeEventListener('storage', onStorage);
        onStorage = null;
      }
    };
  }

  return { key, get, set, update, remove, subscribe, persistent: Boolean(store) };
}`,
      "README.md": `# Local Storage State Manager

Store a value in localStorage with JSON, an expiry time, validation and live updates.

## Use it
\`\`\`js
import { createStoredState } from '@prizm-color/stored-state';

const theme = createStoredState('theme', {
  defaultValue: 'system',
  validate: (v) => ['light', 'dark', 'system'].includes(v),
});
theme.set('dark'); // true
theme.get(); // 'dark'
const stop = theme.subscribe((value) => apply(value)); // also fires for changes in other tabs

const draft = createStoredState('draft', { defaultValue: '', ttl: 24 * 60 * 60 * 1000 }); // expires after a day
draft.update((text) => text + '!');
\`\`\`

## Notes
- Bump \`version\` when the stored shape changes; older entries then read as the default.
- set returns false for invalid values or when storage is full.
- When localStorage is blocked (private browsing, sandboxed frames) values live in memory instead; \`persistent\` tells you which.
- Pass { storage: sessionStorage } to use session storage.`,
    },
  },
  {
    id: "bezier-curve-utility",
    title: "Bézier Curve Utility",
    label: "Bezier Curves - Prizm",
    category: 'snippet',
    description: "Provides cubic Bézier calculations, easing functions, curve evaluation, and interpolation for animations and vector interfaces.",
    tagline: "CSS-accurate cubic-bezier easing plus curve maths for drawing.",
    badge: "Package · Animation",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM"],
    tags: ["bezier", "easing", "animation", "svg"],
    previewColors: ["#8B75C9", "#5B9BF8", "#E89378"],
    files: {
      "package.json": `{
  "name": "@prizm-color/bezier",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/bezier.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/bezier.js": `// Points are { x, y }. Easing functions take progress 0-1 and return eased progress.

// CSS-style cubic-bezier easing: solve x(t) for t, then return y(t)
export function cubicBezier(x1, y1, x2, y2) {
  if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) throw new RangeError('x1 and x2 must be between 0 and 1');
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;

  const solveT = (x) => {
    // Newton's method first; it converges in a few steps for most curves
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-7) return t;
      const d = slopeX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    // Bisection when the slope is too flat
    let lo = 0, hi = 1;
    t = x;
    while (hi - lo > 1e-7) {
      const v = sampleX(t);
      if (Math.abs(v - x) < 1e-7) return t;
      if (x > v) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return t;
  };

  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : sampleY(solveT(x)));
  ease.css = 'cubic-bezier(' + [x1, y1, x2, y2].join(', ') + ')';
  return ease;
}

// Common easings, matching the CSS keywords
const linear = (x) => x;
linear.css = 'linear';
export const EASINGS = {
  linear,
  ease: cubicBezier(0.25, 0.1, 0.25, 1),
  easeIn: cubicBezier(0.42, 0, 1, 1),
  easeOut: cubicBezier(0, 0, 0.58, 1),
  easeInOut: cubicBezier(0.42, 0, 0.58, 1),
  easeOutQuint: cubicBezier(0.22, 1, 0.36, 1),
  easeInOutCubic: cubicBezier(0.65, 0, 0.35, 1),
  easeOutBack: cubicBezier(0.34, 1.56, 0.64, 1),
};

// Point on a cubic curve at t
export function pointAt(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y };
}

// Tangent (first derivative) at t
export function tangentAt(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const a = 3 * u * u, b = 6 * u * t, c = 3 * t * t;
  return {
    x: a * (p1.x - p0.x) + b * (p2.x - p1.x) + c * (p3.x - p2.x),
    y: a * (p1.y - p0.y) + b * (p2.y - p1.y) + c * (p3.y - p2.y),
  };
}

// Split a curve at t into two curves (de Casteljau)
export function splitCurve(p0, p1, p2, p3, t) {
  const lerp = (a, b) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const q0 = lerp(p0, p1), q1 = lerp(p1, p2), q2 = lerp(p2, p3);
  const r0 = lerp(q0, q1), r1 = lerp(q1, q2);
  const s = lerp(r0, r1);
  return [[p0, q0, r0, s], [s, r1, q2, p3]];
}

// Approximate length by summing short straight segments
export function curveLength(p0, p1, p2, p3, segments = 64) {
  let length = 0;
  let prev = p0;
  for (let i = 1; i <= segments; i++) {
    const next = pointAt(p0, p1, p2, p3, i / segments);
    length += Math.hypot(next.x - prev.x, next.y - prev.y);
    prev = next;
  }
  return length;
}

// Interpolate numbers or arrays of numbers with an easing
export function interpolate(from, to, t, easing = linear) {
  const e = easing(Math.min(1, Math.max(0, t)));
  if (Array.isArray(from)) return from.map((v, i) => v + (to[i] - v) * e);
  return from + (to - from) * e;
}`,
      "README.md": `# Bézier Curve Utility

Cubic Bézier easing for animations and curve maths for drawing.

## Easing
\`\`\`js
import { cubicBezier, EASINGS, interpolate } from '@prizm-color/bezier';

const ease = cubicBezier(0.22, 1, 0.36, 1); // same curve as the CSS value
ease(0.5); // eased progress
ease.css; // 'cubic-bezier(0.22, 1, 0.36, 1)'
interpolate(0, 300, 0.5, EASINGS.easeInOut); // 150
interpolate([0, 0], [100, 50], 0.25, EASINGS.easeOut);
\`\`\`

EASINGS: linear, ease, easeIn, easeOut, easeInOut (matching the CSS keywords), easeOutQuint, easeInOutCubic, easeOutBack.

## Curves
\`\`\`js
import { pointAt, tangentAt, splitCurve, curveLength } from '@prizm-color/bezier';

const p = [{ x: 0, y: 0 }, { x: 40, y: 100 }, { x: 60, y: 100 }, { x: 100, y: 0 }];
pointAt(...p, 0.5); // { x: 50, y: 75 }
tangentAt(...p, 0.5); // direction at that point
splitCurve(...p, 0.5); // two curves
curveLength(...p); // approximate length
\`\`\``,
    },
  },
];
