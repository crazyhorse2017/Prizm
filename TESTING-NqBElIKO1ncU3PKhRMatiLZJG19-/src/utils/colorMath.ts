import type {
  CmykColor,
  ColorblindnessType,
  GradientStop,
  GradientType,
  HarmonyType,
  HslColor,
  HsvColor,
  HwbColor,
  OklchColor,
  RgbColor,
} from '../types/prizm';

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function normalizeHue(h: number): number {
  const mod = h % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function isValidHex(input: string): boolean {
  const cleaned = input.trim().replace(/^#/, '');
  return /^([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(cleaned);
}

export function normalizeHex(input: string, fallback = '#8B75C9'): string {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return fallback;
}

export function hexToRgb(hex: string): RgbColor {
  const norm = normalizeHex(hex);
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) =>
    clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = ((gn - bn) / delta) % 6;
        break;
      case gn:
        h = (bn - rn) / delta + 2;
        break;
      default:
        h = (rn - gn) / delta + 4;
        break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(normalizeHue(h)),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb({ h, s, l }: HslColor): RgbColor {
  const hn = normalizeHue(h);
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) {
    r1 = c;
    g1 = x;
  } else if (hn < 120) {
    r1 = x;
    g1 = c;
  } else if (hn < 180) {
    g1 = c;
    b1 = x;
  } else if (hn < 240) {
    g1 = x;
    b1 = c;
  } else if (hn < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function hslToHex(hsl: HslColor): string {
  return rgbToHex(hslToRgb(hsl));
}

export function hexToHsl(hex: string): HslColor {
  return rgbToHsl(hexToRgb(hex));
}

export function rgbToHsv({ r, g, b }: RgbColor): HsvColor {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === rn) {
      h = 60 * (((gn - bn) / delta) % 6);
    } else if (max === gn) {
      h = 60 * ((bn - rn) / delta + 2);
    } else {
      h = 60 * ((rn - gn) / delta + 4);
    }
  }
  const s = max === 0 ? 0 : delta / max;

  return {
    h: Math.round(normalizeHue(h)),
    s: Math.round(s * 100),
    v: Math.round(max * 100),
  };
}

export function hsvToRgb({ h, s, v }: HsvColor): RgbColor {
  const hn = normalizeHue(h);
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;

  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) {
    r1 = c;
    g1 = x;
  } else if (hn < 120) {
    r1 = x;
    g1 = c;
  } else if (hn < 180) {
    g1 = c;
    b1 = x;
  } else if (hn < 240) {
    g1 = x;
    b1 = c;
  } else if (hn < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function rgbToHwb(rgb: RgbColor): HwbColor {
  const rn = clamp(rgb.r, 0, 255) / 255;
  const gn = clamp(rgb.g, 0, 255) / 255;
  const bn = clamp(rgb.b, 0, 255) / 255;
  const hsl = rgbToHsl(rgb);
  const w = Math.min(rn, gn, bn);
  const b = 1 - Math.max(rn, gn, bn);
  return {
    h: hsl.h,
    w: Math.round(w * 100),
    b: Math.round(b * 100),
  };
}

export function hwbToRgb({ h, w, b }: HwbColor): RgbColor {
  let wn = clamp(w, 0, 100) / 100;
  let bn = clamp(b, 0, 100) / 100;
  if (wn + bn >= 1) {
    const gray = Math.round((wn / (wn + bn)) * 255);
    return { r: gray, g: gray, b: gray };
  }
  const pure = hslToRgb({ h, s: 100, l: 50 });
  const factor = 1 - wn - bn;
  return {
    r: Math.round(((pure.r / 255) * factor + wn) * 255),
    g: Math.round(((pure.g / 255) * factor + wn) * 255),
    b: Math.round(((pure.b / 255) * factor + wn) * 255),
  };
}

export function rgbToCmyk({ r, g, b }: RgbColor): CmykColor {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;

  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1 - 1e-6) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  const c = (1 - rn - k) / (1 - k);
  const m = (1 - gn - k) / (1 - k);
  const y = (1 - bn - k) / (1 - k);

  return {
    c: Math.round(c * 100),
    m: Math.round(m * 100),
    y: Math.round(y * 100),
    k: Math.round(k * 100),
  };
}

function srgbChannelToLinear(c: number): number {
  const v = clamp(c, 0, 255) / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToSrgbChannel(v: number): number {
  const clamped = clamp(v, 0, 1);
  const srgb =
    clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(clamp(srgb * 255, 0, 255));
}

export function rgbToOklab(rgb: RgbColor): { L: number; a: number; b: number } {
  const r = srgbChannelToLinear(rgb.r);
  const g = srgbChannelToLinear(rgb.g);
  const b = srgbChannelToLinear(rgb.b);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  };
}

export function rgbToOklch(rgb: RgbColor): OklchColor {
  const { L, a, b } = rgbToOklab(rgb);
  const c = Math.sqrt(a * a + b * b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return {
    l: Number((L * 100).toFixed(1)),
    c: Number(c.toFixed(3)),
    h: c < 0.0005 ? 0 : Math.round(normalizeHue(h)),
  };
}

export function oklchToRgb({ l, c, h }: OklchColor): RgbColor {
  const L = clamp(l, 0, 100) / 100;
  const rad = (normalizeHue(h) * Math.PI) / 180;
  const a = c * Math.cos(rad);
  const b = c * Math.sin(rad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const rLin = 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const gLin = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const bLin = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;

  return {
    r: linearToSrgbChannel(rLin),
    g: linearToSrgbChannel(gLin),
    b: linearToSrgbChannel(bLin),
  };
}

export function getAllColorFormats(hexInput: string) {
  const hex = normalizeHex(hexInput);
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb);
  const hsv = rgbToHsv(rgb);
  const hwb = rgbToHwb(rgb);
  const cmyk = rgbToCmyk(rgb);
  const oklch = rgbToOklch(rgb);

  return {
    hex,
    rgb,
    hsl,
    hsv,
    hwb,
    cmyk,
    oklch,
    formatted: {
      hex,
      rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
      hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
      hsv: `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`,
      hwb: `hwb(${hwb.h} ${hwb.w}% ${hwb.b}%)`,
      cmyk: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`,
      oklch: `oklch(${oklch.l}% ${oklch.c} ${oklch.h})`,
    },
  };
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const rl = srgbChannelToLinear(r);
  const gl = srgbChannelToLinear(g);
  const bl = srgbChannelToLinear(b);
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function getWcagRating(ratio: number): {
  aaNormal: boolean;
  aaLarge: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
  label: 'AAA' | 'AA' | 'AA Large' | 'Fail';
} {
  const aaNormal = ratio >= 4.5;
  const aaLarge = ratio >= 3.0;
  const aaaNormal = ratio >= 7.0;
  const aaaLarge = ratio >= 4.5;
  let label: 'AAA' | 'AA' | 'AA Large' | 'Fail' = 'Fail';
  if (aaaNormal) label = 'AAA';
  else if (aaNormal) label = 'AA';
  else if (aaLarge) label = 'AA Large';

  return { aaNormal, aaLarge, aaaNormal, aaaLarge, label };
}

export function getRecommendedTextColor(bgHex: string): '#FFFFFF' | '#0B0F19' {
  const contrastWhite = getContrastRatio(bgHex, '#FFFFFF');
  const contrastDark = getContrastRatio(bgHex, '#0B0F19');
  return contrastWhite >= contrastDark ? '#FFFFFF' : '#0B0F19';
}

// Machado, Oliveira, and Fernandes (2009) linear sRGB severity=1.0 simulation matrices
const CVD_MATRICES: Record<Exclude<ColorblindnessType, 'normal'>, number[][]> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  achromatopsia: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
};

export function simulateColorblindness(
  hex: string,
  mode: ColorblindnessType
): string {
  const norm = normalizeHex(hex);
  if (mode === 'normal') return norm;

  const rgb = hexToRgb(norm);
  const rl = srgbChannelToLinear(rgb.r);
  const gl = srgbChannelToLinear(rgb.g);
  const bl = srgbChannelToLinear(rgb.b);

  const m = CVD_MATRICES[mode];
  const rOut = m[0][0] * rl + m[0][1] * gl + m[0][2] * bl;
  const gOut = m[1][0] * rl + m[1][1] * gl + m[1][2] * bl;
  const bOut = m[2][0] * rl + m[2][1] * gl + m[2][2] * bl;

  return rgbToHex({
    r: linearToSrgbChannel(rOut),
    g: linearToSrgbChannel(gOut),
    b: linearToSrgbChannel(bOut),
  });
}

export function generateHarmony(baseHex: string, type: HarmonyType): string[] {
  const norm = normalizeHex(baseHex);
  const { h, s, l } = hexToHsl(norm);

  switch (type) {
    case 'complementary':
      return [norm, hslToHex({ h: normalizeHue(h + 180), s, l })];
    case 'analogous':
      return [
        hslToHex({ h: normalizeHue(h - 30), s, l }),
        norm,
        hslToHex({ h: normalizeHue(h + 30), s, l }),
      ];
    case 'triadic':
      return [
        norm,
        hslToHex({ h: normalizeHue(h + 120), s, l }),
        hslToHex({ h: normalizeHue(h + 240), s, l }),
      ];
    case 'split-complementary':
      return [
        norm,
        hslToHex({ h: normalizeHue(h + 150), s, l }),
        hslToHex({ h: normalizeHue(h + 210), s, l }),
      ];
    case 'tetradic':
      return [
        norm,
        hslToHex({ h: normalizeHue(h + 90), s, l }),
        hslToHex({ h: normalizeHue(h + 180), s, l }),
        hslToHex({ h: normalizeHue(h + 270), s, l }),
      ];
    case 'monochromatic':
    default:
      return [
        hslToHex({ h, s: clamp(s, 15, 100), l: clamp(l - 24, 10, 90) }),
        hslToHex({ h, s, l: clamp(l - 12, 12, 92) }),
        norm,
        hslToHex({ h, s: clamp(s - 6, 10, 100), l: clamp(l + 14, 15, 92) }),
        hslToHex({ h, s: clamp(s - 14, 8, 100), l: clamp(l + 26, 18, 95) }),
      ];
  }
}

export function generateFiveColorHarmony(
  baseHex: string,
  type: HarmonyType
): string[] {
  const norm = normalizeHex(baseHex);
  const { h, s, l } = hexToHsl(norm);

  switch (type) {
    case 'monochromatic':
      return generateHarmony(norm, 'monochromatic');
    case 'analogous':
      return [
        hslToHex({ h: normalizeHue(h - 40), s: clamp(s - 6, 15, 100), l: clamp(l + 6, 15, 88) }),
        hslToHex({ h: normalizeHue(h - 20), s, l }),
        norm,
        hslToHex({ h: normalizeHue(h + 20), s, l }),
        hslToHex({ h: normalizeHue(h + 40), s: clamp(s - 6, 15, 100), l: clamp(l - 8, 14, 88) }),
      ];
    case 'complementary':
      return [
        hslToHex({ h, s: clamp(s - 10, 15, 100), l: clamp(l + 18, 18, 92) }),
        norm,
        hslToHex({ h, s, l: clamp(l - 18, 12, 85) }),
        hslToHex({ h: normalizeHue(h + 180), s, l }),
        hslToHex({ h: normalizeHue(h + 180), s: clamp(s - 12, 15, 100), l: clamp(l + 16, 18, 90) }),
      ];
    case 'split-complementary':
      return [
        hslToHex({ h, s, l: clamp(l + 16, 18, 90) }),
        norm,
        hslToHex({ h: normalizeHue(h + 150), s, l }),
        hslToHex({ h: normalizeHue(h + 150), s: clamp(s - 10, 15, 100), l: clamp(l - 16, 14, 86) }),
        hslToHex({ h: normalizeHue(h + 210), s, l }),
      ];
    case 'triadic':
      return [
        hslToHex({ h, s: clamp(s - 8, 15, 100), l: clamp(l + 15, 16, 90) }),
        norm,
        hslToHex({ h: normalizeHue(h + 120), s, l }),
        hslToHex({ h: normalizeHue(h + 240), s, l }),
        hslToHex({ h: normalizeHue(h + 240), s: clamp(s - 10, 15, 100), l: clamp(l - 16, 14, 86) }),
      ];
    case 'tetradic':
      return [
        norm,
        hslToHex({ h: normalizeHue(h + 90), s, l }),
        hslToHex({ h: normalizeHue(h + 180), s, l }),
        hslToHex({ h: normalizeHue(h + 270), s, l }),
        hslToHex({ h, s: clamp(s - 15, 10, 100), l: clamp(l + 22, 18, 92) }),
      ];
  }
}

export function generateTints(hex: string, count = 6): string[] {
  const { r, g, b } = hexToRgb(hex);
  const tints: string[] = [];
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    tints.push(
      rgbToHex({
        r: r + (255 - r) * t,
        g: g + (255 - g) * t,
        b: b + (255 - b) * t,
      })
    );
  }
  return tints;
}

export function generateShades(hex: string, count = 6): string[] {
  const { r, g, b } = hexToRgb(hex);
  const shades: string[] = [];
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    shades.push(
      rgbToHex({
        r: r * (1 - t),
        g: g * (1 - t),
        b: b * (1 - t),
      })
    );
  }
  return shades;
}

export function oklabDistance(hexA: string, hexB: string): number {
  const labA = rgbToOklab(hexToRgb(hexA));
  const labB = rgbToOklab(hexToRgb(hexB));
  const dL = labA.L - labB.L;
  const da = labA.a - labB.a;
  const db = labA.b - labB.b;
  return Math.sqrt(dL * dL + da * da + db * db);
}

export function generateSimilarColors(hex: string, count = 6): string[] {
  const norm = normalizeHex(hex);
  const { h, s, l } = hexToHsl(norm);
  const candidates: Array<{ hex: string; dist: number }> = [];

  const offsets = [
    { dh: -14, ds: -6, dl: 4 },
    { dh: -8, ds: 6, dl: -5 },
    { dh: 8, ds: -4, dl: 6 },
    { dh: 14, ds: 5, dl: -4 },
    { dh: -20, ds: -10, dl: -8 },
    { dh: 20, ds: -10, dl: 8 },
    { dh: 4, ds: -16, dl: 2 },
    { dh: -4, ds: 12, dl: -8 },
  ];

  const seen = new Set<string>([norm]);
  for (const off of offsets) {
    const cand = hslToHex({
      h: normalizeHue(h + off.dh),
      s: clamp(s + off.ds, 6, 100),
      l: clamp(l + off.dl, 10, 92),
    });
    if (!seen.has(cand)) {
      seen.add(cand);
      candidates.push({ hex: cand, dist: oklabDistance(norm, cand) });
    }
  }

  return candidates
    .sort((a, b) => a.dist - b.dist)
    .slice(0, count)
    .map((item) => item.hex);
}

export interface MixInput {
  color: string;
  weight: number;
}

export function mixColors(inputs: MixInput[]): string {
  const valid = inputs.filter((item) => item.weight > 0);
  if (valid.length === 0) return '#000000';

  const totalWeight = valid.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) return '#000000';

  // Linear sRGB weighted interpolation for physically accurate light mixing
  let rLin = 0;
  let gLin = 0;
  let bLin = 0;

  for (const item of valid) {
    const w = item.weight / totalWeight;
    const rgb = hexToRgb(item.color);
    rLin += srgbChannelToLinear(rgb.r) * w;
    gLin += srgbChannelToLinear(rgb.g) * w;
    bLin += srgbChannelToLinear(rgb.b) * w;
  }

  return rgbToHex({
    r: linearToSrgbChannel(rLin),
    g: linearToSrgbChannel(gLin),
    b: linearToSrgbChannel(bLin),
  });
}

export function getHueFamily(h: number, s: number, l: number): string {
  if (l >= 96 && s < 15) return 'White';
  if (l <= 7 && s < 20) return 'Black';
  if (s <= 10) return 'Gray';
  if (h < 15 || h >= 345) return 'Red';
  if (h < 42) return 'Orange';
  if (h < 68) return 'Yellow';
  if (h < 155) return 'Green';
  if (h <= 200) return 'Cyan';
  if (h < 255) return 'Blue';
  if (h < 295) return 'Purple';
  return 'Pink';
}

export function describeColor(hex: string): {
  family: string;
  brightness: string;
  saturationLabel: string;
  temperature: 'Warm' | 'Cool' | 'Neutral';
  adjective: string;
  summary: string;
} {
  const norm = normalizeHex(hex);
  const { h, s, l } = hexToHsl(norm);
  const family = getHueFamily(h, s, l);

  let brightness = 'Balanced';
  if (l <= 18) brightness = 'Very Dark';
  else if (l <= 36) brightness = 'Deep';
  else if (l >= 84) brightness = 'Pale';
  else if (l >= 66) brightness = 'Bright';

  let saturationLabel = 'Moderate';
  if (s <= 10) saturationLabel = 'Achromatic';
  else if (s <= 30) saturationLabel = 'Muted';
  else if (s >= 78) saturationLabel = 'Vibrant';
  else if (s >= 55) saturationLabel = 'Rich';

  let temperature: 'Warm' | 'Cool' | 'Neutral' = 'Neutral';
  if (s > 10) {
    if ((h >= 0 && h < 70) || h >= 300) temperature = 'Warm';
    else if (h >= 145 && h < 285) temperature = 'Cool';
    else temperature = 'Neutral';
  }

  const adjective =
    s <= 10
      ? brightness
      : `${brightness === 'Balanced' ? saturationLabel : brightness} ${family}`;

  const summary =
    s <= 10
      ? `A ${brightness.toLowerCase()} neutral ${family.toLowerCase()} tone (${l}% lightness) suited for typography, structural surfaces, and balanced contrast.`
      : `A ${brightness.toLowerCase()}, ${saturationLabel.toLowerCase()} ${family.toLowerCase()} sitting at ${h}° on the color wheel with a ${temperature.toLowerCase()} visual temperature.`;

  return {
    family,
    brightness,
    saturationLabel,
    temperature,
    adjective,
    summary,
  };
}

export function analyzePaletteAccessibility(colors: string[]) {
  const cleaned = colors.map((c) => normalizeHex(c));
  const pairs: Array<{
    a: string;
    b: string;
    ratio: number;
    rating: ReturnType<typeof getWcagRating>;
  }> = [];

  for (let i = 0; i < cleaned.length; i++) {
    for (let j = i + 1; j < cleaned.length; j++) {
      const ratio = getContrastRatio(cleaned[i], cleaned[j]);
      pairs.push({
        a: cleaned[i],
        b: cleaned[j],
        ratio,
        rating: getWcagRating(ratio),
      });
    }
  }

  const aaCount = pairs.filter((p) => p.rating.aaNormal).length;
  const maxContrast = pairs.reduce((m, p) => Math.max(m, p.ratio), 1);

  // Check colorblind distinctness across deuteranopia & protanopia
  const deutColors = cleaned.map((c) => simulateColorblindness(c, 'deuteranopia'));
  let minDeutDist = Infinity;
  for (let i = 0; i < deutColors.length; i++) {
    for (let j = i + 1; j < deutColors.length; j++) {
      minDeutDist = Math.min(minDeutDist, oklabDistance(deutColors[i], deutColors[j]));
    }
  }
  const cvdSafe = cleaned.length < 2 ? true : minDeutDist > 0.08;

  let grade: 'A' | 'B' | 'C' | 'D' = 'B';
  if (maxContrast >= 7 && aaCount >= Math.max(1, Math.floor(pairs.length / 3)) && cvdSafe) {
    grade = 'A';
  } else if (maxContrast >= 4.5 && aaCount >= 1) {
    grade = 'B';
  } else if (maxContrast >= 3) {
    grade = 'C';
  } else {
    grade = 'D';
  }

  const recommendations: string[] = [];
  if (maxContrast < 4.5) {
    recommendations.push(
      'No color pair meets WCAG AA (4.5:1) for normal text. Add a deeper shade or brighter tint.'
    );
  } else {
    recommendations.push(
      `Strongest readable pair achieves ${maxContrast.toFixed(2)}:1 contrast (${getWcagRating(maxContrast).label}).`
    );
  }
  if (!cvdSafe) {
    recommendations.push(
      'Two or more colors converge closely under Deuteranopia simulation; separate their lightness levels.'
    );
  } else {
    recommendations.push(
      'Swatches maintain perceptual separation under red-green (Deuteranopia) simulation.'
    );
  }

  return {
    pairs,
    aaCount,
    maxContrast,
    cvdSafe,
    grade,
    recommendations,
  };
}

export function buildGradientCss(params: {
  type: GradientType;
  angle: number;
  radialShape?: 'circle' | 'ellipse';
  radialPosition?: string;
  stops: GradientStop[];
  meshPoints?: Array<{ color: string; x: number; y: number }>;
}): string {
  const sorted = [...params.stops].sort((a, b) => a.position - b.position);
  const stopList = sorted
    .map((s) => `${normalizeHex(s.color)} ${clamp(Math.round(s.position), 0, 100)}%`)
    .join(', ');

  if (params.type === 'radial') {
    const shape = params.radialShape ?? 'circle';
    const pos = params.radialPosition ?? 'center';
    return `radial-gradient(${shape} at ${pos}, ${stopList})`;
  }

  if (params.type === 'conic') {
    const angle = Math.round(normalizeHue(params.angle));
    const pos = params.radialPosition ?? 'center';
    return `conic-gradient(from ${angle}deg at ${pos}, ${stopList})`;
  }

  if (params.type === 'mesh') {
    const fallbackPoints = sorted.map((s, idx) => {
      const presetCoords = [
        { x: 18, y: 22 },
        { x: 82, y: 20 },
        { x: 78, y: 80 },
        { x: 20, y: 78 },
        { x: 50, y: 50 },
      ];
      const coord = presetCoords[idx % presetCoords.length];
      return { color: s.color, x: coord.x, y: coord.y };
    });
    const points = params.meshPoints && params.meshPoints.length >= 2 ? params.meshPoints : fallbackPoints;
    return points
      .map(
        (pt) =>
          `radial-gradient(circle at ${clamp(Math.round(pt.x), 0, 100)}% ${clamp(Math.round(pt.y), 0, 100)}%, ${normalizeHex(pt.color)} 0%, transparent 62%)`
      )
      .join(', ');
  }

  const angle = Math.round(normalizeHue(params.angle));
  return `linear-gradient(${angle}deg, ${stopList})`;
}

export function buildGradientMotionCss(params: {
  motion: 'none' | 'slow-rotate' | 'aura-drift' | 'prism-shimmer';
  type: GradientType;
  gradientCss: string;
  fallbackColor: string;
}): string {
  const base = `.prizm-gradient {\n  background-color: ${normalizeHex(params.fallbackColor)};\n  background-image: ${params.gradientCss};`;
  if (params.motion === 'none') {
    return `${base}\n}`;
  }
  if (params.motion === 'slow-rotate') {
    return `${base}\n  background-size: 160% 160%;\n  animation: prizm-hue-rotate 10s linear infinite;\n}\n\n@keyframes prizm-hue-rotate {\n  0% { filter: hue-rotate(0deg); }\n  100% { filter: hue-rotate(360deg); }\n}`;
  }
  if (params.motion === 'aura-drift') {
    return `${base}\n  background-size: 200% 200%;\n  animation: prizm-aura-drift 8s ease-in-out infinite alternate;\n}\n\n@keyframes prizm-aura-drift {\n  0% { background-position: 0% 25%; }\n  50% { background-position: 100% 75%; }\n  100% { background-position: 20% 100%; }\n}`;
  }
  return `${base}\n  background-size: 220% 220%;\n  animation: prizm-shimmer 6s ease infinite;\n}\n\n@keyframes prizm-shimmer {\n  0%, 100% { background-position: 0% 50%; filter: brightness(1); }\n  50% { background-position: 100% 50%; filter: brightness(1.08); }\n}`;
}

export function computeLinearGradientCoords(
  width: number,
  height: number,
  angleDeg: number
): { x0: number; y0: number; x1: number; y1: number } {
  const rad = (normalizeHue(angleDeg) * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const lineLength = Math.abs(width * dx) + Math.abs(height * dy);
  const cx = width / 2;
  const cy = height / 2;
  const half = lineLength / 2;

  return {
    x0: cx - dx * half,
    y0: cy - dy * half,
    x1: cx + dx * half,
    y1: cy + dy * half,
  };
}

export function computeRadialGradientCoords(
  width: number,
  height: number,
  position = 'center'
): { cx: number; cy: number; radiusCircle: number; rx: number; ry: number } {
  let cx = width / 2;
  let cy = height / 2;
  const pos = position.toLowerCase();
  if (pos.includes('left')) cx = 0;
  else if (pos.includes('right')) cx = width;
  if (pos.includes('top')) cy = 0;
  else if (pos.includes('bottom')) cy = height;

  const dxMax = Math.max(cx, width - cx);
  const dyMax = Math.max(cy, height - cy);
  const radiusCircle = Math.hypot(dxMax, dyMax);

  return {
    cx,
    cy,
    radiusCircle,
    rx: dxMax * Math.SQRT2,
    ry: dyMax * Math.SQRT2,
  };
}

// ============================================================
// OKLCH 50-950 Perceptual Shade Scale
// ============================================================

export interface OklchScaleStop {
  step: number;
  hex: string;
  oklch: OklchColor;
}

const SCALE_STEPS: Array<{ step: number; lTarget: number; chromaFactor: number }> = [
  { step: 50, lTarget: 97.2, chromaFactor: 0.22 },
  { step: 100, lTarget: 93.4, chromaFactor: 0.36 },
  { step: 200, lTarget: 86.2, chromaFactor: 0.56 },
  { step: 300, lTarget: 77.5, chromaFactor: 0.78 },
  { step: 400, lTarget: 68.0, chromaFactor: 0.94 },
  { step: 500, lTarget: 58.5, chromaFactor: 1.0 },
  { step: 600, lTarget: 49.0, chromaFactor: 0.96 },
  { step: 700, lTarget: 39.8, chromaFactor: 0.86 },
  { step: 800, lTarget: 30.8, chromaFactor: 0.72 },
  { step: 900, lTarget: 22.8, chromaFactor: 0.56 },
  { step: 950, lTarget: 15.2, chromaFactor: 0.42 },
];

export function oklchToLinearSrgb({ l, c, h }: OklchColor): { r: number; g: number; b: number } {
  const L = clamp(l, 0, 100) / 100;
  const rad = (normalizeHue(h) * Math.PI) / 180;
  const a = c * Math.cos(rad);
  const b = c * Math.sin(rad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  return {
    r: 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    g: -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    b: -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  };
}

export function isOklchInSrgbGamut(oklch: OklchColor, eps = 0.0015): boolean {
  const lin = oklchToLinearSrgb(oklch);
  return (
    lin.r >= -eps && lin.r <= 1 + eps &&
    lin.g >= -eps && lin.g <= 1 + eps &&
    lin.b >= -eps && lin.b <= 1 + eps
  );
}

export function gamutMapOklchToSrgb(oklch: OklchColor): { hex: string; mappedC: number } {
  if (isOklchInSrgbGamut(oklch)) {
    return { hex: rgbToHex(oklchToRgb(oklch)), mappedC: Number(oklch.c.toFixed(3)) };
  }
  let lo = 0;
  let hi = oklch.c;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (isOklchInSrgbGamut({ l: oklch.l, c: mid, h: oklch.h }, 0.0005)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const safe = { l: oklch.l, c: lo, h: oklch.h };
  return { hex: rgbToHex(oklchToRgb(safe)), mappedC: Number(lo.toFixed(3)) };
}

export function generateOklchScale(hexInput: string): OklchScaleStop[] {
  const norm = normalizeHex(hexInput);
  const base = rgbToOklch(hexToRgb(norm));
  const baseChroma = Math.max(0.01, base.c);

  return SCALE_STEPS.map(({ step, lTarget, chromaFactor }) => {
    const desiredC = base.c < 0.01 ? base.c : Number((baseChroma * chromaFactor).toFixed(3));
    const mapped = gamutMapOklchToSrgb({ l: lTarget, c: desiredC, h: base.h });
    const actualOklch = rgbToOklch(hexToRgb(mapped.hex));
    return {
      step,
      hex: mapped.hex,
      oklch: actualOklch,
    };
  });
}

// ============================================================
// APCA (WCAG 3) Contrast & Full-Palette Matrix
// ============================================================

export interface ApcaResult {
  lc: number;
  absLc: number;
  polarity: 'BoW' | 'WoB';
  level: string;
}

export function getApcaContrast(fgHex: string, bgHex: string): ApcaResult {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);

  const toLinear = (c: number) => Math.pow(clamp(c, 0, 255) / 255, 2.4);
  const yTxtRaw = 0.2126729 * toLinear(fg.r) + 0.7151522 * toLinear(fg.g) + 0.072175 * toLinear(fg.b);
  const yBgRaw = 0.2126729 * toLinear(bg.r) + 0.7151522 * toLinear(bg.g) + 0.072175 * toLinear(bg.b);

  const softClamp = (y: number) => (y > 0.022 ? y : y + Math.pow(0.022 - y, 1.414));
  const yTxt = softClamp(yTxtRaw);
  const yBg = softClamp(yBgRaw);

  let sapc = 0;
  let outputContrast = 0;
  const polarity: 'BoW' | 'WoB' = yBg > yTxt ? 'BoW' : 'WoB';

  if (Math.abs(yBg - yTxt) >= 0.0005) {
    if (yBg > yTxt) {
      sapc = (Math.pow(yBg, 0.56) - Math.pow(yTxt, 0.57)) * 1.14;
      outputContrast = sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
    } else {
      sapc = (Math.pow(yBg, 0.65) - Math.pow(yTxt, 0.62)) * 1.14;
      outputContrast = sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
    }
  }

  const lc = Number(outputContrast.toFixed(1));
  const absLc = Number(Math.abs(lc).toFixed(1));
  let level = 'Fail (< 30)';
  if (absLc >= 90) level = 'Preferred Body (Lc ≥ 90)';
  else if (absLc >= 75) level = 'Body Text (Lc ≥ 75)';
  else if (absLc >= 60) level = 'Large / UI Text (Lc ≥ 60)';
  else if (absLc >= 45) level = 'Headlines (Lc ≥ 45)';
  else if (absLc >= 30) level = 'Spot / Non-text (Lc ≥ 30)';

  return { lc, absLc, polarity, level };
}

export interface ContrastMatrixCell {
  fg: string;
  bg: string;
  wcagRatio: number;
  wcagRating: ReturnType<typeof getWcagRating>;
  apca: ApcaResult;
}

export function buildContrastMatrix(colors: string[]): ContrastMatrixCell[][] {
  const normalized = colors.map((c) => normalizeHex(c));
  return normalized.map((fg) =>
    normalized.map((bg) => {
      const wcagRatio = getContrastRatio(fg, bg);
      return {
        fg,
        bg,
        wcagRatio,
        wcagRating: getWcagRating(wcagRatio),
        apca: getApcaContrast(fg, bg),
      };
    })
  );
}

// ============================================================
// Wide-Gamut (Display-P3 / OKLCH) & Print Proofing Inspector
// ============================================================

export function findMaxSrgbChroma(l: number, h: number, maxC = 0.4): number {
  let lo = 0;
  let hi = maxC;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (isOklchInSrgbGamut({ l, c: mid, h }, 0.0005)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return Number(lo.toFixed(3));
}

export interface GamutPrintAnalysis {
  oklch: OklchColor;
  oklchCss: string;
  inSrgbGamut: boolean;
  inP3Gamut: boolean;
  linearSrgb: { r: number; g: number; b: number };
  mappedChroma: number;
  chromaClipped: number;
  maxSrgbChroma: number;
  srgbFallbackHex: string;
  p3Css: string;
  p3Channels: { r: number; g: number; b: number };
  cmyk: CmykColor;
  printProofHex: string;
  totalInkCoverage: number;
  printDeltaE: number;
  printShiftLabel: 'Minimal' | 'Moderate' | 'Significant';
}

export function oklchToDisplayP3(oklch: OklchColor): {
  r: number;
  g: number;
  b: number;
  inP3Gamut: boolean;
  css: string;
} {
  // Linear sRGB -> XYZ D65 -> Linear Display-P3
  const srgb = oklchToLinearSrgb(oklch);
  const x = 0.4124564 * srgb.r + 0.3575761 * srgb.g + 0.1804375 * srgb.b;
  const y = 0.2126729 * srgb.r + 0.7151522 * srgb.g + 0.072175 * srgb.b;
  const z = 0.0193339 * srgb.r + 0.119192 * srgb.g + 0.9503041 * srgb.b;

  const p3R = 2.4934969 * x - 0.9313836 * y - 0.4027108 * z;
  const p3G = -0.829489 * x + 1.7626641 * y + 0.0236247 * z;
  const p3B = 0.0358458 * x - 0.0761724 * y + 0.9568845 * z;

  const eps = 0.002;
  const inP3Gamut =
    p3R >= -eps && p3R <= 1 + eps &&
    p3G >= -eps && p3G <= 1 + eps &&
    p3B >= -eps && p3B <= 1 + eps;

  const encodeP3 = (v: number) => {
    const c = clamp(v, 0, 1);
    return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  };

  const r = Number(encodeP3(p3R).toFixed(4));
  const g = Number(encodeP3(p3G).toFixed(4));
  const b = Number(encodeP3(p3B).toFixed(4));

  return {
    r,
    g,
    b,
    inP3Gamut,
    css: `color(display-p3 ${r} ${g} ${b})`,
  };
}

export function cmykToSrgbProof({ c, m, y, k }: CmykColor): string {
  // Simulates standard coated offset CMYK ink density limitations (reduced luminance & cyan-yellow vibrancy)
  const cn = clamp(c, 0, 100) / 100;
  const mn = clamp(m, 0, 100) / 100;
  const yn = clamp(y, 0, 100) / 100;
  const kn = clamp(k, 0, 100) / 100;

  const r = 255 * (1 - cn * 0.92) * (1 - kn * 0.94);
  const g = 255 * (1 - mn * 0.94) * (1 - kn * 0.94);
  const b = 255 * (1 - yn * 0.9) * (1 - kn * 0.95);
  return rgbToHex({ r, g, b });
}

export function analyzeGamutAndPrint(
  hexInput: string,
  overrideOklch?: OklchColor
): GamutPrintAnalysis {
  const baseHex = normalizeHex(hexInput);
  const oklch = overrideOklch ?? rgbToOklch(hexToRgb(baseHex));
  const lin = oklchToLinearSrgb(oklch);
  const inSrgbGamut = isOklchInSrgbGamut(oklch);
  const mapped = gamutMapOklchToSrgb(oklch);
  const maxSrgbChroma = findMaxSrgbChroma(oklch.l, oklch.h);
  const srgbFallbackHex = mapped.hex;
  const p3 = oklchToDisplayP3(oklch);
  const cmyk = rgbToCmyk(hexToRgb(srgbFallbackHex));
  const printProofHex = cmykToSrgbProof(cmyk);
  const totalInkCoverage = cmyk.c + cmyk.m + cmyk.y + cmyk.k;
  const printDeltaE = Number((oklabDistance(srgbFallbackHex, printProofHex) * 100).toFixed(1));

  let printShiftLabel: 'Minimal' | 'Moderate' | 'Significant' = 'Minimal';
  if (printDeltaE >= 9) printShiftLabel = 'Significant';
  else if (printDeltaE >= 4.5) printShiftLabel = 'Moderate';

  return {
    oklch,
    oklchCss: `oklch(${oklch.l}% ${oklch.c} ${oklch.h})`,
    inSrgbGamut,
    inP3Gamut: p3.inP3Gamut,
    linearSrgb: {
      r: Number(lin.r.toFixed(3)),
      g: Number(lin.g.toFixed(3)),
      b: Number(lin.b.toFixed(3)),
    },
    mappedChroma: mapped.mappedC,
    chromaClipped: Number(Math.max(0, oklch.c - mapped.mappedC).toFixed(3)),
    maxSrgbChroma,
    srgbFallbackHex,
    p3Css: p3.css,
    p3Channels: { r: p3.r, g: p3.g, b: p3.b },
    cmyk,
    printProofHex,
    totalInkCoverage,
    printDeltaE,
    printShiftLabel,
  };
}


