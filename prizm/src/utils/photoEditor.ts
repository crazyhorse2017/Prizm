/**
 * Photo Editor engine: pure pixel processing (no DOM), so it runs the same on the live preview,
 * the filter/effect thumbnails, the full-resolution export, and in tests.
 *
 * Pipeline (in order):
 *   1. Adjustments + Filter color grade, folded into ONE 3x4 color matrix (one pass per pixel)
 *   2. Filter extras (solarize, vignette, film grain) — per pixel, position based
 *   3. Sharpen / Blur from the Adjust tab (unsharp mask or box blur)
 *   4. Effect (pixelate, blur, posterize, water, halftone, VHS, painting) — spatial
 * Every size-dependent parameter scales with the image, so the export matches the preview.
 */

export interface PixelBuffer {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface PhotoAdjustments {
  exposure: number; // -100..100
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  hue: number; // -180..180 degrees
  temperature: number; // -100 (cool) .. 100 (warm)
  tint: number; // -100 (magenta) .. 100 (green)
  sepia: number; // 0..100
  sharpen: number; // -100 (blur) .. 100 (sharpen)
}

export const DEFAULT_ADJUSTMENTS: Readonly<PhotoAdjustments> = Object.freeze({
  exposure: 0,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  temperature: 0,
  tint: 0,
  sepia: 0,
  sharpen: 0,
});

export interface AdjustmentControl {
  key: keyof PhotoAdjustments;
  label: string;
  min: number;
  max: number;
  /** CSS background for a colored track (hue, temperature, tint, sepia). */
  track?: string;
}

export const ADJUSTMENT_CONTROLS: readonly AdjustmentControl[] = [
  { key: 'exposure', label: 'Exposure', min: -100, max: 100 },
  { key: 'brightness', label: 'Brightness', min: -100, max: 100 },
  { key: 'contrast', label: 'Contrast', min: -100, max: 100 },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
  {
    key: 'hue',
    label: 'Hue',
    min: -180,
    max: 180,
    track: 'linear-gradient(90deg,#ff2e2e,#ffd02e,#3dd65a,#2ed3ff,#3b4dff,#c02eff,#ff2e8c)',
  },
  { key: 'temperature', label: 'Temperature', min: -100, max: 100, track: 'linear-gradient(90deg,#3f74e8,#c9d6f2,#f2dcc0,#f0a03c)' },
  { key: 'tint', label: 'Tint', min: -100, max: 100, track: 'linear-gradient(90deg,#c77fe0,#e7d8ee,#dcebd3,#7fcf6a)' },
  { key: 'sepia', label: 'Sepia', min: 0, max: 100, track: 'linear-gradient(90deg,rgba(150,150,150,0.25),#d8b67a)' },
  { key: 'sharpen', label: 'Sharpen / Blur', min: -100, max: 100 },
];

export function isDefaultAdjustments(adj: PhotoAdjustments): boolean {
  return (Object.keys(DEFAULT_ADJUSTMENTS) as (keyof PhotoAdjustments)[]).every(
    (k) => Number(adj[k]) === DEFAULT_ADJUSTMENTS[k]
  );
}

// ---------------------------------------------------------------------------------------------
// Color matrices: 3 rows x 4 columns [r g b offset], acting on 0..255 channel values.

type Matrix = number[]; // length 12

const IDENTITY: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const LUMA = [0.2126, 0.7152, 0.0722];

/** compose(a, b): apply b first, then a. */
function compose(a: Matrix, b: Matrix): Matrix {
  const out: Matrix = new Array(12).fill(0);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      let v = c === 3 ? a[r * 4 + 3] : 0;
      for (let k = 0; k < 3; k++) v += a[r * 4 + k] * b[k * 4 + c];
      out[r * 4 + c] = v;
    }
  }
  return out;
}

function chain(...steps: Matrix[]): Matrix {
  // steps apply left to right
  return steps.reduce((acc, m) => compose(m, acc), IDENTITY);
}

function scaleMatrix(s: number): Matrix {
  return [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0];
}

function offsetMatrix(r: number, g: number, b: number): Matrix {
  return [1, 0, 0, r, 0, 1, 0, g, 0, 0, 1, b];
}

