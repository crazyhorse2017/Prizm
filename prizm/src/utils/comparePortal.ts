/**
 * Hold-to-compare "portal": the original grows out of the photo's centre as a soft, wobbly circle,
 * and shrinks back on release. Its edge is a pane of glass: feathered, frosted, bending the picture a
 * little, with a thin highlight. Shared by the free Photo Editor (drawPortalGlass, canvas 2D) and
 * Photo Editor Pro (the same shape and rim in its shader), so both feel the same.
 */

/**
 * Opening is three beats: the portal cracks open a little, holds while its edge ripples, then opens
 * fully. Closing plays the same beats backwards, at the same pace.
 */
export const PORTAL_CRACK = 0.16;
export const PORTAL_CRACK_MS = 260;
export const PORTAL_HOLD_MS = 340;
export const PORTAL_OPEN_MS = 1000;
/** The edge's wobble, as a share of the radius. Keep in step with portalEdge() in the Pro shader. */
export const PORTAL_WOBBLE = 0.07;
/** Radius at progress 1, as a multiple of the half-diagonal, so the wobbly edge clears every corner. */
export const PORTAL_REACH = 1 + PORTAL_WOBBLE * 1.6;

/** How far the edge reaches at this angle (radians), 1 ± about PORTAL_WOBBLE. `phase` turns the ripples. */
export function portalEdge(angle: number, phase: number): number {
  return 1 + PORTAL_WOBBLE * (0.62 * Math.sin(5 * angle + phase) + 0.38 * Math.sin(9 * angle - 1.7 * phase));
}

/** Edge radius (px) at angle `a` for `progress` over a w × h box. The wobble fades in as it opens. */
export function portalRadius(progress: number, w: number, h: number, a: number, phase: number): number {
  const base = progress * PORTAL_REACH * Math.hypot(w, h) * 0.5;
  return base * (1 + (portalEdge(a, phase) - 1) * Math.min(1, progress * 3));
}

/** Width (px) of the glass rim on a w × h picture. Keep in step with the Pro shader's `rim`. */
export function portalRim(w: number, h: number): number {
  return Math.max(8, 0.03 * Math.min(w, h));
}

/** How strong the glass is: it fades in as the portal cracks and out as it fills the frame. */
export function portalGlass(progress: number): number {
  return Math.min(1, progress * 6) * (1 - smooth(0.85, 1, progress));
}

function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function portalPath(progress: number, w: number, h: number, phase: number, grow = 0, points = 96): Path2D {
  const path = new Path2D();
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * Math.PI * 2;
    const r = Math.max(0, portalRadius(progress, w, h, a, phase) + grow);
    const x = w / 2 + Math.cos(a) * r;
    const y = h / 2 + Math.sin(a) * r;
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  path.closePath();
  return path;
}

/**
 * Draws the original through the portal onto `ctx` (a canvas the size of `original`, laid over the
 * edited picture): a feathered opening, a frosted band of glass that bends the picture inward, a soft
 * shadow just outside and a thin highlight on the edge.
 */
