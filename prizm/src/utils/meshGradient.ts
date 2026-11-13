import type { MeshPoint } from '../types/prizm';
import { clamp, hexToRgb, normalizeHex } from './colorMath';

export function clampMeshCoords(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.round(clamp(x, 0, 100)),
    y: Math.round(clamp(y, 0, 100)),
  };
}

export function pointerToMeshPercent(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number }
): { x: number; y: number } {
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: 50, y: 50 };
  }
  const rawX = ((clientX - rect.left) / rect.width) * 100;
  const rawY = ((clientY - rect.top) / rect.height) * 100;
  return clampMeshCoords(rawX, rawY);
}

export function findNearestMeshPoint(
  points: ReadonlyArray<{ x: number; y: number }>,
  xPct: number,
  yPct: number,
  hitRadiusPct = 7
): { index: number; distance: number } | null {
  let bestIdx = -1;
  let bestDist = Infinity;
  points.forEach((pt, idx) => {
    const d = Math.hypot(pt.x - xPct, pt.y - yPct);
    if (d <= hitRadiusPct && d < bestDist) {
      bestDist = d;
      bestIdx = idx;
    }
  });
  return bestIdx === -1 ? null : { index: bestIdx, distance: Number(bestDist.toFixed(2)) };
}

/**
 * Computes smooth inverse-distance weighted RGB blending across normalized [0..1] coordinates.
 * Produces soft, organic multi-point mesh fields without hard radial banding.
 */
export function computeMeshSampleRgb(
  nx: number,
  ny: number,
  points: ReadonlyArray<{ color: string; x: number; y: number }>
): { r: number; g: number; b: number } {
  if (points.length === 0) {
    return { r: 11, g: 15, b: 25 };
  }

  let weightSum = 0;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;

  for (const pt of points) {
    const px = clamp(pt.x, 0, 100) / 100;
    const py = clamp(pt.y, 0, 100) / 100;
    const dx = nx - px;
    const dy = ny - py;
    const distSq = dx * dx + dy * dy;
    // Soft kernel prevents division by zero & creates organic silk falloff
    const w = 1 / Math.pow(distSq + 0.028, 1.55);
    const rgb = hexToRgb(normalizeHex(pt.color));
    weightSum += w;
    rSum += rgb.r * w;
    gSum += rgb.g * w;
    bSum += rgb.b * w;
  }

  if (weightSum <= 0) {
    return hexToRgb(normalizeHex(points[0].color));
  }

  return {
    r: Math.round(clamp(rSum / weightSum, 0, 255)),
    g: Math.round(clamp(gSum / weightSum, 0, 255)),
    b: Math.round(clamp(bSum / weightSum, 0, 255)),
  };
}

/**
 * Renders a smooth organic mesh gradient onto an HTML5 Canvas using an offscreen
 * bilinearly upscaled IDW color field for crisp, lag-free interactive dragging & crisp PNG export.
 */
export function renderMeshToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  points: ReadonlyArray<{ color: string; x: number; y: number }>
): void {
  if (points.length === 0 || width <= 0 || height <= 0) {
    ctx.fillStyle = '#0B0F19';
    ctx.fillRect(0, 0, width, height);
    return;
  }

  const sampleW = 160;
  const sampleH = 96;
  const parsed = points.map((pt) => ({
    px: clamp(pt.x, 0, 100) / 100,
    py: clamp(pt.y, 0, 100) / 100,
    rgb: hexToRgb(normalizeHex(pt.color)),
  }));

  const offscreen = document.createElement('canvas');
  offscreen.width = sampleW;
  offscreen.height = sampleH;
  const octx = offscreen.getContext('2d');
  if (!octx) {
    ctx.fillStyle = normalizeHex(points[0].color);
    ctx.fillRect(0, 0, width, height);
    return;
  }

  const imgData = octx.createImageData(sampleW, sampleH);
  const data = imgData.data;

  for (let y = 0; y < sampleH; y++) {
    const ny = y / (sampleH - 1);
    for (let x = 0; x < sampleW; x++) {
      const nx = x / (sampleW - 1);
      let weightSum = 0;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;

      for (let i = 0; i < parsed.length; i++) {
        const pt = parsed[i];
        const dx = nx - pt.px;
        const dy = ny - pt.py;
        const d2 = dx * dx + dy * dy + 0.028;
        const w = 1 / (d2 * Math.sqrt(d2));
        weightSum += w;
        rSum += pt.rgb.r * w;
        gSum += pt.rgb.g * w;
        bSum += pt.rgb.b * w;
      }

      const idx = (y * sampleW + x) * 4;
      data[idx] = Math.round(clamp(rSum / weightSum, 0, 255));
      data[idx + 1] = Math.round(clamp(gSum / weightSum, 0, 255));
      data[idx + 2] = Math.round(clamp(bSum / weightSum, 0, 255));
      data[idx + 3] = 255;
    }
  }

  octx.putImageData(imgData, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(offscreen, 0, 0, width, height);
  ctx.restore();
}

export function createNextMeshPoint(
  stopsCount: number,
  color: string,
  x: number,
  y: number
): MeshPoint {
  const clamped = clampMeshCoords(x, y);
  return {
    id: `mesh-${Date.now()}-${stopsCount}-${Math.random().toString(36).slice(2, 6)}`,
    color: normalizeHex(color),
    x: clamped.x,
    y: clamped.y,
  };
}