function contrastMatrix(amount: number): Matrix {
  // amount -100..100 -> classic contrast factor around mid-grey
  const c = Math.max(-254, Math.min(254, amount * 2.55));
  const f = (259 * (c + 255)) / (255 * (259 - c));
  const o = 128 * (1 - f);
  return [f, 0, 0, o, 0, f, 0, o, 0, 0, f, o];
}

function saturationMatrix(amount: number): Matrix {
  const s = 1 + amount / 100; // -100 -> 0 (grey), +100 -> 2x
  const [lr, lg, lb] = LUMA;
  return [
    lr * (1 - s) + s, lg * (1 - s), lb * (1 - s), 0,
    lr * (1 - s), lg * (1 - s) + s, lb * (1 - s), 0,
    lr * (1 - s), lg * (1 - s), lb * (1 - s) + s, 0,
  ];
}

/** Standard hue rotation (same matrix as CSS/SVG feColorMatrix hueRotate). */
function hueMatrix(degrees: number): Matrix {
  const a = (degrees * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0,
  ];
}

function temperatureMatrix(amount: number): Matrix {
  const t = amount * 0.35;
  return offsetMatrix(t, t * 0.1, -t);
}

function tintMatrix(amount: number): Matrix {
  const t = amount * 0.3;
  return offsetMatrix(-t * 0.5, t, -t * 0.5);
}

const SEPIA_FULL: Matrix = [0.393, 0.769, 0.189, 0, 0.349, 0.686, 0.168, 0, 0.272, 0.534, 0.131, 0];

function mixMatrix(a: Matrix, b: Matrix, t: number): Matrix {
  return a.map((v, i) => v * (1 - t) + b[i] * t);
}

function sepiaMatrix(amount: number): Matrix {
  return mixMatrix(IDENTITY, SEPIA_FULL, Math.max(0, Math.min(1, amount / 100)));
}

const GRAYSCALE: Matrix = saturationMatrix(-100);
const INVERT: Matrix = [-1, 0, 0, 255, 0, -1, 0, 255, 0, 0, -1, 255];

/** Raise blacks / lower whites (a faded, matte look). amount 0..100 */
function fadeMatrix(amount: number): Matrix {
  const lift = amount * 0.6;
  const s = 1 - amount / 260;
  return [s, 0, 0, lift, 0, s, 0, lift, 0, 0, s, lift];
}

function exposureMatrix(amount: number): Matrix {
  return scaleMatrix(Math.pow(2, (amount / 100) * 1.5));
}

function brightnessMatrix(amount: number): Matrix {
  const b = amount * 1.28;
  return offsetMatrix(b, b, b);
}

/** Matrix for the Adjust tab (exposure → brightness → contrast → saturation → hue → temperature → tint → sepia). */
export function adjustmentMatrix(adj: PhotoAdjustments): Matrix {
  return chain(
    exposureMatrix(adj.exposure),
    brightnessMatrix(adj.brightness),
    contrastMatrix(adj.contrast),
    saturationMatrix(adj.saturation),
    hueMatrix(adj.hue),
    temperatureMatrix(adj.temperature),
    tintMatrix(adj.tint),
    sepiaMatrix(adj.sepia)
  );
}

// ---------------------------------------------------------------------------------------------
// Filters

export interface PhotoFilterDef {
  id: string;
  label: string;
  matrix: Matrix;
  /** Fold bright tones back down (Radioactive look). */
  solarize?: boolean;
  /** 0..1 darkened corners. */
  vignette?: number;
  /** 0..1 film grain (deterministic, so it doesn't shimmer while dragging sliders). */
  grain?: number;
}

