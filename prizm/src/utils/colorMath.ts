import type {
  RgbColor,
  HslColor,
  OklchColor,
  LabColor,
  GradientStop,
  GradientSpace,
} from '../types/prizm.ts';

/**
 * Prizm Exact Color Mathematics Engine
 * Pure algorithmic color conversions, WCAG 2.1 contrast,
 * Machado-Oliveira-Fernandes CVD simulation matrices, OKLab/OKLCH math,
 * harmony geometry, gradient math, and semantic palette analysis.
 */

const clamp = (val: number, min: number, max: number): number => Math.min(max, Math.max(min, val));
const mod360 = (deg: number): number => ((deg % 360) + 360) % 360;

/** Palette size limits (Palette Maker, saved palettes, active palette). Default palettes have 5. */
export const PALETTE_MIN_COLORS = 2;
export const PALETTE_MAX_COLORS = 10;

export function normalizeHex(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  let s = input.trim();
  if (!s) return null;
  if (s.startsWith('#')) s = s.slice(1);
  if (/^[0-9a-fA-F]{3}$/.test(s)) {
    s = s
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
  return `#${s.toUpperCase()}`;
}

export function isValidHex(input: unknown): boolean {
  return normalizeHex(input) !== null;
}

export function parseRgbInput(input: unknown): RgbColor | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.trim();
  const match =
    cleaned.match(/^rgb\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*\)$/i) ||
    cleaned.match(/^(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)$/);
  if (!match) return null;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  if (
    !Number.isInteger(r) ||
    !Number.isInteger(g) ||
    !Number.isInteger(b) ||
    r < 0 ||
    r > 255 ||
    g < 0 ||
    g > 255 ||
    b < 0 ||
    b > 255
  ) {
    return null;
  }
  return { r, g, b };
}

export function parseHslInput(input: unknown): HslColor | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.trim();
  const match =
    cleaned.match(/^hsl\s*\(\s*(-?\d+(?:\.\d+)?)\s*(?:deg)?\s*,\s*(-?\d+(?:\.\d+)?)%\s*,\s*(-?\d+(?:\.\d+)?)%\s*\)$/i) ||
    cleaned.match(/^(-?\d+(?:\.\d+)?)\s*(?:deg)?\s*,\s*(-?\d+(?:\.\d+)?)%?\s*,\s*(-?\d+(?:\.\d+)?)%?$/i);
  if (!match) return null;
  const h = Number(match[1]);
  const s = Number(match[2]);
  const l = Number(match[3]);
  if (
    !Number.isFinite(h) ||
    !Number.isFinite(s) ||
    !Number.isFinite(l) ||
    h < 0 ||
    h > 360 ||
    s < 0 ||
    s > 100 ||
    l < 0 ||
    l > 100
  ) {
    return null;
  }
  return { h: Math.round(h), s: Math.round(s), l: Math.round(l) };
}

export function hexToRgb(hex: unknown): RgbColor {
  const norm = normalizeHex(hex);
  if (!norm) return null as any;
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: { r: number; g: number; b: number }): string {
  const toByte = (n: number): string => clamp(Math.round(Number.isFinite(n) ? n : 0), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

export function rgbToHsl({ r, g, b }: { r: number; g: number; b: number }): HslColor {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = 60 * (((gn - bn) / d) % 6);
        break;
      case gn:
        h = 60 * ((bn - rn) / d + 2);
        break;
      default:
        h = 60 * ((rn - gn) / d + 4);
        break;
    }
  }
  return {
    h: Math.round(mod360(h)),
    s: Math.round(clamp(s * 100, 0, 100)),
    l: Math.round(clamp(l * 100, 0, 100)),
  };
}

export function hslToRgb({ h, s, l }: { h: number; s: number; l: number }): RgbColor {
  const hn = mod360(h);
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r1 = 0, g1 = 0, b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return {
    r: clamp(Math.round((r1 + m) * 255), 0, 255),
    g: clamp(Math.round((g1 + m) * 255), 0, 255),
    b: clamp(Math.round((b1 + m) * 255), 0, 255),
  };
}

export function rgbToHsv({ r, g, b }: { r: number; g: number; b: number }): { h: number; s: number; v: number } {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
  }
  const s = max === 0 ? 0 : d / max;
  return {
    h: Math.round(mod360(h)),
    s: Math.round(clamp(s * 100, 0, 100)),
    v: Math.round(clamp(max * 100, 0, 100)),
  };
}

/**
 * Unrounded RGB -> HSV. Use this when the HSV value is stored and converted back to RGB (e.g. the
 * color picker): rgbToHsv rounds to whole numbers, so a round trip can drift, e.g. #708090 -> #6F7F8F.
 */
export function rgbToHsvExact({ r, g, b }: { r: number; g: number; b: number }): { h: number; s: number; v: number } {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
  }
  return {
    h: mod360(h),
    s: max === 0 ? 0 : (d / max) * 100,
    v: max * 100,
  };
}

export function hsvToRgb({ h, s, v }: { h: number; s: number; v: number }): RgbColor {
  const hn = mod360(h);
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;
  let r1 = 0, g1 = 0, b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return {
    r: clamp(Math.round((r1 + m) * 255), 0, 255),
    g: clamp(Math.round((g1 + m) * 255), 0, 255),
    b: clamp(Math.round((b1 + m) * 255), 0, 255),
  };
}

