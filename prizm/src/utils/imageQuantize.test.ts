import test from 'node:test';
import assert from 'node:assert/strict';
import { extractDominantPalette } from './imageQuantize';

test('extractDominantPalette extracts distinct dominant clusters sorted by luminance', () => {
  // Build RGBA buffer with 4 distinct color blocks (40px each) + white highlights
  const clusters: Array<[number, number, number]> = [
    [12, 18, 32],
    [139, 117, 201],
    [22, 168, 217],
    [229, 139, 114],
    [245, 240, 232],
  ];
  const pixels = new Uint8ClampedArray(clusters.length * 40 * 4);
  let offset = 0;
  for (const [r, g, b] of clusters) {
    for (let i = 0; i < 40; i++) {
      pixels[offset++] = r;
      pixels[offset++] = g;
      pixels[offset++] = b;
      pixels[offset++] = 255;
    }
  }

  const palette = extractDominantPalette(pixels, 5);
  assert.equal(palette.length, 5);
  assert.equal(palette[0], '#0C1220');
  assert.equal(palette[4], '#F5F0E8');
  assert.ok(palette.includes('#8B75C9'));
  assert.ok(palette.includes('#16A8D9'));
  assert.ok(palette.includes('#E58B72'));
});

test('extractDominantPalette ignores transparent pixels cleanly', () => {
  const pixels = new Uint8ClampedArray([
    0, 0, 0, 0,
    255, 0, 0, 0,
    22, 168, 217, 255,
    139, 117, 201, 255,
  ]);
  const palette = extractDominantPalette(pixels, 2);
  assert.equal(palette.length, 2);
  assert.ok(palette.includes('#16A8D9'));
  assert.ok(palette.includes('#8B75C9'));
});
