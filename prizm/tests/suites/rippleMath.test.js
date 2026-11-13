import { computePerspectiveRippleRings } from '../../src/utils/rippleMath.js';

export function register(test, assert) {
  test('computePerspectiveRippleRings handles empty/zero bounds safely', () => {
    assert.deepEqual(computePerspectiveRippleRings(0, 400, 1000, { x: 0.5, y: 0.5 }, []), []);
    assert.deepEqual(computePerspectiveRippleRings(800, 0, 1000, { x: 0.5, y: 0.5 }, []), []);
  });

  test('computePerspectiveRippleRings produces perspective-compressed bounded rings and click pulses', () => {
    const rings = computePerspectiveRippleRings(
      1200,
      460,
      2500,
      { x: 0.62, y: 0.48 },
      [{ createdAt: 2000, xRatio: 0.55, yRatio: 0.45 }]
    );
    assert.ok(rings.length >= 6);
    for (const r of rings) {
      assert.ok(Number.isFinite(r.cx) && Number.isFinite(r.cy));
      assert.ok(r.rx > 0 && r.ry > 0);
      assert.ok(r.ry < r.rx, `Expected ellipse perspective ry < rx (${r.ry} vs ${r.rx})`);
      assert.ok(r.alpha >= 0 && r.alpha <= 1, `Expected bounded alpha, got ${r.alpha}`);
    }
    assert.ok(rings.some((r) => r.isPulse === true));
  });
}
