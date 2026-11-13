import test from 'node:test';
import assert from 'node:assert/strict';
import { computePerspectiveRippleRings } from './rippleMath';

test('computePerspectiveRippleRings generates monotonically expanding rings with bounded alpha', () => {
  const rings = computePerspectiveRippleRings({
    ringCount: 24,
    phase: 0.25,
    maxRadiusX: 900,
    aspectRatio: 0.42,
  });

  assert.equal(rings.length, 24);
  for (let i = 1; i < rings.length; i++) {
    assert.ok(rings[i].rx > rings[i - 1].rx);
    assert.ok(Math.abs(rings[i].ry - rings[i].rx * 0.42) < 0.01);
  }
  for (const r of rings) {
    assert.ok(r.alpha >= 0 && r.alpha <= 0.3);
  }
});

test('computePerspectiveRippleRings handles empty or zero inputs safely', () => {
  assert.deepEqual(computePerspectiveRippleRings({ ringCount: 0, phase: 0, maxRadiusX: 500 }), []);
  assert.deepEqual(computePerspectiveRippleRings({ ringCount: 10, phase: 0, maxRadiusX: 0 }), []);
});
