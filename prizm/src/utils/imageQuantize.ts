import { rgbToHex } from './colorMath';

interface RgbSample {
  r: number;
  g: number;
  b: number;
}

function sqDist(a: RgbSample, b: RgbSample): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

/**
 * Extracts `count` dominant and accent colors from RGBA image pixel data
 * using deterministic farthest-point (k-means++) seeding + k-means clustering.
 */
export function extractDominantPalette(
  pixels: Uint8ClampedArray | number[],
  count = 5
): string[] {
  const targetCount = Math.max(2, Math.min(8, count));
  const samples: RgbSample[] = [];

  const totalPixels = Math.floor(pixels.length / 4);
  const stride = Math.max(1, Math.floor(totalPixels / 3500));

  for (let i = 0; i < totalPixels; i += stride) {
    const idx = i * 4;
    const a = pixels[idx + 3] ?? 255;
    if (a < 64) continue;
    samples.push({
      r: pixels[idx] ?? 0,
      g: pixels[idx + 1] ?? 0,
      b: pixels[idx + 2] ?? 0,
    });
  }

  if (samples.length === 0) {
    return ['#0B0F19', '#8B75C9', '#75A9D6', '#65BFA5', '#E5E7EB'].slice(0, targetCount);
  }

  // Pick initial centroid as the darkest/most representative pixel deterministically
  let first = samples[0];
  let firstLum = Infinity;
  for (const s of samples) {
    const lum = 0.2126 * s.r + 0.7152 * s.g + 0.0722 * s.b;
    if (lum < firstLum) {
      firstLum = lum;
      first = s;
    }
  }

  const centroids: RgbSample[] = [{ ...first }];

  // Farthest-point seeding captures both dominant regions and distinct accent colors
  while (centroids.length < targetCount) {
    let bestSample: RgbSample | null = null;
    let bestDist = -1;

    for (const s of samples) {
      let minD = Infinity;
      for (const c of centroids) {
        const d = sqDist(s, c);
        if (d < minD) minD = d;
      }
      if (minD > bestDist) {
        bestDist = minD;
        bestSample = s;
      }
    }

    if (!bestSample || bestDist === 0) break;
    centroids.push({ ...bestSample });
  }

  // Run 8 k-means iterations to refine clusters to true region averages
  const assignments = new Int32Array(samples.length);
  for (let iter = 0; iter < 8; iter++) {
    let changed = false;
    const sums = centroids.map(() => ({ r: 0, g: 0, b: 0, count: 0 }));

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < centroids.length; c++) {
        const d = sqDist(s, centroids[c]);
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      if (assignments[i] !== bestC) {
        assignments[i] = bestC;
        changed = true;
      }
      sums[bestC].r += s.r;
      sums[bestC].g += s.g;
      sums[bestC].b += s.b;
      sums[bestC].count += 1;
    }

    for (let c = 0; c < centroids.length; c++) {
      if (sums[c].count > 0) {
        centroids[c] = {
          r: Math.round(sums[c].r / sums[c].count),
          g: Math.round(sums[c].g / sums[c].count),
          b: Math.round(sums[c].b / sums[c].count),
        };
      }
    }

    if (!changed) break;
  }

  const swatches = centroids
    .map((c) => ({
      hex: rgbToHex(c),
      lum: 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b,
    }))
    .sort((a, b) => a.lum - b.lum);

  const unique: string[] = [];
  for (const s of swatches) {
    if (!unique.includes(s.hex)) unique.push(s.hex);
  }

  while (unique.length < targetCount) {
    unique.push(unique[unique.length - 1] ?? '#8B75C9');
  }

  return unique.slice(0, targetCount);
}
