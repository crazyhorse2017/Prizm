export interface Histogram {
  r: Uint32Array;
  g: Uint32Array;
  b: Uint32Array;
  luma: Uint32Array;
  /** Pixels with any channel at 255 / at 0. */
  clippedHigh: number;
  clippedLow: number;
  total: number;
}

/** 256-bin histograms of an RGBA buffer (the GPU renders a small copy of the edited photo for this). */
export function computeHistogram(data: ArrayLike<number>): Histogram {
  const r = new Uint32Array(256);
  const g = new Uint32Array(256);
  const b = new Uint32Array(256);
  const luma = new Uint32Array(256);
  let clippedHigh = 0;
  let clippedLow = 0;
  let total = 0;
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const R = data[i];
    const G = data[i + 1];
    const B = data[i + 2];
    r[R]++;
    g[G]++;
    b[B]++;
    luma[Math.round(0.2126 * R + 0.7152 * G + 0.0722 * B)]++;
    if (R === 255 || G === 255 || B === 255) clippedHigh++;
    if (R === 0 && G === 0 && B === 0) clippedLow++;
    total++;
  }
  return { r, g, b, luma, clippedHigh, clippedLow, total };
}

/**
 * Suggested light settings from a histogram (the Auto button): exposure to put the median near middle grey,
 * then whites and blacks to stretch the ends.
 */
export function autoTone(h: Histogram): { exposure: number; whites: number; blacks: number; contrast: number } {
  if (!h.total) return { exposure: 0, whites: 0, blacks: 0, contrast: 0 };
  const pct = (p: number) => {
    const target = h.total * p;
    let acc = 0;
    for (let i = 0; i < 256; i++) {
      acc += h.luma[i];
      if (acc >= target) return i / 255;
    }
    return 1;
  };
  const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const median = Math.max(0.02, toLinear(pct(0.5)));
  const exposure = Math.max(-2, Math.min(2, Math.log2(0.18 / median)));
  const lo = pct(0.005);
  const hi = pct(0.995);
  const round = (n: number) => Math.round(n);
  return {
    exposure: Math.round(exposure * 100) / 100,
    blacks: round(Math.max(-60, Math.min(0, -lo * 200))),
    whites: round(Math.max(0, Math.min(60, (1 - hi) * 200))),
    contrast: round(Math.max(0, Math.min(25, (0.6 - (hi - lo)) * 60))),
  };
}

export const WAVEFORM_COLS = 128;
export const WAVEFORM_ROWS = 64;

/** Luminance waveform: for each of WAVEFORM_COLS columns, how many pixels sit at each of WAVEFORM_ROWS levels. */
export function computeWaveform(data: ArrayLike<number>, w: number, h: number): Uint32Array {
  const out = new Uint32Array(WAVEFORM_COLS * WAVEFORM_ROWS);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] === 0) continue;
      const col = Math.min(WAVEFORM_COLS - 1, Math.floor((x / w) * WAVEFORM_COLS));
      const l = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      const row = Math.min(WAVEFORM_ROWS - 1, Math.floor((l / 256) * WAVEFORM_ROWS));
      out[row * WAVEFORM_COLS + col]++;
    }
  }
  return out;
}