export const PHOTO_FILTERS: readonly PhotoFilterDef[] = [
  { id: 'none', label: 'None', matrix: IDENTITY },
  { id: 'vivid', label: 'Vivid', matrix: chain(saturationMatrix(45), contrastMatrix(15)) },
  { id: 'polar', label: 'Polar', matrix: chain(temperatureMatrix(-40), saturationMatrix(-12), brightnessMatrix(8)) },
  { id: 'lagoon', label: 'Lagoon', matrix: chain(hueMatrix(-14), temperatureMatrix(-25), tintMatrix(-10), saturationMatrix(18)) },
  { id: 'forest', label: 'Forest', matrix: chain(tintMatrix(30), contrastMatrix(10), saturationMatrix(-8), temperatureMatrix(-6)) },
  { id: 'fade', label: 'Fade', matrix: chain(contrastMatrix(-28), saturationMatrix(-28), fadeMatrix(28)) },
  { id: 'rose', label: 'Rose', matrix: chain(tintMatrix(-30), temperatureMatrix(18), brightnessMatrix(5)) },
  { id: 'bright', label: 'Bright', matrix: chain(exposureMatrix(28), brightnessMatrix(10), saturationMatrix(10)) },
  { id: 'beach', label: 'Beach', matrix: chain(temperatureMatrix(32), saturationMatrix(22), brightnessMatrix(6)) },
  { id: 'moon', label: 'Moon', matrix: chain(GRAYSCALE, contrastMatrix(22), brightnessMatrix(10)) },
  { id: 'film', label: 'Film', matrix: chain(GRAYSCALE, contrastMatrix(-8), fadeMatrix(16)), grain: 0.35 },
  { id: 'newspaper', label: 'Newspaper', matrix: chain(GRAYSCALE, contrastMatrix(48)), grain: 0.25 },
  { id: 'noir', label: 'Noir', matrix: chain(GRAYSCALE, exposureMatrix(6), contrastMatrix(36)), vignette: 0.35 },
  { id: 'midnight', label: 'Midnight', matrix: chain(exposureMatrix(-55), saturationMatrix(-55), temperatureMatrix(-25)) },
  { id: 'antique', label: 'Antique', matrix: chain(sepiaMatrix(55), contrastMatrix(-10), fadeMatrix(10)) },
  { id: 'old-photo', label: 'Old Photo', matrix: chain(sepiaMatrix(90), temperatureMatrix(12), contrastMatrix(-6), fadeMatrix(10), exposureMatrix(-4)), vignette: 0.5, grain: 0.2 },
  { id: 'retro', label: 'Retro', matrix: chain(hueMatrix(8), temperatureMatrix(22), saturationMatrix(-10), fadeMatrix(12), contrastMatrix(10)) },
  { id: 'negative', label: 'Negative', matrix: INVERT },
  { id: 'radioactive', label: 'Radioactive', matrix: chain(hueMatrix(120), saturationMatrix(55)), solarize: true },
];

// ---------------------------------------------------------------------------------------------
// Effects

export interface PhotoEffectDef {
  id: string;
  label: string;
}

export const PHOTO_EFFECTS: readonly PhotoEffectDef[] = [
  { id: 'none', label: 'None' },
  { id: 'pixelate', label: 'Pixelate' },
  { id: 'blur', label: 'Blur' },
  { id: 'posterize', label: 'Posterize' },
  { id: 'water', label: 'Water' },
  { id: 'halftone', label: 'Halftone' },
  { id: 'vhs', label: 'VHS' },
  { id: 'painting', label: 'Painting' },
];

export interface PhotoEditState {
  adjustments: PhotoAdjustments;
  filter: string;
  effect: string;
  /** How noticeable the effect is, 0–100. 50 is each effect's standard look; missing means 50. */
  effectStrength?: number;
}

export const DEFAULT_EFFECT_STRENGTH = 50;

export const DEFAULT_EDIT_STATE: Readonly<PhotoEditState> = Object.freeze({
  adjustments: { ...DEFAULT_ADJUSTMENTS },
  filter: 'none',
  effect: 'none',
  effectStrength: DEFAULT_EFFECT_STRENGTH,
});

// ---------------------------------------------------------------------------------------------
// Helpers

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/** Deterministic pseudo-random 0..1 from a pixel index (stable grain). */
function hashNoise(i: number): number {
  let x = (i ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 4294967296;
}

export function clonePixels(src: PixelBuffer): PixelBuffer {
  return { data: new Uint8ClampedArray(src.data), width: src.width, height: src.height };
}

/** Separable box blur (radius in px), repeated `passes` times (3 ≈ gaussian). In place. */
export function boxBlur(px: PixelBuffer, radius: number, passes: number = 3): void {
  const r = Math.max(0, Math.round(radius));
  if (r < 1) return;
  const { width: w, height: h } = px;
  const tmp = new Float32Array(w * h * 4);
  for (let p = 0; p < passes; p++) {
    // horizontal: data -> tmp
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let c = 0; c < 3; c++) {
        let acc = 0;
        for (let x = -r; x <= r; x++) acc += px.data[(row + Math.min(w - 1, Math.max(0, x))) * 4 + c];
        for (let x = 0; x < w; x++) {
          tmp[(row + x) * 4 + c] = acc / (2 * r + 1);
          const add = Math.min(w - 1, x + r + 1);
          const sub = Math.max(0, x - r);
          acc += px.data[(row + add) * 4 + c] - px.data[(row + sub) * 4 + c];
        }
      }
    }
    // vertical: tmp -> data
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        let acc = 0;
        for (let y = -r; y <= r; y++) acc += tmp[(Math.min(h - 1, Math.max(0, y)) * w + x) * 4 + c];
        for (let y = 0; y < h; y++) {
          px.data[(y * w + x) * 4 + c] = acc / (2 * r + 1);
          const add = Math.min(h - 1, y + r + 1);
          const sub = Math.max(0, y - r);
          acc += tmp[(add * w + x) * 4 + c] - tmp[(sub * w + x) * 4 + c];
        }
      }
    }
  }
}