export function rgbToHwb({ r, g, b }: { r: number; g: number; b: number }): { h: number; w: number; b: number } {
  const { h } = rgbToHsl({ r, g, b });
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const w = Math.min(rn, gn, bn);
  const bl = 1 - Math.max(rn, gn, bn);
  return {
    h,
    w: Math.round(clamp(w * 100, 0, 100)),
    b: Math.round(clamp(bl * 100, 0, 100)),
  };
}

export function hwbToRgb({ h, w, b }: { h: number; w: number; b: number }): RgbColor {
  let wn = clamp(w, 0, 100) / 100;
  let bn = clamp(b, 0, 100) / 100;
  const sum = wn + bn;
  if (sum >= 1) {
    const gray = Math.round((wn / sum) * 255);
    return { r: gray, g: gray, b: gray };
  }
  const pure = hslToRgb({ h, s: 100, l: 50 });
  const scale = 1 - wn - bn;
  return {
    r: clamp(Math.round((pure.r / 255) * scale * 255 + wn * 255), 0, 255),
    g: clamp(Math.round((pure.g / 255) * scale * 255 + wn * 255), 0, 255),
    b: clamp(Math.round((pure.b / 255) * scale * 255 + wn * 255), 0, 255),
  };
}

export function rgbToCmyk({ r, g, b }: { r: number; g: number; b: number }): { c: number; m: number; y: number; k: number } {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1 - 1e-9) return { c: 0, m: 0, y: 0, k: 100 };
  const c = (1 - rn - k) / (1 - k);
  const m = (1 - gn - k) / (1 - k);
  const y = (1 - bn - k) / (1 - k);
  return {
    c: Math.round(clamp(c * 100, 0, 100)),
    m: Math.round(clamp(m * 100, 0, 100)),
    y: Math.round(clamp(y * 100, 0, 100)),
    k: Math.round(clamp(k * 100, 0, 100)),
  };
}

