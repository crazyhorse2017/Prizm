/**
 * Perspective Elliptical Ripple Geometry Calculator for Prizm Homepage Hero Canvas.
 */

export interface RippleRing {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  alpha: number;
  lineWidth: number;
  isPulse: boolean;
}

export interface RipplePulse {
  createdAt: number;
  xRatio: number;
  yRatio: number;
}

const clamp01 = (v: unknown): number => Math.min(1, Math.max(0, typeof v === 'number' && Number.isFinite(v) ? v : 0));

export function computePerspectiveRippleRings(
  width: number,
  height: number,
  elapsedMs: number = 0,
  pointerNorm: { x: number; y: number } = { x: 0.5, y: 0.42 },
  pulses: any[] = []
): RippleRing[] {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return [];
  }

  // Keep ambient hero focal point fixed while click pulses still radiate from click coordinates
  const originX = width * 0.5;
  const originY = height * 0.42;
  const maxRadius = Math.max(width * 0.72, 260);
  const compression = 3.2; // horizontal : vertical perspective ratio

  const rings: RippleRing[] = [];
  const ambientCount = 8;
  const cycleMs = 7600;
  const tNorm = ((Number(elapsedMs) || 0) % cycleMs) / cycleMs;

  for (let i = 0; i < ambientCount; i++) {
    const phase = (i / ambientCount + tNorm) % 1;
    // Ease-out expansion radius
    const radiusScale = 0.06 + 0.94 * (phase ** 0.92);
    const rx = Math.max(12, radiusScale * maxRadius);
    const ry = rx / compression;
    const edgeFade = Math.sin(phase * Math.PI);
    const alpha = clamp01(0.06 + edgeFade * 0.22);
    rings.push({
      cx: originX,
      cy: originY,
      rx,
      ry,
      alpha,
      lineWidth: 1.0 + (1 - phase) * 0.65,
      isPulse: false,
    });
  }

  if (Array.isArray(pulses)) {
    const pulseLifeMs = 2000;
    for (const p of pulses) {
      const age = (Number(elapsedMs) || 0) - (Number(p?.createdAt) || 0);
      if (age < 0 || age > pulseLifeMs) continue;
      const prog = clamp01(age / pulseLifeMs);
      const rx = Math.max(10, (0.04 + prog * 0.68) * maxRadius);
      const ry = rx / compression;
      const alpha = clamp01((1 - prog) * 0.45);
      const pCx = width * (Number.isFinite(p?.xRatio) ? clamp01(p.xRatio) : 0.5);
      const pCy = height * (Number.isFinite(p?.yRatio) ? clamp01(p.yRatio) : 0.42);
      rings.push({
        cx: pCx,
        cy: pCy,
        rx,
        ry,
        alpha,
        lineWidth: 1.6,
        isPulse: true,
      });
    }
  }

  return rings.sort((a, b) => a.rx - b.rx);
}