/** Short side of the image; spatial effect sizes scale from it. */
function unit(px: PixelBuffer): number {
  return Math.max(1, Math.min(px.width, px.height));
}

function applySharpenOrBlur(px: PixelBuffer, amount: number): void {
  if (!amount) return;
  if (amount < 0) {
    boxBlur(px, (unit(px) / 120) * (-amount / 100) + 0.5);
    return;
  }
  const blurred = clonePixels(px);
  boxBlur(blurred, Math.max(1, unit(px) / 500), 1);
  const k = (amount / 100) * 1.6;
  const d = px.data;
  const b = blurred.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = clamp255(d[i] + (d[i] - b[i]) * k);
    d[i + 1] = clamp255(d[i + 1] + (d[i + 1] - b[i + 1]) * k);
    d[i + 2] = clamp255(d[i + 2] + (d[i + 2] - b[i + 2]) * k);
  }
}

function effectPixelate(px: PixelBuffer, f: number): void {
  const size = Math.round(Math.max(3, unit(px) / 45) * f);
  if (size < 2) return;
  const { width: w, height: h, data: d } = px;
  for (let by = 0; by < h; by += size) {
    for (let bx = 0; bx < w; bx += size) {
      let r = 0, g = 0, b = 0, n = 0;
      const yEnd = Math.min(h, by + size);
      const xEnd = Math.min(w, bx + size);
      for (let y = by; y < yEnd; y++) {
        for (let x = bx; x < xEnd; x++) {
          const i = (y * w + x) * 4;
          r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
        }
      }
      r /= n; g /= n; b /= n;
      for (let y = by; y < yEnd; y++) {
        for (let x = bx; x < xEnd; x++) {
          const i = (y * w + x) * 4;
          d[i] = r; d[i + 1] = g; d[i + 2] = b;
        }
      }
    }
  }
}

/** Fewer colour levels as f grows: 4 at the standard look, 2 at most, about 22 near zero. */
function posterizeLevels(f: number): number {
  return Math.max(2, Math.min(32, Math.round(4 * Math.pow(2, (1 - f) * 2.5))));
}

function effectPosterize(px: PixelBuffer, levels: number): void {
  const step = 255 / (levels - 1);
  const d = px.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = Math.round(d[i] / step) * step;
    d[i + 1] = Math.round(d[i + 1] / step) * step;
    d[i + 2] = Math.round(d[i + 2] / step) * step;
  }
}

function sampleInto(src: Uint8ClampedArray, w: number, h: number, x: number, y: number, out: Uint8ClampedArray, o: number): void {
  const sx = Math.min(w - 1, Math.max(0, Math.round(x)));
  const sy = Math.min(h - 1, Math.max(0, Math.round(y)));
  const i = (sy * w + sx) * 4;
  out[o] = src[i]; out[o + 1] = src[i + 1]; out[o + 2] = src[i + 2]; out[o + 3] = src[i + 3];
}

function effectWater(px: PixelBuffer, f: number): void {
  const { width: w, height: h } = px;
  const src = new Uint8ClampedArray(px.data);
  const u = unit(px);
  const amp = (u / 55) * f;
  if (amp < 0.3) return;
  const period = u / 9;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = Math.sin((y / period) * Math.PI * 2 + (x / period) * 0.6) * amp;
      const dy = Math.cos((x / period) * Math.PI * 2 + (y / period) * 0.4) * amp * 0.6;
      sampleInto(src, w, h, x + dx, y + dy, px.data, (y * w + x) * 4);
    }
  }
}

