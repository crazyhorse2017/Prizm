/** Crop and straighten geometry. All rectangles are fractions of the rotated photo's bounds. */

export interface Size {
  w: number;
  h: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Width and height of the photo after quarter turns. */
export function turnedSize(size: Size, turns: number): Size {
  return turns % 2 ? { w: size.h, h: size.w } : { ...size };
}

/**
 * The largest rectangle with the photo's own aspect, centred, that fits inside the photo once it is rotated by
 * `angleDeg`, as a fraction (0..1] of the photo's size. Straightening scales the photo up by 1 / this, so no
 * empty corners ever show.
 */
export function straightenScale(size: Size, angleDeg: number): number {
  const a = Math.abs((angleDeg * Math.PI) / 180);
  if (a < 1e-6) return 1;
  const { w, h } = size;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  // A centred w·s × h·s box fits inside the rotated w × h box when both of its corners do.
  return Math.min(w / (w * cos + h * sin), h / (w * sin + h * cos));
}

/** Clamps a crop rectangle into 0..1 with a minimum size, keeping its size where it can. */
export function clampRect(r: Rect, min = 0.02): Rect {
  const w = Math.min(1, Math.max(min, r.w));
  const h = Math.min(1, Math.max(min, r.h));
  const x = Math.min(1 - w, Math.max(0, r.x));
  const y = Math.min(1 - h, Math.max(0, r.y));
  return { x, y, w, h };
}

/**
 * The biggest rectangle of `aspect` (width / height in pixels) centred on `r`'s centre that fits inside 0..1,
 * for a photo of `size` pixels. aspect 0 returns r unchanged.
 */
export function fitAspect(r: Rect, aspect: number, size: Size): Rect {
  if (!aspect) return clampRect(r);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  // Work in pixels so the aspect is a real one.
  let pw = r.w * size.w;
  let ph = pw / aspect;
  if (ph > r.h * size.h) {
    ph = r.h * size.h;
    pw = ph * aspect;
  }
  let w = pw / size.w;
  let h = ph / size.h;
  const room = Math.min(1, w > 0 ? 1 / w : 1, h > 0 ? 1 / h : 1);
  if (room < 1) {
    w *= room;
    h *= room;
  }
  return clampRect({ x: cx - w / 2, y: cy - h / 2, w, h });
}

export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw' | 'move';

/** Moves one edge, corner or the whole rectangle by (dx, dy), keeping `aspect` when set. */
export function dragRect(r: Rect, handle: Handle, dx: number, dy: number, aspect: number, size: Size): Rect {
  if (handle === 'move') return clampRect({ ...r, x: r.x + dx, y: r.y + dy });
  let { x, y, w, h } = r;
  if (handle.includes('w')) {
    x += dx;
    w -= dx;
  }
  if (handle.includes('e')) w += dx;
  if (handle.includes('n')) {
    y += dy;
    h -= dy;
  }
  if (handle.includes('s')) h += dy;
  const min = 0.02;
  if (w < min) {
    if (handle.includes('w')) x -= min - w;
    w = min;
  }
  if (h < min) {
    if (handle.includes('n')) y -= min - h;
    h = min;
  }
  let next = { x, y, w, h };
  if (aspect) {
    // Keep the corner opposite the dragged one fixed.
    const pxAspect = aspect * (size.h / size.w);
    const horizontal = handle === 'e' || handle === 'w';
    if (horizontal) next.h = next.w / pxAspect;
    else next.w = next.h * pxAspect;
    if (handle.includes('w')) next.x = r.x + r.w - next.w;
    if (handle.includes('n')) next.y = r.y + r.h - next.h;
    if (horizontal) next.y = r.y + (r.h - next.h) / 2;
    if (handle === 'n' || handle === 's') next.x = r.x + (r.w - next.w) / 2;
    if (next.x < 0 || next.y < 0 || next.x + next.w > 1 || next.y + next.h > 1) return r;
  }
  next = clampRect(next);
  return next;
}

/** Common aspect ratios offered in the crop panel (width / height). */
export const CROP_ASPECTS: { id: string; label: string; value: number }[] = [
  { id: 'original', label: 'Original', value: -1 },
  { id: 'free', label: 'Free', value: 0 },
  { id: '1:1', label: '1:1', value: 1 },
  { id: '4:5', label: '4:5', value: 4 / 5 },
  { id: '5:4', label: '5:4', value: 5 / 4 },
  { id: '3:2', label: '3:2', value: 3 / 2 },
  { id: '2:3', label: '2:3', value: 2 / 3 },
  { id: '16:9', label: '16:9', value: 16 / 9 },
  { id: '9:16', label: '9:16', value: 9 / 16 },
];

/**
 * Auto level: the straighten angle (degrees) that makes the photo's strongest near-level and near-upright lines
 * level, from an RGBA buffer. Looks only within ±20°, and returns 0 when no clear lines are found.
 */
export function autoLevelAngle(data: ArrayLike<number>, w: number, h: number): number {
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = 0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2];
  const BINS = 161; // -20..20 in 0.25° steps
  const hist = new Float32Array(BINS);
  let total = 0;
  // Orientation per block from the structure tensor: averaging over a block sees through the steps of aliased lines.
  const B = Math.max(16, Math.round(Math.max(w, h) / 20));
  for (let by = 1; by + B < h - 1; by += B / 2) {
    for (let bx = 1; bx + B < w - 1; bx += B / 2) {
      let xx = 0;
      let yy = 0;
      let xy = 0;
      for (let y = by; y < by + B; y++) {
        for (let x = bx; x < bx + B; x++) {
          const i = y * w + x;
          const gx = lum[i - w + 1] + 2 * lum[i + 1] + lum[i + w + 1] - lum[i - w - 1] - 2 * lum[i - 1] - lum[i + w - 1];
          const gy = lum[i + w - 1] + 2 * lum[i + w] + lum[i + w + 1] - lum[i - w - 1] - 2 * lum[i - w] - lum[i - w + 1];
          xx += gx * gx;
          yy += gy * gy;
          xy += gx * gy;
        }
      }
      const energy = xx + yy;
      if (energy < B * B * 400) continue;
      // How strongly the block has one direction (1 = a single clean line).
      const coherence = Math.sqrt((xx - yy) * (xx - yy) + 4 * xy * xy) / energy;
      if (coherence < 0.6) continue;
      // Direction of the gradient, then of the line across it, folded to its tilt from level or upright.
      let a = (0.5 * Math.atan2(2 * xy, xx - yy) * 180) / Math.PI + 90;
      a = ((a % 90) + 90) % 90;
      if (a > 45) a -= 90;
      if (Math.abs(a) > 20) continue;
      const weight = Math.sqrt(energy) * coherence;
      hist[Math.round((a + 20) * 4)] += weight;
      total += weight;
    }
  }
  if (!total) return 0;
  let best = 0;
  for (let i = 1; i < BINS; i++) if (hist[i] > hist[best]) best = i;
  // Need a real peak, not a flat spread.
  if (hist[best] < total * 0.15) return 0;
  return -Math.round(((best / 4 - 20) * 10)) / 10;
}
