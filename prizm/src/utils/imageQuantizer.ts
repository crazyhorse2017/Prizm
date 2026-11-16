import { rgbToHex } from './colorMath.ts';

const DEFAULT_MAX_SAMPLES = 8000;
const ALPHA_OPAQUE_THRESHOLD = 128;
const MAX_KMEANS_ITERATIONS = 20;
const CONVERGENCE_EPSILON_SQ = 1.0;

export interface QuantizedSample {
  r: number;
  g: number;
  b: number;
}

export interface QuantizedPaletteEntry {
  hex: string;
  rgb: { r: number; g: number; b: number };
  count: number;
  share: number;
}

export type QuantizedColor = QuantizedPaletteEntry;

function clampByte(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(255, Math.max(0, Math.round(n))) : 0;
}

function distSq3(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return dr * dr + dg * dg + db * db;
}

/**
 * Uniformly stride-sample opaque pixels (alpha >= 128) from an RGBA pixel buffer.
 * Falls back to a linear scan if striding hits zero opaque pixels on sparse images.
 */
export function downsampleImagePixels(
  rgbaBuffer: ArrayLike<number>,
  width?: number,
  height?: number,
  maxSamples: number = DEFAULT_MAX_SAMPLES
): QuantizedSample[] {
  if (!rgbaBuffer || typeof rgbaBuffer.length !== 'number' || rgbaBuffer.length < 4) {
    return [];
  }

  const maxPixelsFromBuffer = Math.floor(rgbaBuffer.length / 4);
  let totalPixels = maxPixelsFromBuffer;
  if (width !== undefined || height !== undefined) {
    const w = Number(width);
    const h = Number(height);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
      return [];
    }
    totalPixels = Math.min(maxPixelsFromBuffer, Math.floor(w) * Math.floor(h));
  }
  if (totalPixels <= 0) return [];

  const safeMaxSamples =
    Number.isFinite(Number(maxSamples)) && Number(maxSamples) > 0
      ? Math.floor(Number(maxSamples))
      : DEFAULT_MAX_SAMPLES;
  const stride = Math.max(1, Math.floor(totalPixels / safeMaxSamples));

  const samples: QuantizedSample[] = [];
  for (let px = 0; px < totalPixels; px += stride) {
    const offset = px * 4;
    if (Number(rgbaBuffer[offset + 3]) >= ALPHA_OPAQUE_THRESHOLD) {
      samples.push({
        r: clampByte(rgbaBuffer[offset]),
        g: clampByte(rgbaBuffer[offset + 1]),
        b: clampByte(rgbaBuffer[offset + 2]),
      });
    }
  }

  if (stride > 1 && samples.length === 0) {
    for (let px = 0; px < totalPixels; px++) {
      const offset = px * 4;
      if (Number(rgbaBuffer[offset + 3]) >= ALPHA_OPAQUE_THRESHOLD) {
        samples.push({
          r: clampByte(rgbaBuffer[offset]),
          g: clampByte(rgbaBuffer[offset + 1]),
          b: clampByte(rgbaBuffer[offset + 2]),
        });
        if (samples.length >= safeMaxSamples) break;
      }
    }
  }

  return samples;
}

function initDeterministicCentroids(
  points: { r: number; g: number; b: number; weight: number }[],
  centroidCount: number,
  meanR: number,
  meanG: number,
  meanB: number
): { r: number; g: number; b: number }[] {
  const centroids: { r: number; g: number; b: number }[] = [];
  const minDistSq = new Float64Array(points.length);

  let firstIdx = 0;
  let maxMeanDistSq = -1;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const d = distSq3(p.r, p.g, p.b, meanR, meanG, meanB);
    if (d > maxMeanDistSq) {
      maxMeanDistSq = d;
      firstIdx = i;
    }
  }

  const first = points[firstIdx];
  centroids.push({ r: first.r, g: first.g, b: first.b });
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    minDistSq[i] = distSq3(p.r, p.g, p.b, first.r, first.g, first.b);
  }

  for (let c = 1; c < centroidCount; c++) {
    let bestIdx = 0;
    let bestDistSq = -1;
    for (let i = 0; i < points.length; i++) {
      if (minDistSq[i] > bestDistSq) {
        bestDistSq = minDistSq[i];
        bestIdx = i;
      }
    }
    const chosen = points[bestIdx];
    centroids.push({ r: chosen.r, g: chosen.g, b: chosen.b });

    if (c + 1 < centroidCount) {
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const d = distSq3(p.r, p.g, p.b, chosen.r, chosen.g, chosen.b);
        if (d < minDistSq[i]) minDistSq[i] = d;
      }
    }
  }

  return centroids;
}