function effectHalftone(px: PixelBuffer, f: number): void {
  const { width: w, height: h, data: d } = px;
  // Up to the standard look the dots fade in over the photo; past it they grow.
  const cell = Math.max(4, Math.round((unit(px) / 38) * Math.max(1, f)));
  const mixIn = Math.min(1, f);
  const paper = [246, 242, 233];
  const src = new Uint8ClampedArray(d);
  for (let by = 0; by < h; by += cell) {
    for (let bx = 0; bx < w; bx += cell) {
      let r = 0, g = 0, b = 0, n = 0;
      const yEnd = Math.min(h, by + cell);
      const xEnd = Math.min(w, bx + cell);
      for (let y = by; y < yEnd; y++) {
        for (let x = bx; x < xEnd; x++) {
          const i = (y * w + x) * 4;
          r += src[i]; g += src[i + 1]; b += src[i + 2]; n++;
        }
      }
      r /= n; g /= n; b /= n;
      const lum = (LUMA[0] * r + LUMA[1] * g + LUMA[2] * b) / 255;
      const radius = (cell / 2) * Math.sqrt(Math.max(0.04, 1 - lum)) * 1.15;
      const cx = bx + cell / 2;
      const cy = by + cell / 2;
      for (let y = by; y < yEnd; y++) {
        for (let x = bx; x < xEnd; x++) {
          const i = (y * w + x) * 4;
          const inside = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= radius * radius;
          const o0 = inside ? r : paper[0];
          const o1 = inside ? g : paper[1];
          const o2 = inside ? b : paper[2];
          d[i] = src[i] + (o0 - src[i]) * mixIn;
          d[i + 1] = src[i + 1] + (o1 - src[i + 1]) * mixIn;
          d[i + 2] = src[i + 2] + (o2 - src[i + 2]) * mixIn;
        }
      }
    }
  }
}

function effectVhs(px: PixelBuffer, f: number): void {
  const { width: w, height: h } = px;
  const src = new Uint8ClampedArray(px.data);
  const d = px.data;
  const shift = Math.round(Math.max(1, unit(px) / 140) * f);
  const lineGap = Math.max(2, Math.round(unit(px) / 260));
  for (let y = 0; y < h; y++) {
    // occasional horizontal tracking jitter
    const jitter = hashNoise(y * 7919) > 0.985 ? Math.round((hashNoise(y) - 0.5) * shift * 6) : 0;
    const scan = Math.floor(y / lineGap) % 2 === 0 ? 1 : Math.max(0.5, 1 - 0.18 * f);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const rx = Math.min(w - 1, Math.max(0, x + shift + jitter));
      const bx = Math.min(w - 1, Math.max(0, x - shift + jitter));
      const gx = Math.min(w - 1, Math.max(0, x + jitter));
      const noise = (hashNoise(i) - 0.5) * 22 * f;
      d[i] = clamp255(src[(y * w + rx) * 4] * scan + noise);
      d[i + 1] = clamp255(src[(y * w + gx) * 4 + 1] * scan + noise);
      d[i + 2] = clamp255(src[(y * w + bx) * 4 + 2] * scan + noise);
    }
  }
}

