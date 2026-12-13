import type { CurvePoint, CurveChannel, ProEdits } from './edits.ts';

/**
 * Monotone cubic interpolation (Fritsch–Carlson) through the points, sampled into `size` values 0..1.
 * Monotone, so a curve can never fold back on itself and invert tones between two points.
 */
export function sampleCurve(points: CurvePoint[], size = 256): Float32Array {
  const pts = [...points].sort((a, b) => a.x - b.x).filter((p, i, arr) => i === 0 || p.x > arr[i - 1].x);
  const out = new Float32Array(size);
  if (pts.length === 0) {
    for (let i = 0; i < size; i++) out[i] = i / (size - 1);
    return out;
  }
  if (pts.length === 1) return out.fill(pts[0].y);
  const n = pts.length;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x);
    slope.push((pts[i + 1].y - pts[i].y) / dx[i]);
  }
  const m: number[] = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    m.push(slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2);
  }
  m.push(slope[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / slope[i];
    const b = m[i + 1] / slope[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * slope[i];
      m[i + 1] = t * b * slope[i];
    }
  }
  let seg = 0;
  for (let i = 0; i < size; i++) {
    const x = i / (size - 1);
    let y: number;
    if (x <= pts[0].x) y = pts[0].y;
    else if (x >= pts[n - 1].x) y = pts[n - 1].y;
    else {
      while (seg < n - 2 && x > pts[seg + 1].x) seg++;
      const h = dx[seg];
      const t = (x - pts[seg].x) / h;
      const t2 = t * t;
      const t3 = t2 * t;
      y =
        (2 * t3 - 3 * t2 + 1) * pts[seg].y +
        (t3 - 2 * t2 + t) * h * m[seg] +
        (-2 * t3 + 3 * t2) * pts[seg + 1].y +
        (t3 - t2) * h * m[seg + 1];
    }
    out[i] = Math.min(1, Math.max(0, y));
  }
  return out;
}

/**
 * The parametric curve, applied to a sampled curve in place: each of the four regions (shadows, darks, lights,
 * highlights, split at split1..3) lifts or lowers its tones with a smooth bump, by up to a quarter of the range.
 */
export function applyToneCurve(values: Float32Array, tone: ProEdits['tone']): Float32Array {
  const s = [0, tone.split1 / 100, tone.split2 / 100, tone.split3 / 100, 1];
  const amounts = [tone.shadows, tone.darks, tone.lights, tone.highlights].map((v) => v / 100);
  if (amounts.every((a) => a === 0)) return values;
  const n = values.length;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    let add = 0;
    for (let r = 0; r < 4; r++) {
      if (!amounts[r]) continue;
      // A bump centred on the region, reaching half way into its neighbours.
      const lo = s[r];
      const hi = s[r + 1];
      const mid = (lo + hi) / 2;
      const half = Math.max(0.05, hi - lo);
      const t = Math.max(0, 1 - Math.abs(v - mid) / half);
      add += amounts[r] * 0.25 * t * t * (3 - 2 * t) * Math.min(1, v * 8, (1 - v) * 8);
    }
    values[i] = Math.min(1, Math.max(0, v + add));
  }
  // Keep it monotone, so tones never swap places.
  for (let i = 1; i < n; i++) if (values[i] < values[i - 1]) values[i] = values[i - 1];
  return values;
}

/**
 * The four curves folded into one 256×1 RGBA table for the GPU: each channel goes through the master (RGB)
 * curve and the parametric curve first, then its own.
 */
export function buildCurveTable(curves: Record<CurveChannel, CurvePoint[]>, tone?: ProEdits['tone']): Uint8Array {
  const master = tone ? applyToneCurve(sampleCurve(curves.rgb), tone) : sampleCurve(curves.rgb);
  const per = [sampleCurve(curves.r), sampleCurve(curves.g), sampleCurve(curves.b)];
  const table = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    const v = master[i];
    const idx = Math.round(v * 255);
    for (let c = 0; c < 3; c++) table[i * 4 + c] = Math.round(per[c][idx] * 255);
    table[i * 4 + 3] = 255;
  }
  return table;
}

/** Adds a point (or moves the nearest one within 0.04), keeping the ends fixed in x. */
export function addCurvePoint(points: CurvePoint[], p: CurvePoint): CurvePoint[] {
  const clamped = { x: Math.min(1, Math.max(0, p.x)), y: Math.min(1, Math.max(0, p.y)) };
  const near = points.findIndex((q) => Math.abs(q.x - clamped.x) < 0.04);
  const next = points.map((q) => ({ ...q }));
  if (near >= 0) {
    const isEnd = near === 0 || near === points.length - 1;
    next[near] = isEnd ? { x: next[near].x, y: clamped.y } : clamped;
  } else if (next.length < 16) {
    next.push(clamped);
  }
  return next.sort((a, b) => a.x - b.x);
}

/** Removes an inner point; the two end points always stay. */
export function removeCurvePoint(points: CurvePoint[], index: number): CurvePoint[] {
  if (index <= 0 || index >= points.length - 1) return points;
  return points.filter((_, i) => i !== index);
}