export function drawPortalGlass(ctx: CanvasRenderingContext2D, original: CanvasImageSource, w: number, h: number, progress: number, phase: number): void {
  ctx.clearRect(0, 0, w, h);
  if (progress <= 0) return;
  if (progress >= 1) {
    ctx.drawImage(original, 0, 0, w, h);
    return;
  }
  const rim = portalRim(w, h);
  const k = portalGlass(progress);
  const edge = portalPath(progress, w, h, phase);

  // Soft shadow just outside the glass, so it sits above the edit.
  ctx.save();
  ctx.filter = `blur(${rim * 0.5}px)`;
  ctx.strokeStyle = `rgba(0, 0, 0, ${0.22 * k})`;
  ctx.lineWidth = rim * 0.7;
  ctx.stroke(portalPath(progress, w, h, phase, rim * 0.45));
  ctx.restore();

  // The original, with a feathered edge.
  ctx.save();
  ctx.clip(portalPath(progress, w, h, phase, rim * 0.2));
  ctx.drawImage(original, 0, 0, w, h);
  ctx.restore();

  // Frosted band: the picture blurred, brightened and pulled slightly toward the centre.
  ctx.save();
  const band = new Path2D();
  band.addPath(portalPath(progress, w, h, phase, rim * 0.5));
  band.addPath(portalPath(progress, w, h, phase, -rim * 0.7));
  ctx.clip(band, 'evenodd');
  ctx.globalAlpha = 0.85 * k;
  ctx.filter = `blur(${rim * 0.35}px) saturate(1.25) brightness(1.08)`;
  const pull = 1 - rim / Math.max(w, h);
  ctx.drawImage(original, (w * (1 - pull)) / 2, (h * (1 - pull)) / 2, w * pull, h * pull);
  ctx.restore();

  // Highlight where light catches the glass.
  ctx.save();
  ctx.filter = `blur(${Math.max(0.6, rim * 0.06)}px)`;
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.6 * k})`;
  ctx.lineWidth = Math.max(1, rim * 0.12);
  ctx.stroke(edge);
  ctx.restore();
}

export function easeInOutCubic(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/** Ease-out (cubic-bezier 0.32, 0.72, 0, 1 is close; a quart keeps it cheap per frame). */
export function easeOutQuart(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - c, 4);
}

/**
 * Progress `ms` into an opening that starts at `from` (re-pressed mid-close it picks up from there,
 * skipping the beats it is already past). Returns 1 once open.
 */
export function portalOpenAt(ms: number, from = 0): number {
  let t = ms;
  if (from < PORTAL_CRACK) {
    const crack = PORTAL_CRACK_MS * (1 - from / PORTAL_CRACK);
    if (t < crack) return from + (PORTAL_CRACK - from) * easeOutQuart(t / crack);
    t -= crack;
    if (t < PORTAL_HOLD_MS) return PORTAL_CRACK;
    t -= PORTAL_HOLD_MS;
    from = PORTAL_CRACK;
  }
  const open = PORTAL_OPEN_MS * (1 - from);
  // Ease-in-out, so the whole expansion is visible rather than over in the first frames.
  return t >= open ? 1 : from + (1 - from) * easeInOutCubic(t / open);
}

/** Total length of portalOpenAt from `from`, in ms. */
export function portalOpenMs(from = 0): number {
  return from < PORTAL_CRACK
    ? PORTAL_CRACK_MS * (1 - from / PORTAL_CRACK) + PORTAL_HOLD_MS + PORTAL_OPEN_MS * (1 - PORTAL_CRACK)
    : PORTAL_OPEN_MS * (1 - from);
}

/**
 * Progress `ms` into a closing that starts at `from`: the opening played backwards (shrink to the crack, hold,
 * then shut), so letting go reads as the same portal closing. Returns 0 once closed.
 */
export function portalCloseAt(ms: number, from = 1): number {
  let t = ms;
  if (from > PORTAL_CRACK) {
    const shrink = PORTAL_OPEN_MS * (from - PORTAL_CRACK);
    if (t < shrink) return from - (from - PORTAL_CRACK) * easeInOutCubic(t / shrink);
    t -= shrink;
    if (t < PORTAL_HOLD_MS) return PORTAL_CRACK;
    t -= PORTAL_HOLD_MS;
    from = PORTAL_CRACK;
  }
  const shut = PORTAL_CRACK_MS * (from / PORTAL_CRACK);
  // Ease-in: the mirror of the crack's ease-out.
  return t >= shut ? 0 : from * (1 - Math.pow(Math.min(1, t / shut), 4));
}

/** Total length of portalCloseAt from `from`, in ms. */
export function portalCloseMs(from = 1): number {
  return from > PORTAL_CRACK
    ? PORTAL_OPEN_MS * (from - PORTAL_CRACK) + PORTAL_HOLD_MS + PORTAL_CRACK_MS
    : PORTAL_CRACK_MS * (from / PORTAL_CRACK);
}

/**
 * Animates progress from where it is to `to`, interruptibly: call it again mid-way and it turns
 * around from the current value. Returns a cancel function. Reduced motion jumps straight there.
 */
export type PortalFrame = (progress: number, phase: number) => void;
export type CancelPortal = () => void;

export function animatePortal(from: number, to: number, onFrame: PortalFrame, phaseStart = 0): CancelPortal {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const opening = to > from;
  const ms = opening ? portalOpenMs(from) : portalCloseMs(from);
  if (reduce || ms < 16) {
    onFrame(to, phaseStart);
    return () => undefined;
  }
  const start = performance.now();
  let raf = 0;
  const step = (now: number) => {
    const t = (now - start) / ms;
    const p = opening ? portalOpenAt(now - start, from) : portalCloseAt(now - start, from);
    onFrame(p, phaseStart + (now - start) / 90);
    if (t < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}
