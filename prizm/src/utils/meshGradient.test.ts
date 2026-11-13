import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampMeshCoords,
  computeMeshSampleRgb,
  findNearestMeshPoint,
  pointerToMeshPercent,
} from './meshGradient';

test('mesh coordinate clamping and pointer-to-percent conversion handle boundaries', () => {
  assert.deepEqual(clampMeshCoords(-12, 108), { x: 0, y: 100 });
  assert.deepEqual(clampMeshCoords(49.6, 22.4), { x: 50, y: 22 });

  const pct = pointerToMeshPercent(250, 150, { left: 100, top: 50, width: 500, height: 250 });
  assert.deepEqual(pct, { x: 30, y: 40 });
});

test('findNearestMeshPoint locates closest anchor within hit radius', () => {
  const pts = [
    { x: 20, y: 25 },
    { x: 75, y: 80 },
  ];
  const hit = findNearestMeshPoint(pts, 77, 78, 7);
  assert.ok(hit);
  assert.equal(hit.index, 1);

  const miss = findNearestMeshPoint(pts, 50, 50, 7);
  assert.equal(miss, null);
});

test('computeMeshSampleRgb blends organically and approaches anchor color near anchor', () => {
  const pts = [
    { color: '#FF0000', x: 15, y: 20 },
    { color: '#0000FF', x: 85, y: 80 },
  ];
  const nearRed = computeMeshSampleRgb(0.15, 0.2, pts);
  const nearBlue = computeMeshSampleRgb(0.85, 0.8, pts);
  const mid = computeMeshSampleRgb(0.5, 0.5, pts);

  assert.ok(nearRed.r > 220 && nearRed.b < 40);
  assert.ok(nearBlue.b > 220 && nearBlue.r < 40);
  assert.ok(mid.r > 100 && mid.b > 100);
});