const srgbChannelToLinear = (c8: number): number => {
  const v = clamp(c8, 0, 255) / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

const linearToSrgbChannel = (lin: number): number => {
  const v = clamp(lin, 0, 1);
  const enc = v <= 0.0031308 ? 12.92 * v : 1.055 * (v ** (1 / 2.4)) - 0.055;
  return clamp(Math.round(enc * 255), 0, 255);
};

export function rgbToOklab({ r, g, b }: { r: number; g: number; b: number }): { L: number; a: number; b: number } {
  const lr = srgbChannelToLinear(r);
  const lg = srgbChannelToLinear(g);
  const lb = srgbChannelToLinear(b);

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  return {
    L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  };
}

function rgbToOklchExact(rgb: RgbColor): OklchColor {
  const lab = rgbToOklab(rgb);
  const c = Math.hypot(lab.a, lab.b);
  const h = c < 1e-6 ? 0 : mod360((Math.atan2(lab.b, lab.a) * 180) / Math.PI);
  return { l: lab.L * 100, c, h };
}

export function rgbToOklch(rgb: any): OklchColor {
  const exact = rgbToOklchExact(rgb);
  return {
    l: Number(exact.l.toFixed(1)),
    c: Number(exact.c.toFixed(3)),
    h: Math.round(exact.h),
  };
}

const CIE_D65_WHITE = { x: 95.047, y: 100.0, z: 108.883 };
const CIE_LAB_EPSILON = 216 / 24389;
const CIE_LAB_KAPPA = 24389 / 27;

/** Convert sRGB { r, g, b } to D65 CIE L*a*b*. */
export function rgbToLab({ r = 0, g = 0, b = 0 }: { r?: number; g?: number; b?: number } = {}): LabColor {
  const lr = srgbChannelToLinear(r);
  const lg = srgbChannelToLinear(g);
  const lb = srgbChannelToLinear(b);

  const x = ((0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb) * 100) / CIE_D65_WHITE.x;
  const y = ((0.2126729 * lr + 0.7151522 * lg + 0.0721750 * lb) * 100) / CIE_D65_WHITE.y;
  const z = ((0.0193339 * lr + 0.1191920 * lg + 0.9503041 * lb) * 100) / CIE_D65_WHITE.z;

  const f = (t: number): number => (t > CIE_LAB_EPSILON ? Math.cbrt(t) : (CIE_LAB_KAPPA * t + 16) / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

/** Convert D65 CIE L*a*b* { l, a, b } to clamped sRGB { r, g, b }. */
export function labToRgb({ l = 0, a = 0, b = 0 }: { l?: number; a?: number; b?: number } = {}): RgbColor {
  const ln = Number.isFinite(Number(l)) ? Number(l) : 0;
  const an = Number.isFinite(Number(a)) ? Number(a) : 0;
  const bn = Number.isFinite(Number(b)) ? Number(b) : 0;

  const fy = (ln + 16) / 116;
  const fx = an / 500 + fy;
  const fz = fy - bn / 200;

  const fx3 = fx * fx * fx;
  const fz3 = fz * fz * fz;
  const xr = fx3 > CIE_LAB_EPSILON ? fx3 : (116 * fx - 16) / CIE_LAB_KAPPA;
  const yr = ln > CIE_LAB_KAPPA * CIE_LAB_EPSILON ? fy * fy * fy : ln / CIE_LAB_KAPPA;
  const zr = fz3 > CIE_LAB_EPSILON ? fz3 : (116 * fz - 16) / CIE_LAB_KAPPA;

  const x = (xr * CIE_D65_WHITE.x) / 100;
  const y = (yr * CIE_D65_WHITE.y) / 100;
  const z = (zr * CIE_D65_WHITE.z) / 100;

  const lr = 3.2404542 * x - 1.5371385 * y - 0.4985314 * z;
  const lg = -0.9692660 * x + 1.8760108 * y + 0.0415560 * z;
  const lb = 0.0556434 * x - 0.2040259 * y + 1.0572252 * z;

  return {
    r: linearToSrgbChannel(lr),
    g: linearToSrgbChannel(lg),
    b: linearToSrgbChannel(lb),
  };
}

export function oklchToRgb({ l, c, h }: { l: number; c: number; h: number }): RgbColor {
  const L = clamp(l, 0, 100) / 100;
  const C = Math.max(0, c);
  const hRad = (mod360(h) * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const lr = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const lg = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const lb = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

  return {
    r: linearToSrgbChannel(lr),
    g: linearToSrgbChannel(lg),
    b: linearToSrgbChannel(lb),
  };
}

export function oklabDistance(hexA: unknown, hexB: unknown): number {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return 999;
  const a = rgbToOklab(rgbA);
  const b = rgbToOklab(rgbB);
  return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
}

export function formatRgb(rgb: any): string {
  if (!rgb) return '';
  return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
}

export function formatHsl(hsl: any): string {
  if (!hsl) return '';
  return `hsl(${hsl.h}deg, ${hsl.s}%, ${hsl.l}%)`;
}

export function formatHsv(hsv: any): string {
  if (!hsv) return '';
  return `hsv(${hsv.h}deg, ${hsv.s}%, ${hsv.v}%)`;
}

export function formatHwb(hwb: any): string {
  if (!hwb) return '';
  return `hwb(${hwb.h}deg ${hwb.w}% ${hwb.b}%)`;
}

export function formatCmyk(cmyk: any): string {
  if (!cmyk) return '';
  return `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;
}

export function formatOklch(oklch: any): string {
  if (!oklch) return '';
  return `oklch(${oklch.l}% ${oklch.c} ${oklch.h})`;
}

export function getAllColorFormats(hexInput: unknown): Record<string, any> {
  const hex = normalizeHex(hexInput) || '#8B75C9';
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
    strings: {
      hex,
      rgb: formatRgb(rgb),
      hsl: formatHsl(hsl),
      hsv: formatHsv(hsv),
      hwb: formatHwb(hwb),
      cmyk: formatCmyk(cmyk),
      oklch: formatOklch(oklch),
    },
  };
}

export function relativeLuminance(colorInput: any): number {
  const rgb = typeof colorInput === 'string' ? hexToRgb(colorInput) : colorInput;
  if (!rgb) return 0;
  const toLin = (c: number): number => {
    const v = clamp(c, 0, 255) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(rgb.r) + 0.7152 * toLin(rgb.g) + 0.0722 * toLin(rgb.b);
}

export function contrastRatio(hexA: unknown, hexB: unknown): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function wcagLevel(ratio: number): string {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA Large';
  return 'Fail';
}

export function recommendedTextColor(bgHex: unknown): string {
  const darkCandidate = '#0B0F19';
  const lightCandidate = '#FFFFFF';
  return contrastRatio(bgHex, darkCandidate) >= contrastRatio(bgHex, lightCandidate)
    ? darkCandidate
    : lightCandidate;
}

export function adjustContrastColor(fgHex: unknown, bgHex: unknown, targetRatio: number = 4.5): string {
  const fgNorm = normalizeHex(fgHex) || '#8B75C9';
  const bgNorm = normalizeHex(bgHex) || '#0B0F19';
  if (contrastRatio(fgNorm, bgNorm) >= targetRatio) return fgNorm;
  const fgRgb = hexToRgb(fgNorm);
  const hsl = rgbToHsl(fgRgb);
  const bgLum = relativeLuminance(bgNorm);
  const dir = bgLum < 0.5 ? 1 : -1;
  let best = fgNorm;
  for (let step = 1; step <= 100; step++) {
    const nextL = clamp(hsl.l + dir * step, 0, 100);
    const candidate = rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s, l: nextL }));
    best = candidate;
    if (contrastRatio(candidate, bgNorm) >= targetRatio) return candidate;
    if (nextL === 0 || nextL === 100) break;
  }
  return bgLum < 0.5 ? '#FFFFFF' : '#0B0F19';
}

/**
 * The first dark (or light) colour in the base's own hue that reads on it at targetRatio, walking
 * HSL lightness away from the base one step at a time. Null when the base is already too dark
 * (or too light) for any such partner to reach the ratio.
 */
export function findReadablePartner(baseHex: unknown, side: 'dark' | 'light', targetRatio: number = 4.5): string | null {
  const base = normalizeHex(baseHex);
  if (!base) return null;
  const hsl = rgbToHsl(hexToRgb(base));
  const dir = side === 'dark' ? -1 : 1;
  for (let l = hsl.l + dir; l >= 0 && l <= 100; l += dir) {
    const candidate = rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s, l }));
    if (contrastRatio(candidate, base) >= targetRatio) return candidate;
  }
  return null;
}

// Machado, Oliveira, Fernandes (2009) physiologically-based 100% CVD linear-RGB matrices
// plus BT.709 normalized luminance weights for achromatopsia
export const CVD_LINEAR_MATRICES: Record<string, number[][]> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.011820, 0.042940, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.303900],
  ],
  achromatopsia: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
};

export function simulateColorblindness(hexInput: unknown, mode: unknown = 'normal'): string {
  const hex = normalizeHex(hexInput);
  if (!hex) return '#000000';
  if (!mode || mode === 'normal') return hex;
  const m = CVD_LINEAR_MATRICES[String(mode)];
  if (!m) return hex;
  const rgb = hexToRgb(hex);
  const lr = srgbChannelToLinear(rgb.r);
  const lg = srgbChannelToLinear(rgb.g);
  const lb = srgbChannelToLinear(rgb.b);
  const nr = m[0][0] * lr + m[0][1] * lg + m[0][2] * lb;
  const ng = m[1][0] * lr + m[1][1] * lg + m[1][2] * lb;
  const nb = m[2][0] * lr + m[2][1] * lg + m[2][2] * lb;
  return rgbToHex({
    r: linearToSrgbChannel(nr),
    g: linearToSrgbChannel(ng),
    b: linearToSrgbChannel(nb),
  });
}

export function generateHarmony(baseHex: unknown, mode: string = 'complementary'): string[] {
  const hex = normalizeHex(baseHex) || '#8B75C9';
  const hsl = rgbToHsl(hexToRgb(hex));
  const atHue = (offset: number, lOffset: number = 0, sOffset: number = 0): string =>
    rgbToHex(
      hslToRgb({
        h: mod360(hsl.h + offset),
        s: clamp(hsl.s + sOffset, 8, 98),
        l: clamp(hsl.l + lOffset, 10, 92),
      })
    );

  switch (mode) {
    case 'complementary':
      return [hex, atHue(180)];
    case 'analogous':
      return [atHue(-30), hex, atHue(30)];
    case 'triadic':
      return [hex, atHue(120), atHue(240)];
    case 'split-complementary':
      return [hex, atHue(150), atHue(210)];
    case 'tetradic':
      return [hex, atHue(90), atHue(180), atHue(270)];
    case 'monochromatic':
      return [
        atHue(0, -28, 6),
        atHue(0, -14, 2),
        hex,
        atHue(0, 14, -4),
        atHue(0, 28, -10),
      ];
    default:
      return [hex, atHue(180)];
  }
}

export function generateQuickCreatePalette(baseHex: unknown, mode: string = 'analogous'): string[] {
  const hex = normalizeHex(baseHex) || '#8B75C9';
  const hsl = rgbToHsl(hexToRgb(hex));
  const make = (hOff: number, sVal: number, lVal: number): string =>
    rgbToHex(
      hslToRgb({
        h: mod360(hsl.h + hOff),
        s: clamp(sVal, 6, 98),
        l: clamp(lVal, 8, 94),
      })
    );

  const core = generateHarmony(hex, mode);
  if (core.length === 5) return core;
  if (mode === 'complementary') {
    return [
      make(0, hsl.s, clamp(hsl.l - 18, 12, 85)),
      hex,
      make(0, clamp(hsl.s - 12, 10, 95), clamp(hsl.l + 20, 18, 92)),
      core[1],
      make(180, hsl.s, clamp(hsl.l - 16, 12, 86)),
    ];
  }
  if (mode === 'analogous') {
    return [make(-40, hsl.s, hsl.l), make(-20, hsl.s, hsl.l), hex, make(20, hsl.s, hsl.l), make(40, hsl.s, hsl.l)];
  }
  if (mode === 'triadic') {
    return [
      core[0],
      make(0, clamp(hsl.s - 10, 12, 90), clamp(hsl.l + 20, 20, 92)),
      core[1],
      core[2],
      make(240, hsl.s, clamp(hsl.l - 16, 12, 84)),
    ];
  }
  if (mode === 'split-complementary') {
    return [
      core[0],
      make(0, clamp(hsl.s - 8, 12, 92), clamp(hsl.l + 18, 20, 90)),
      core[1],
      core[2],
      make(180, clamp(hsl.s - 18, 10, 88), clamp(hsl.l - 22, 10, 82)),
    ];
  }
  if (mode === 'tetradic') {
    return [
      core[0],
      core[1],
      core[2],
      core[3],
      make(0, clamp(hsl.s - 20, 8, 85), clamp(hsl.l + 22, 18, 92)),
    ];
  }
  return core.slice(0, 5);
}

export function generateTintsAndShades(baseHex: unknown): string[] {
  const hex = normalizeHex(baseHex) || '#8B75C9';
  const baseRgb = hexToRgb(hex);
  const mix = (target: RgbColor, t: number): string =>
    rgbToHex({
      r: Math.round(baseRgb.r + (target.r - baseRgb.r) * t),
      g: Math.round(baseRgb.g + (target.g - baseRgb.g) * t),
      b: Math.round(baseRgb.b + (target.b - baseRgb.b) * t),
    });

  const white = { r: 255, g: 255, b: 255 };
  const black = { r: 0, g: 0, b: 0 };
  const tints = [0.8, 0.64, 0.48, 0.32, 0.16].map((t) => mix(white, t));
  const shades = [0.16, 0.32, 0.48, 0.64, 0.8].map((t) => mix(black, t));
  return [...tints, hex, ...shades];
}

export function mixColorsWeighted(items: any[]): string {
  if (!Array.isArray(items) || items.length === 0) return '#000000';
  const valid = items
    .map((item) => {
      const rgb = hexToRgb(item.hex);
      const w = Number.isFinite(Number(item.weight)) ? Math.max(0, Number(item.weight)) : 0;
      return rgb ? { rgb, weight: w } : null;
    })
    .filter(Boolean) as { rgb: RgbColor; weight: number }[];

  if (valid.length === 0) return '#000000';
  let totalWeight = valid.reduce((acc, v) => acc + v.weight, 0);
  const effective = totalWeight <= 0
    ? valid.map((v) => ({ ...v, weight: 1 }))
    : valid;
  totalWeight = effective.reduce((acc, v) => acc + v.weight, 0);

  let lr = 0;
  let lg = 0;
  let lb = 0;
  for (const item of effective) {
    const ratio = item.weight / totalWeight;
    lr += srgbChannelToLinear(item.rgb.r) * ratio;
    lg += srgbChannelToLinear(item.rgb.g) * ratio;
    lb += srgbChannelToLinear(item.rgb.b) * ratio;
  }
  return rgbToHex({
    r: linearToSrgbChannel(lr),
    g: linearToSrgbChannel(lg),
    b: linearToSrgbChannel(lb),
  });
}

const DEFAULT_GRADIENT_RGB = { r: 139, g: 117, b: 201 };

function resolveRgbInput(color: any): RgbColor {
  if (
    color &&
    typeof color === 'object' &&
    Number.isFinite(color.r) &&
    Number.isFinite(color.g) &&
    Number.isFinite(color.b)
  ) {
    return {
      r: clamp(Math.round(color.r), 0, 255),
      g: clamp(Math.round(color.g), 0, 255),
      b: clamp(Math.round(color.b), 0, 255),
    };
  }
  return hexToRgb(color) || { ...DEFAULT_GRADIENT_RGB };
}

/** Normalize gradient interpolation space ('oklch' default | 'lab' | 'srgb'). */
export function normalizeGradientSpace(space: unknown): GradientSpace {
  const s = typeof space === 'string' ? space.trim().toLowerCase() : '';
  return s === 'lab' || s === 'srgb' ? s : 'oklch';
}

/** Interpolate between two colors at t in [0, 1] in OKLCH, CIE Lab, or sRGB. */
export function interpolateGradientColor(hexA: unknown, hexB: unknown, t: number, space: unknown = 'oklch'): RgbColor {
  const rgbA = resolveRgbInput(hexA);
  const rgbB = resolveRgbInput(hexB);
  const ratio = clamp(Number.isFinite(Number(t)) ? Number(t) : 0, 0, 1);
  if (ratio <= 0) return rgbA;
  if (ratio >= 1) return rgbB;

  const mode = normalizeGradientSpace(space);
  if (mode === 'srgb') {
    return {
      r: clamp(Math.round(rgbA.r + (rgbB.r - rgbA.r) * ratio), 0, 255),
      g: clamp(Math.round(rgbA.g + (rgbB.g - rgbA.g) * ratio), 0, 255),
      b: clamp(Math.round(rgbA.b + (rgbB.b - rgbA.b) * ratio), 0, 255),
    };
  }

  if (mode === 'lab') {
    const labA = rgbToLab(rgbA);
    const labB = rgbToLab(rgbB);
    return labToRgb({
      l: labA.l + (labB.l - labA.l) * ratio,
      a: labA.a + (labB.a - labA.a) * ratio,
      b: labA.b + (labB.b - labA.b) * ratio,
    });
  }

  const lchA = rgbToOklchExact(rgbA);
  const lchB = rgbToOklchExact(rgbB);
  const l = lchA.l + (lchB.l - lchA.l) * ratio;

  if (lchA.c < 1e-4 && lchB.c < 1e-4) {
    return oklchToRgb({ l, c: 0, h: 0 });
  }

  const hA = lchA.c < 1e-4 ? lchB.h : lchA.h;
  const hB = lchB.c < 1e-4 ? lchA.h : lchB.h;
  const dh = ((hB - hA + 540) % 360) - 180;
  const h = (hA + dh * ratio + 360) % 360;
  const c = lchA.c + (lchB.c - lchA.c) * ratio;
  return oklchToRgb({ l, c, h });
}

/** Normalize and sort gradient stops into 0..100% positions. */
export function normalizeGradientStops(stops: unknown): GradientStop[] {
  if (!Array.isArray(stops) || stops.length === 0) return [];
  return stops
    .map((s) => ({
      color: normalizeHex(s?.color) || '#8B75C9',
      position: clamp(Number.isFinite(Number(s?.position)) ? Number(s.position) : 0, 0, 100),
    }))
    .sort((a, b) => a.position - b.position);
}

/** Sample a sorted multi-stop gradient at t in [0, 1]. */
export function sampleGradientStops(stops: unknown, t: number, space: unknown = 'oklch'): RgbColor {
  const sorted = normalizeGradientStops(stops);
  if (sorted.length === 0) return { ...DEFAULT_GRADIENT_RGB };
  if (sorted.length === 1) return hexToRgb(sorted[0].color) || { ...DEFAULT_GRADIENT_RGB };

  const pos = clamp(Number.isFinite(Number(t)) ? Number(t) : 0, 0, 1) * 100;
  if (pos <= sorted[0].position) return hexToRgb(sorted[0].color);
  const last = sorted[sorted.length - 1];
  if (pos >= last.position) return hexToRgb(last.color);

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (pos >= a.position && pos <= b.position) {
      const span = b.position - a.position;
      if (span <= 1e-9) return hexToRgb(b.color);
      return interpolateGradientColor(a.color, b.color, (pos - a.position) / span, space);
    }
  }
  return hexToRgb(last.color);
}

/** Build CSS Color 4 linear-gradient or radial-gradient string from config. */
export function buildGradientCss(config: any): string {
  const type = config?.type === 'radial' ? 'radial' : 'linear';
  const angle = Number.isFinite(Number(config?.angle)) ? mod360(Number(config.angle)) : 135;
  const radialShape = config?.radialShape === 'circle' ? 'circle' : 'ellipse';
  const cx = clamp(Number.isFinite(Number(config?.centerX)) ? Number(config.centerX) : 50, 0, 100);
  const cy = clamp(Number.isFinite(Number(config?.centerY)) ? Number(config.centerY) : 50, 0, 100);
  const radialSize = clamp(
    Number.isFinite(Number(config?.radialSize)) ? Number(config.radialSize) : 100,
    20,
    200
  );
  const space = normalizeGradientSpace(config?.space);
  const spaceClause = space === 'srgb' ? '' : ` in ${space}`;
  const rawStops = Array.isArray(config?.stops) && config.stops.length >= 2
    ? config.stops
    : [
        { id: '1', color: '#8B75C9', position: 0 },
        { id: '2', color: '#65BFA5', position: 100 },
      ];
  const sorted = normalizeGradientStops(rawStops);

  if (type === 'radial') {
    const scale = radialSize / 100;
    const stopStr = sorted
      .map((s) => `${s.color} ${Math.round(s.position * scale)}%`)
      .join(', ');
    return `radial-gradient(${radialShape} closest-side at ${cx}% ${cy}%${spaceClause}, ${stopStr})`;
  }
  const stopStr = sorted
    .map((s) => `${s.color} ${Math.round(s.position)}%`)
    .join(', ');
  return `linear-gradient(${angle}deg${spaceClause}, ${stopStr})`;
}

export function computeLinearGradientCoords(angleDeg: number, width: number, height: number): { x0: number; y0: number; x1: number; y1: number } {
  const rad = ((mod360(angleDeg) - 90) * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const halfLen = (Math.abs(dx * width) + Math.abs(dy * height)) / 2;
  const cx = width / 2;
  const cy = height / 2;
  return {
    x0: cx - dx * halfLen,
    y0: cy - dy * halfLen,
    x1: cx + dx * halfLen,
    y1: cy + dy * halfLen,
  };
}

export function computeRadialGradientParams(
  shape: string,
  centerXPercent: number,
  centerYPercent: number,
  width: number,
  height: number,
  radialSizePercent: number = 100
): { cx: number; cy: number; rx: number; ry: number } {
  const cx = (clamp(centerXPercent, 0, 100) / 100) * width;
  const cy = (clamp(centerYPercent, 0, 100) / 100) * height;
  const scale =
    clamp(Number.isFinite(Number(radialSizePercent)) ? Number(radialSizePercent) : 100, 20, 200) /
    100;
  const dx = Math.max(Math.min(cx, width - cx), Math.max(cx, width - cx) * 0.25, 1);
  const dy = Math.max(Math.min(cy, height - cy), Math.max(cy, height - cy) * 0.25, 1);
  if (shape === 'circle') {
    const r = Math.max(Math.min(dx, dy) * scale, 1);
    return { cx, cy, rx: r, ry: r };
  }
  const rx = Math.max(dx * scale, 1);
  const ry = Math.max(dy * scale, 1);
  return { cx, cy, rx, ry };
}

export function describeColor(hexInput: unknown): { family: string; hueLabel: string; brightness: string; saturationLabel: string; temperature: string; summary: string; applications: string[] } {
  const hex = normalizeHex(hexInput) || '#8B75C9';
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb);

  let family = 'Neutral';
  if (hsl.s >= 10) {
    const h = hsl.h;
    if (h < 15 || h >= 345) family = 'Red';
    else if (h < 45) family = 'Orange';
    else if (h < 70) family = 'Yellow';
    else if (h < 165) family = 'Green';
    else if (h < 205) family = 'Cyan';
    else if (h < 252) family = 'Blue';
    else if (h < 298) family = 'Purple';
    else family = 'Pink';
  }

  let brightness = 'Balanced';
  if (hsl.l < 22) brightness = 'Deep';
  else if (hsl.l < 40) brightness = 'Dark';
  else if (hsl.l > 80) brightness = 'Pale';
  else if (hsl.l > 64) brightness = 'Bright';

  let saturationLabel = 'Moderate';
  if (hsl.s < 12) saturationLabel = 'Achromatic';
  else if (hsl.s < 32) saturationLabel = 'Muted';
  else if (hsl.s > 74) saturationLabel = 'Vibrant';

  const temperature =
    hsl.s < 10
      ? 'Neutral'
      : hsl.h < 90 || hsl.h >= 295
        ? 'Warm'
        : 'Cool';

  const summary =
    family === 'Neutral'
      ? `${brightness} neutral tone (${hsl.l}% lightness).`
      : `${brightness}, ${saturationLabel.toLowerCase()} ${family.toLowerCase()} (${temperature.toLowerCase()} spectrum around ${hsl.h}°).`;

  const applications =
    temperature === 'Warm'
      ? ['Accent calls-to-action', 'Editorial highlights', 'Brand energy & warmth']
      : temperature === 'Cool'
        ? ['Technical interfaces', 'Calm trust anchors', 'Data visualization & charts']
        : ['Layout surfaces & cards', 'Readable body typography', 'Structural dividers'];

  return {
    family,
    hueLabel: `${hsl.h}° (${family})`,
    brightness,
    saturationLabel,
    temperature,
    summary,
    applications,
  };
}

export interface PaletteRoles {
  background: string;
  surface: string;
  primary: string;
  secondary: string;
  accent: string;
  text: string;
}

export function assignPaletteRoles(paletteHexes: unknown): PaletteRoles {
  const clean = (Array.isArray(paletteHexes) ? paletteHexes : [])
    .map((c) => normalizeHex(c))
    .filter(Boolean) as string[];
  const colors = clean.length >= 2 ? clean : ['#43D6C5', '#2FAFA3', '#0D3B3D', '#071F22', '#E8FFFB'];

  const byLum = [...colors].sort((a, b) => relativeLuminance(a) - relativeLuminance(b));
  const darkest = byLum[0];
  const lightest = byLum[byLum.length - 1];

  // Pick a background (prefer darkest if overall palette leans dark or has deep swatch)
  const background = darkest;
  // Derive subtle elevated surface near background if palette has <= 2 swatches
  const surface = colors.length >= 3
    ? byLum[1]
    : rgbToHex(
        hslToRgb({
          ...rgbToHsl(hexToRgb(background)),
          l: clamp(rgbToHsl(hexToRgb(background)).l + (relativeLuminance(background) < 0.5 ? 7 : -6), 4, 96),
        })
      );

  // Pick readable text with >= 4.5 contrast on background, falling back to neutral light/dark
  const bestInPalette = colors.reduce(
    (best, c) => (contrastRatio(c, background) > contrastRatio(best, background) ? c : best),
    lightest
  );
  const text = contrastRatio(bestInPalette, background) >= 4.5
    ? bestInPalette
    : recommendedTextColor(background);

  const chromatic = [...colors]
    .filter((c) => c !== background && c !== surface)
    .sort((a, b) => rgbToHsl(hexToRgb(b)).s - rgbToHsl(hexToRgb(a)).s);

  const primary = chromatic[0] || colors[colors.length - 1];
  const accent = chromatic[1] || rgbToHex(hslToRgb({ ...rgbToHsl(hexToRgb(primary)), h: mod360(rgbToHsl(hexToRgb(primary)).h + 150) }));
  const secondary = chromatic[2] || surface;

  return { background, surface, primary, secondary, accent, text };
}

export interface PaletteGrade {
  score: number;
  grade: string;
  bestContrast: number;
  aaCount: number;
  aaaCount: number;
  totalPairs: number;
  /** Colors that have at least one partner they can be read on at 4.5:1 (AA text). */
  readableCount: number;
  colorCount: number;
  /** 100 = no pair collapses under any simulated color vision deficiency. */
  cvdDistinctScore: number;
  summary: string;
  advice: string[];
}

const GRADE_CVD_MODES: { mode: string; label: string }[] = [
  { mode: 'deuteranopia', label: 'deuteranopia (red-green)' },
  { mode: 'protanopia', label: 'protanopia (red-green)' },
  { mode: 'tritanopia', label: 'tritanopia (blue-yellow)' },
];

/**
 * Accessibility grade for a palette (0–100, A–F). It judges whether the palette can be used
 * accessibly, not whether the colors look good together:
 *
 *  - Readability (40): the strongest pair. Full marks at 7:1 (WCAG AAA); 4.5:1 (AA) is solid;
 *    below 3:1 scores very low.
 *  - Coverage (30): how many colors have *some* partner they're readable on (4.5:1 counts fully,
 *    3:1 — large text / UI — counts half). Accents don't need to contrast with each other.
 *  - Separation (15): no two colors nearly identical (OKLab distance; ~0.02 is a just-noticeable
 *    difference, so a deliberate background/surface pair is fine).
 *  - Colorblind safety (15): pairs that look clearly different with normal vision but collapse
 *    under deuteranopia, protanopia or tritanopia.
 *
 * Hard limits keep it strict: near-duplicate colors cap the grade at D, and a pair that
 * collapses for colorblind users caps it at C.
 */
export function gradePalette(paletteHexes: unknown): PaletteGrade {
  const clean = (Array.isArray(paletteHexes) ? paletteHexes : [])
    .map((c) => normalizeHex(c))
    .filter(Boolean) as string[];
  if (clean.length < 2) {
    return {
      score: 0,
      grade: 'F',
      bestContrast: 1,
      aaCount: 0,
      aaaCount: 0,
      totalPairs: 0,
      readableCount: 0,
      colorCount: clean.length,
      cvdDistinctScore: 0,
      summary: 'Add at least 2 colors to grade contrast and accessibility.',
      advice: [`Select ${PALETTE_MIN_COLORS}–${PALETTE_MAX_COLORS} colors to evaluate WCAG pairs and CVD separation.`],
    };
  }

  const n = clean.length;
  let bestContrast = 1;
  let aaCount = 0;
  let aaaCount = 0;
  let totalPairs = 0;
  /** Per color: 1 = has an AA (4.5:1) partner, 0.5 = only a 3:1 partner, 0 = none. */
  const partner = new Array<number>(n).fill(0);
  let closest = { d: Infinity, a: '', b: '' };
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const ratio = contrastRatio(clean[i], clean[j]);
      totalPairs += 1;
      if (ratio > bestContrast) bestContrast = ratio;
      if (ratio >= 4.5) aaCount += 1;
      if (ratio >= 7) aaaCount += 1;
      const usable = ratio >= 4.5 ? 1 : ratio >= 3 ? 0.5 : 0;
      partner[i] = Math.max(partner[i], usable);
      partner[j] = Math.max(partner[j], usable);
      const d = oklabDistance(clean[i], clean[j]);
      if (d < closest.d) closest = { d, a: clean[i], b: clean[j] };
    }
  }

  // Colorblind safety: the worst "collapse" — a pair clearly distinct normally (≥ 0.06) whose
  // simulated distance drops below half of that (or below 0.06) — across three CVD types.
  let worstLoss = 0;
  let cvdIssue: { a: string; b: string; label: string } | null = null;
  for (const { mode, label } of GRADE_CVD_MODES) {
    const sim = clean.map((c) => simulateColorblindness(c, mode));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const normal = oklabDistance(clean[i], clean[j]);
        if (normal < 0.06) continue;
        const simulated = oklabDistance(sim[i], sim[j]);
        const loss = 1 - Math.min(1, simulated / Math.max(0.06, normal * 0.5));
        if (loss > worstLoss) {
          worstLoss = loss;
          cvdIssue = { a: clean[i], b: clean[j], label };
        }
      }
    }
  }

  const readability =
    bestContrast < 3
      ? (15 * (bestContrast - 1)) / 2
      : bestContrast < 4.5
        ? 15 + (10 * (bestContrast - 3)) / 1.5
        : bestContrast < 7
          ? 25 + (15 * (bestContrast - 4.5)) / 2.5
          : 40;
  const coverage = (30 * partner.reduce((sum, v) => sum + v, 0)) / n;
  const separation = 15 * clamp((closest.d - 0.012) / 0.04, 0, 1);
  const cvdSafety = 15 * (1 - worstLoss);

  let score = readability + coverage + separation + cvdSafety;
  const nearDuplicate = closest.d < 0.012;
  const cvdCollapse = worstLoss >= 0.6;
  if (nearDuplicate) score = Math.min(score, 57);
  if (cvdCollapse) score = Math.min(score, 73);
  score = Math.round(clamp(score, 0, 100));

  const grade = score >= 88 ? 'A' : score >= 74 ? 'B' : score >= 58 ? 'C' : score >= 42 ? 'D' : 'F';

  const advice: string[] = [];
  const ratioText = `${bestContrast.toFixed(2)}:1`;
  if (bestContrast < 3) {
    advice.push(
      `No pair is readable (best is ${ratioText}). Add a deep dark or a crisp light color so text can reach 4.5:1 (WCAG AA).`
    );
  } else if (bestContrast < 4.5) {
    advice.push(
      `Your strongest pair is ${ratioText}: fine for large text and icons (3:1), but body text needs 4.5:1. Darken or lighten one of them.`
    );
  } else {
    advice.push(`Strongest pair reaches ${ratioText} (${wcagLevel(bestContrast)}).`);
  }
  const stranded = clean.filter((_, i) => partner[i] === 0);
  if (stranded.length > 0 && bestContrast >= 3) {
    advice.push(
      `${stranded.slice(0, 3).join(', ')}${stranded.length > 3 ? '…' : ''} ${
        stranded.length === 1 ? "doesn't" : "don't"
      } have a partner ${stranded.length === 1 ? 'it' : 'they'} can be read on (3:1). Use ${
        stranded.length === 1 ? 'it' : 'them'
      } for decoration, or adjust lightness.`
    );
  }
  if (nearDuplicate) {
    advice.push(`${closest.a} and ${closest.b} look almost identical. Remove one or shift its lightness.`);
  } else if (closest.d < 0.035) {
    advice.push(
      `${closest.a} and ${closest.b} are very close: fine as a background and surface, but don't use them for different meanings.`
    );
  }
  if (cvdIssue && worstLoss >= 0.3) {
    advice.push(
      `${cvdIssue.a} and ${cvdIssue.b} look ${cvdCollapse ? 'the same' : 'very similar'} to people with ${
        cvdIssue.label
      }. Don't rely on them alone to mean different things (like error vs. success); vary lightness or add icons.`
    );
  } else {
    advice.push('No pairs blur together under red-green or blue-yellow color blindness.');
  }

  const summary =
    grade === 'A'
      ? 'Accessible palette: strong text contrast, every color has a readable partner, and colors stay distinct for colorblind users.'
      : grade === 'B'
        ? 'Solid, usable palette with a few accessibility gaps to tidy up.'
        : grade === 'C'
          ? 'Usable with care: check the notes below before using it for text and status colors.'
          : grade === 'D'
            ? 'Hard to use accessibly as-is: text contrast or color separation needs work.'
            : 'Not readable as a UI palette: no color pair is strong enough for text. Great for decoration; add a dark or light anchor for text.';

  return {
    score,
    grade,
    bestContrast: Number(bestContrast.toFixed(2)),
    aaCount,
    aaaCount,
    totalPairs,
    readableCount: partner.filter((v) => v === 1).length,
    colorCount: n,
    cvdDistinctScore: Math.round((1 - worstLoss) * 100),
    summary,
    advice,
  };
}
