/**
 * Prizm Exact Color Mathematics Engine
 * Pure algorithmic color conversions, WCAG 2.1 contrast,
 * Machado-Oliveira-Fernandes CVD simulation matrices, OKLab/OKLCH math,
 * harmony geometry, gradient math, and semantic palette analysis.
 */

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
const mod360 = (deg) => ((deg % 360) + 360) % 360;

export function normalizeHex(input) {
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

export function isValidHex(input) {
  return normalizeHex(input) !== null;
}

export function parseRgbInput(input) {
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

export function parseHslInput(input) {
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

export function hexToRgb(hex) {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }) {
  const toByte = (n) => clamp(Math.round(Number.isFinite(n) ? n : 0), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

export function rgbToHsl({ r, g, b }) {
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

export function hslToRgb({ h, s, l }) {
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

export function rgbToHsv({ r, g, b }) {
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

export function hsvToRgb({ h, s, v }) {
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

export function rgbToHwb({ r, g, b }) {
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

export function hwbToRgb({ h, w, b }) {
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

export function rgbToCmyk({ r, g, b }) {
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

const srgbChannelToLinear = (c8) => {
  const v = clamp(c8, 0, 255) / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

const linearToSrgbChannel = (lin) => {
  const v = clamp(lin, 0, 1);
  const enc = v <= 0.0031308 ? 12.92 * v : 1.055 * (v ** (1 / 2.4)) - 0.055;
  return clamp(Math.round(enc * 255), 0, 255);
};

export function rgbToOklab({ r, g, b }) {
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

export function rgbToOklch(rgb) {
  const lab = rgbToOklab(rgb);
  const c = Math.hypot(lab.a, lab.b);
  const h = c < 1e-6 ? 0 : mod360((Math.atan2(lab.b, lab.a) * 180) / Math.PI);
  return {
    l: Number((lab.L * 100).toFixed(1)),
    c: Number(c.toFixed(3)),
    h: Math.round(h),
  };
}

export function oklchToRgb({ l, c, h }) {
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

export function oklabDistance(hexA, hexB) {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return 999;
  const a = rgbToOklab(rgbA);
  const b = rgbToOklab(rgbB);
  return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
}

export function formatRgb(rgb) {
  if (!rgb) return '';
  return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
}

export function formatHsl(hsl) {
  if (!hsl) return '';
  return `hsl(${hsl.h}deg, ${hsl.s}%, ${hsl.l}%)`;
}

export function formatHsv(hsv) {
  if (!hsv) return '';
  return `hsv(${hsv.h}deg, ${hsv.s}%, ${hsv.v}%)`;
}

export function formatHwb(hwb) {
  if (!hwb) return '';
  return `hwb(${hwb.h}deg ${hwb.w}% ${hwb.b}%)`;
}

export function formatCmyk(cmyk) {
  if (!cmyk) return '';
  return `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;
}

export function formatOklch(oklch) {
  if (!oklch) return '';
  return `oklch(${oklch.l}% ${oklch.c} ${oklch.h})`;
}

export function getAllColorFormats(hexInput) {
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

export function relativeLuminance(colorInput) {
  const rgb = typeof colorInput === 'string' ? hexToRgb(colorInput) : colorInput;
  if (!rgb) return 0;
  const toLin = (c) => {
    const v = clamp(c, 0, 255) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(rgb.r) + 0.7152 * toLin(rgb.g) + 0.0722 * toLin(rgb.b);
}

export function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function wcagLevel(ratio) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA Large';
  return 'Fail';
}

export function recommendedTextColor(bgHex) {
  const darkCandidate = '#0B0F19';
  const lightCandidate = '#FFFFFF';
  return contrastRatio(bgHex, darkCandidate) >= contrastRatio(bgHex, lightCandidate)
    ? darkCandidate
    : lightCandidate;
}

export function adjustContrastColor(fgHex, bgHex, targetRatio = 4.5) {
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

// Machado, Oliveira, Fernandes (2009) physiologically-based 100% CVD linear-RGB matrices
const CVD_MATRICES = {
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
};

export function simulateColorblindness(hexInput, mode = 'normal') {
  const hex = normalizeHex(hexInput);
  if (!hex) return '#000000';
  if (!mode || mode === 'normal') return hex;
  const rgb = hexToRgb(hex);
  const lr = srgbChannelToLinear(rgb.r);
  const lg = srgbChannelToLinear(rgb.g);
  const lb = srgbChannelToLinear(rgb.b);

  if (mode === 'achromatopsia') {
    const lum = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    const g8 = linearToSrgbChannel(lum);
    return rgbToHex({ r: g8, g: g8, b: g8 });
  }

  const m = CVD_MATRICES[mode];
  if (!m) return hex;
  const nr = m[0][0] * lr + m[0][1] * lg + m[0][2] * lb;
  const ng = m[1][0] * lr + m[1][1] * lg + m[1][2] * lb;
  const nb = m[2][0] * lr + m[2][1] * lg + m[2][2] * lb;
  return rgbToHex({
    r: linearToSrgbChannel(nr),
    g: linearToSrgbChannel(ng),
    b: linearToSrgbChannel(nb),
  });
}

export function generateHarmony(baseHex, mode = 'complementary') {
  const hex = normalizeHex(baseHex) || '#8B75C9';
  const hsl = rgbToHsl(hexToRgb(hex));
  const atHue = (offset, lOffset = 0, sOffset = 0) =>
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

export function generateQuickCreatePalette(baseHex, mode = 'analogous') {
  const hex = normalizeHex(baseHex) || '#8B75C9';
  const hsl = rgbToHsl(hexToRgb(hex));
  const make = (hOff, sVal, lVal) =>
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

export function generateTintsAndShades(baseHex) {
  const hex = normalizeHex(baseHex) || '#8B75C9';
  const baseRgb = hexToRgb(hex);
  const mix = (target, t) =>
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

export function mixColorsWeighted(items) {
  if (!Array.isArray(items) || items.length === 0) return '#000000';
  const valid = items
    .map((item) => {
      const rgb = hexToRgb(item.hex);
      const w = Number.isFinite(Number(item.weight)) ? Math.max(0, Number(item.weight)) : 0;
      return rgb ? { rgb, weight: w } : null;
    })
    .filter(Boolean);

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

export function buildGradientCss(config) {
  const type = config?.type === 'radial' ? 'radial' : 'linear';
  const angle = Number.isFinite(Number(config?.angle)) ? mod360(Number(config.angle)) : 135;
  const radialShape = config?.radialShape === 'circle' ? 'circle' : 'ellipse';
  const cx = clamp(Number.isFinite(Number(config?.centerX)) ? Number(config.centerX) : 50, 0, 100);
  const cy = clamp(Number.isFinite(Number(config?.centerY)) ? Number(config.centerY) : 50, 0, 100);
  const rawStops = Array.isArray(config?.stops) && config.stops.length >= 2
    ? config.stops
    : [
        { id: '1', color: '#8B75C9', position: 0 },
        { id: '2', color: '#65BFA5', position: 100 },
      ];
  const sorted = [...rawStops].sort((a, b) => Number(a.position) - Number(b.position));
  const stopStr = sorted
    .map((s) => `${normalizeHex(s.color) || '#8B75C9'} ${clamp(Math.round(Number(s.position)), 0, 100)}%`)
    .join(', ');

  if (type === 'radial') {
    return `radial-gradient(${radialShape} at ${cx}% ${cy}%, ${stopStr})`;
  }
  return `linear-gradient(${angle}deg, ${stopStr})`;
}

export function computeLinearGradientCoords(angleDeg, width, height) {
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

export function computeRadialGradientParams(shape, centerXPercent, centerYPercent, width, height) {
  const cx = (clamp(centerXPercent, 0, 100) / 100) * width;
  const cy = (clamp(centerYPercent, 0, 100) / 100) * height;
  const dx = Math.max(cx, width - cx);
  const dy = Math.max(cy, height - cy);
  if (shape === 'circle') {
    const r = Math.hypot(dx, dy);
    return { cx, cy, rx: r, ry: r };
  }
  const rx = Math.max(dx * 1.15, 1);
  const ry = Math.max(dy * 1.15, 1);
  return { cx, cy, rx, ry };
}

export function describeColor(hexInput) {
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

export function assignPaletteRoles(paletteHexes) {
  const clean = (Array.isArray(paletteHexes) ? paletteHexes : [])
    .map((c) => normalizeHex(c))
    .filter(Boolean);
  const colors = clean.length >= 2 ? clean : ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'];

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

export function gradePalette(paletteHexes) {
  const clean = (Array.isArray(paletteHexes) ? paletteHexes : [])
    .map((c) => normalizeHex(c))
    .filter(Boolean);
  if (clean.length < 2) {
    return {
      score: 0,
      grade: 'F',
      bestContrast: 1,
      aaCount: 0,
      aaaCount: 0,
      totalPairs: 0,
      cvdDistinctScore: 0,
      summary: 'Add at least 2 colors to grade contrast and accessibility.',
      advice: ['Select 2–5 colors to evaluate WCAG pairs and CVD separation.'],
    };
  }

  let bestContrast = 1;
  let aaCount = 0;
  let aaaCount = 0;
  let totalPairs = 0;
  for (let i = 0; i < clean.length; i++) {
    for (let j = i + 1; j < clean.length; j++) {
      const ratio = contrastRatio(clean[i], clean[j]);
      totalPairs += 1;
      if (ratio > bestContrast) bestContrast = ratio;
      if (ratio >= 4.5) aaCount += 1;
      if (ratio >= 7) aaaCount += 1;
    }
  }

  // Evaluate minimum OKLab separation under deuteranopia & protanopia
  let minDeutanDist = 999;
  const deutanSim = clean.map((c) => simulateColorblindness(c, 'deuteranopia'));
  for (let i = 0; i < deutanSim.length; i++) {
    for (let j = i + 1; j < deutanSim.length; j++) {
      const d = oklabDistance(deutanSim[i], deutanSim[j]);
      if (d < minDeutanDist) minDeutanDist = d;
    }
  }

  const contrastComponent = Math.min(45, (bestContrast / 12) * 45);
  const pairRatioComponent = totalPairs > 0 ? Math.min(30, (aaCount / totalPairs) * 45) : 0;
  const cvdComponent = Math.min(25, (minDeutanDist / 0.12) * 25);
  const score = Math.round(clamp(contrastComponent + pairRatioComponent + cvdComponent, 0, 100));

  const grade = score >= 88 ? 'A' : score >= 74 ? 'B' : score >= 58 ? 'C' : score >= 42 ? 'D' : 'F';
  const advice = [];
  if (bestContrast < 4.5) {
    advice.push('Add one deep background dark or crisp light swatch so text meets WCAG AA (4.5:1).');
  } else {
    advice.push(`Strongest pair reaches ${bestContrast.toFixed(2)}:1 (${wcagLevel(bestContrast)}).`);
  }
  if (minDeutanDist < 0.04) {
    advice.push('Two swatches converge closely under deuteranopia — adjust lightness between them.');
  } else {
    advice.push('Swatches stay well separated under red-green color vision deficiency simulation.');
  }

  return {
    score,
    grade,
    bestContrast: Number(bestContrast.toFixed(2)),
    aaCount,
    aaaCount,
    totalPairs,
    cvdDistinctScore: Math.round((cvdComponent / 25) * 100),
    summary:
      score >= 75
        ? 'Well-balanced contrast range with reliable accessibility pairs.'
        : 'Usable palette core — consider widening light/dark separation for clearer UI hierarchy.',
    advice,
  };
}
