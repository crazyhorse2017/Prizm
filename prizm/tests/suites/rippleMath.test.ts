import { computePerspectiveRippleRings } from '../../src/utils/rippleMath.ts';

export function register(test: any, assert: any): void {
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

    // Ambient main ripple center must remain fixed regardless of pointer position
    const a = computePerspectiveRippleRings(1200, 460, 2500, { x: 0.1, y: 0.9 }, []).filter((r) => !r.isPulse);
    const b = computePerspectiveRippleRings(1200, 460, 2500, { x: 0.9, y: 0.1 }, []).filter((r) => !r.isPulse);
    assert.equal(a[0].cx, 600);
    assert.equal(a[0].cx, b[0].cx);
    assert.equal(a[0].cy, b[0].cy);
  });
}