/** Kuwahara filter: an oil-painting look that keeps edges. */
function effectPainting(px: PixelBuffer, f: number): void {
  const { width: w, height: h } = px;
  const r = Math.min(12, Math.round(Math.max(2, Math.min(6, Math.round(unit(px) / 160))) * f));
  if (r < 1) return;
  const src = new Uint8ClampedArray(px.data);
  const d = px.data;
  // Summed-area tables (r, g, b, luminance, luminance²) make each region O(1).
  const W = w + 1;
  const sR = new Float64Array(W * (h + 1));
  const sG = new Float64Array(W * (h + 1));
  const sB = new Float64Array(W * (h + 1));
  const sL = new Float64Array(W * (h + 1));
  const sL2 = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let rr = 0, gg = 0, bb = 0, ll = 0, l2 = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const L = LUMA[0] * src[i] + LUMA[1] * src[i + 1] + LUMA[2] * src[i + 2];
      rr += src[i]; gg += src[i + 1]; bb += src[i + 2]; ll += L; l2 += L * L;
      const t = (y + 1) * W + (x + 1);
      const up = y * W + (x + 1);
      sR[t] = sR[up] + rr; sG[t] = sG[up] + gg; sB[t] = sB[up] + bb; sL[t] = sL[up] + ll; sL2[t] = sL2[up] + l2;
    }
  }
  const rect = (s: Float64Array, x0: number, y0: number, x1: number, y1: number) =>
    s[(y1 + 1) * W + (x1 + 1)] - s[y0 * W + (x1 + 1)] - s[(y1 + 1) * W + x0] + s[y0 * W + x0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let best = Infinity;
      let br = 0, bg = 0, bb = 0;
      for (let q = 0; q < 4; q++) {
        const x0 = Math.max(0, q % 2 === 0 ? x - r : x);
        const x1 = Math.min(w - 1, q % 2 === 0 ? x : x + r);
        const y0 = Math.max(0, q < 2 ? y - r : y);
        const y1 = Math.min(h - 1, q < 2 ? y : y + r);
        const n = (x1 - x0 + 1) * (y1 - y0 + 1);
        const mean = rect(sL, x0, y0, x1, y1) / n;
        const variance = rect(sL2, x0, y0, x1, y1) / n - mean * mean;
        if (variance < best) {
          best = variance;
          br = rect(sR, x0, y0, x1, y1) / n;
          bg = rect(sG, x0, y0, x1, y1) / n;
          bb = rect(sB, x0, y0, x1, y1) / n;
        }
      }
      const i = (y * w + x) * 4;
      d[i] = br; d[i + 1] = bg; d[i + 2] = bb;
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Main entry

export function getFilterDef(id: string): PhotoFilterDef {
  return PHOTO_FILTERS.find((f) => f.id === id) || PHOTO_FILTERS[0];
}

/** Render `src` with the given edits into a NEW buffer (src is never modified). */
export function renderPhoto(src: PixelBuffer, state: PhotoEditState): PixelBuffer {
  const out = clonePixels(src);
  const { width: w, height: h, data: d } = out;
  const filter = getFilterDef(state.filter);
  const m = compose(filter.matrix, adjustmentMatrix(state.adjustments));
  const isIdentity = m.every((v, i) => Math.abs(v - IDENTITY[i]) < 1e-9);
  const vignette = filter.vignette || 0;
  const grain = filter.grain || 0;
  const cx = w / 2;
  const cy = h / 2;
  const maxDist2 = cx * cx + cy * cy;

  if (!isIdentity || filter.solarize || vignette || grain) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const r0 = d[i], g0 = d[i + 1], b0 = d[i + 2];
        let r = m[0] * r0 + m[1] * g0 + m[2] * b0 + m[3];
        let g = m[4] * r0 + m[5] * g0 + m[6] * b0 + m[7];
        let b = m[8] * r0 + m[9] * g0 + m[10] * b0 + m[11];
        if (filter.solarize) {
          r = clamp255(r); g = clamp255(g); b = clamp255(b);
          if (r > 128) r = 255 - r; if (g > 128) g = 255 - g; if (b > 128) b = 255 - b;
          r *= 1.9; g *= 1.9; b *= 1.9;
        }
        if (vignette) {
          const dist2 = ((x - cx) ** 2 + (y - cy) ** 2) / maxDist2;
          const v = 1 - vignette * Math.pow(dist2, 1.4);
          r *= v; g *= v; b *= v;
        }
        if (grain) {
          const n = (hashNoise(i) - 0.5) * 70 * grain;
          r += n; g += n; b += n;
        }
        d[i] = clamp255(r); d[i + 1] = clamp255(g); d[i + 2] = clamp255(b);
      }
    }
  }

  applySharpenOrBlur(out, state.adjustments.sharpen);

  // 0 = no effect, 1 = the standard look (strength 50), 2 = twice as strong.
  const f = Math.max(0, Math.min(100, state.effectStrength ?? DEFAULT_EFFECT_STRENGTH)) / DEFAULT_EFFECT_STRENGTH;
  if (f > 0) {
    switch (state.effect) {
      case 'pixelate': effectPixelate(out, f); break;
      case 'blur': boxBlur(out, (unit(out) / 60) * f); break;
      case 'posterize': effectPosterize(out, posterizeLevels(f)); break;
      case 'water': effectWater(out, f); break;
      case 'halftone': effectHalftone(out, f); break;
      case 'vhs': effectVhs(out, f); break;
      case 'painting': effectPainting(out, f); break;
      default: break;
    }
  }
  return out;
}