function assignPointsToCentroids(
  points: { r: number; g: number; b: number }[],
  centroids: { r: number; g: number; b: number }[],
  assignments: Int32Array
): void {
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    let bestCluster = 0;
    let bestDistSq = Infinity;
    for (let c = 0; c < centroids.length; c++) {
      const cent = centroids[c];
      const d = distSq3(p.r, p.g, p.b, cent.r, cent.g, cent.b);
      if (d < bestDistSq) {
        bestDistSq = d;
        bestCluster = c;
      }
    }
    assignments[i] = bestCluster;
  }
}

/**
 * Extract up to k dominant colors from an RGBA image buffer using deterministic
 * furthest-point initialization + weighted Lloyd K-means, sorted descending by dominance.
 */
export function extractPaletteKMeans(
  rgbaBuffer: ArrayLike<number>,
  width?: number,
  height?: number,
  k: number = 5,
  maxSamples: number = DEFAULT_MAX_SAMPLES
): QuantizedPaletteEntry[] {
  const safeK = Number.isFinite(Number(k)) ? Math.floor(Number(k)) : 5;
  if (safeK <= 0) return [];

  const samples = downsampleImagePixels(rgbaBuffer, width, height, maxSamples);
  if (samples.length === 0) return [];

  const uniqueMap = new Map<number, { r: number; g: number; b: number; weight: number }>();
  let totalR = 0;
  let totalG = 0;
  let totalB = 0;
  for (let i = 0; i < samples.length; i++) {
    const { r, g, b } = samples[i];
    totalR += r;
    totalG += g;
    totalB += b;
    const key = (r << 16) | (g << 8) | b;
    const existing = uniqueMap.get(key);
    if (existing) {
      existing.weight += 1;
    } else {
      uniqueMap.set(key, { r, g, b, weight: 1 });
    }
  }

  const points = Array.from(uniqueMap.values());
  const totalSamples = samples.length;
  const centroidCount = Math.min(safeK, points.length);
  const centroids = initDeterministicCentroids(
    points,
    centroidCount,
    totalR / totalSamples,
    totalG / totalSamples,
    totalB / totalSamples
  );

  const assignments = new Int32Array(points.length);
  const sumR = new Float64Array(centroidCount);
  const sumG = new Float64Array(centroidCount);
  const sumB = new Float64Array(centroidCount);
  const sumW = new Float64Array(centroidCount);

  for (let iter = 0; iter < MAX_KMEANS_ITERATIONS; iter++) {
    assignPointsToCentroids(points, centroids, assignments);
    sumR.fill(0);
    sumG.fill(0);
    sumB.fill(0);
    sumW.fill(0);

    for (let i = 0; i < points.length; i++) {
      const c = assignments[i];
      const p = points[i];
      sumR[c] += p.r * p.weight;
      sumG[c] += p.g * p.weight;
      sumB[c] += p.b * p.weight;
      sumW[c] += p.weight;
    }

    let maxShiftSq = 0;
    for (let c = 0; c < centroidCount; c++) {
      const w = sumW[c];
      if (w <= 0) continue;
      const nextR = sumR[c] / w;
      const nextG = sumG[c] / w;
      const nextB = sumB[c] / w;
      const shiftSq = distSq3(centroids[c].r, centroids[c].g, centroids[c].b, nextR, nextG, nextB);
      if (shiftSq > maxShiftSq) maxShiftSq = shiftSq;
      centroids[c].r = nextR;
      centroids[c].g = nextG;
      centroids[c].b = nextB;
    }

    if (maxShiftSq <= CONVERGENCE_EPSILON_SQ) break;
  }

  assignPointsToCentroids(points, centroids, assignments);

  const finalCounts = new Float64Array(centroidCount);
  for (let i = 0; i < points.length; i++) {
    finalCounts[assignments[i]] += points[i].weight;
  }

  const mergedByHex = new Map<string, { hex: string; rgb: { r: number; g: number; b: number }; count: number; share: number }>();
  for (let c = 0; c < centroidCount; c++) {
    const count = finalCounts[c];
    if (count <= 0) continue;
    const rgb = {
      r: clampByte(centroids[c].r),
      g: clampByte(centroids[c].g),
      b: clampByte(centroids[c].b),
    };
    const hex = rgbToHex(rgb);
    const prev = mergedByHex.get(hex);
    if (prev) {
      prev.count += count;
    } else {
      mergedByHex.set(hex, { hex, rgb, count, share: 0 });
    }
  }

  const palette = Array.from(mergedByHex.values());
  for (const entry of palette) {
    entry.share = entry.count / totalSamples;
  }
  palette.sort((a, b) => b.count - a.count || a.hex.localeCompare(b.hex));
  return palette;
}
