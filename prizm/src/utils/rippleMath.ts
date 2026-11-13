export interface RippleRing {
  index: number;
  progress: number;
  rx: number;
  ry: number;
  alpha: number;
}

export function computePerspectiveRippleRings(params: {
  ringCount: number;
  phase: number;
  maxRadiusX: number;
  aspectRatio?: number;
}): RippleRing[] {
  const { ringCount, phase, maxRadiusX, aspectRatio = 0.42 } = params;
  if (ringCount <= 0 || maxRadiusX <= 0) return [];

  const wrappedPhase = ((phase % 1) + 1) % 1;
  const rings: RippleRing[] = [];

  for (let i = 0; i < ringCount; i++) {
    const raw = (i + wrappedPhase) / ringCount;
    // Perspective spacing: tighter near origin, slightly wider outward
    const eased = Math.pow(raw, 1.12);
    const rx = eased * maxRadiusX;
    const ry = rx * aspectRatio;
    const fadeIn = Math.min(1, raw * 4);
    const fadeOut = Math.pow(1 - raw, 0.85);
    const alpha = Number((0.26 * fadeIn * fadeOut).toFixed(4));

    rings.push({
      index: i,
      progress: raw,
      rx,
      ry,
      alpha,
    });
  }

  return rings;
}