/**
 * The per-pixel colour part of renderPhoto (filter matrix, adjustments and solarize), on 0..255 values.
 * Vignette, grain, sharpen/blur and effects depend on position, so they aren't part of it.
 */
export type ColorFn = (r: number, g: number, b: number) => [number, number, number];

export function colorTransform(state: PhotoEditState): ColorFn {
  const filter = getFilterDef(state.filter);
  const m = compose(filter.matrix, adjustmentMatrix(state.adjustments));
  return (r0, g0, b0) => {
    let r = m[0] * r0 + m[1] * g0 + m[2] * b0 + m[3];
    let g = m[4] * r0 + m[5] * g0 + m[6] * b0 + m[7];
    let b = m[8] * r0 + m[9] * g0 + m[10] * b0 + m[11];
    if (filter.solarize) {
      r = clamp255(r); g = clamp255(g); b = clamp255(b);
      if (r > 128) r = 255 - r; if (g > 128) g = 255 - g; if (b > 128) b = 255 - b;
      r *= 1.9; g *= 1.9; b *= 1.9;
    }
    return [clamp255(r), clamp255(g), clamp255(b)];
  };
}

/** True when the edits include anything that depends on position (blur, sharpen, effects, a filter's vignette or grain). */
export function hasSpatialEdits(state: PhotoEditState): boolean {
  const filter = getFilterDef(state.filter);
  return state.adjustments.sharpen !== 0 || state.effect !== 'none' || !!filter.vignette || !!filter.grain;
}

export function hasEdits(state: PhotoEditState): boolean {
  return !isDefaultAdjustments(state.adjustments) || state.filter !== 'none' || state.effect !== 'none';
}

// ---------------------------------------------------------------------------------------------
// Placeholder photo: a colorful, grainy light-leak abstract generated in code (no asset file).

export function generatePlaceholderPhoto(width: number, height: number): PixelBuffer {
  const data = new Uint8ClampedArray(width * height * 4);
  const blobs = [
    { x: 0.42, y: 0.08, r: 0.55, c: [255, 170, 20] },
    { x: 0.3, y: 0.38, r: 0.5, c: [255, 30, 20] },
    { x: 0.05, y: 0.75, r: 0.38, c: [255, 30, 230] },
    { x: 0.88, y: 0.22, r: 0.42, c: [40, 90, 255] },
    { x: 0.62, y: 0.95, r: 0.42, c: [30, 40, 240] },
    { x: 0.75, y: 1.02, r: 0.22, c: [20, 230, 255] },
    { x: 1.02, y: 0.62, r: 0.3, c: [255, 120, 210] },
    { x: 1.0, y: 1.0, r: 0.24, c: [255, 255, 255] },
  ];
  const darkX = 0.62;
  const darkY = 0.72;
  const aspect = width / height;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const v = y / height;
      let r = 0, g = 0, b = 0, wsum = 0;
      for (const blob of blobs) {
        const dx = (u - blob.x) * aspect;
        const dy = v - blob.y;
        const wgt = Math.exp(-(dx * dx + dy * dy) / (blob.r * blob.r * 0.18));
        r += blob.c[0] * wgt; g += blob.c[1] * wgt; b += blob.c[2] * wgt; wsum += wgt;
      }
      r /= wsum + 1e-6; g /= wsum + 1e-6; b /= wsum + 1e-6;
      // dark swoosh
      const ddx = (u - darkX) * aspect;
      const ddy = (v - darkY) * 1.8;
      const dark = Math.exp(-(ddx * ddx + ddy * ddy) / 0.05);
      r *= 1 - dark * 0.92; g *= 1 - dark * 0.92; b *= 1 - dark * 0.85;
      const i = (y * width + x) * 4;
      const grain = (hashNoise(i + 17) - 0.5) * 46;
      // sparse dust specks
      const speck = hashNoise(i * 3 + 5) > 0.9992 ? 160 : 0;
      data[i] = clamp255(r + grain + speck);
      data[i + 1] = clamp255(g + grain + speck);
      data[i + 2] = clamp255(b + grain + speck);
      data[i + 3] = 255;
    }
  }
  return { data, width, height };
}
