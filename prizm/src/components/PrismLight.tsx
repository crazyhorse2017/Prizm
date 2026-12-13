import { useEffect, useId, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';

type PrismLightProps = {
  children?: ReactNode;
  className?: string;
  prismSrc?: string;
  prismLitSrc?: string;
  beamSrc?: string;
  splashSrc?: string;
  fanSrc?: string;
  rainbowSrc?: string;
  backdropSrc?: string;
  sceneSrc?: string;
  neonSrc?: string;
  spillWhiteSrc?: string;
  spillSpectrumSrc?: string;
  title?: string;
};

type Vec = { x: number; y: number };

const FRAME = { w: 1344, h: 756 } as const;
const BEAM_BOX = { x: -1200, w: 1880 } as const;
const PRISM_BOX = { x: 500, y: 222, w: 346, h: 298 } as const;
const PRISM_ART_BOX = { x: 470, y: 196, w: 406, h: 350 } as const;
const SPLASH_BOX = { x: 420, y: -232, w: 340, h: 760 } as const;
const FAN_BOX = { x: 567, y: 300, w: 209, h: 220 } as const;
const ENTRY = { x: 589.72, y: 368.03 } as const;
const EXIT = { x: 748, y: 378 } as const;
const RAINBOW_BOX = { x: 697, y: 330, w: 951, h: 650 } as const;
const PRISM_OUTLINE = '672,226 504,516 842,516';
const PRISM_FAR_CAP = '679.88,253.57 541.95,491.65 819.44,491.65';
const PRISM_CENTER = { x: 672, y: 419 } as const;
const GLASS = {
  wallShift: 9,
  wallMagnify: 1.04,
  fringe: 2.5,
  edgeFade: '12%',
} as const;
const ASSET_ROOT = '/prizm-hero';
const BEAM = {
  delayMs: 450,
  unitsPerSecond: 820,
  minMs: 650,
  maxMs: 1500,
  feather: 60,
  tipLength: 150,
  endX: 660,
  easing: 'cubic-bezier(0.5, 0, 0.8, 0.9)',
} as const;

const FAN = {
  revealFrom: 545,
  revealTo: 800,
  revealFeather: 70,
  blendFrom: 820,
  blendTo: 612,
  blendRamp: 100,
} as const;

const RAINBOW = {
  inset: 11,
  halfAperture: 6,
  length: 1000,
  feather: 90,
  tipLength: 150,
  tipFadeShare: 0.75,
} as const;

const LIGHT = {
  arrivalSlope: 0.5,
  minFanMs: 450,
  maxFanMs: 1100,
  faceX: 758,
} as const;

const PRISM_TRIANGLE = {
  apex: { x: 672, y: 226 },
  left: { x: 504, y: 516 },
  right: { x: 842, y: 516 },
} as const;
const INCIDENT_DEG = -21;
const INCIDENT = {
  x: Math.cos((INCIDENT_DEG * Math.PI) / 180),
  y: Math.sin((INCIDENT_DEG * Math.PI) / 180),
} as const;
const N_F2 = [
  [1.34533359, 0.00997743871],
  [0.209073176, 0.0470450767],
  [0.937357162, 111.886764],
] as const;
const WAVELENGTH_UM = { red: 0.7, violet: 0.4 } as const;

const HIDDEN_X = -4000;

const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
const mul = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k });
const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y;
const normalize = (a: Vec): Vec => mul(a, 1 / Math.hypot(a.x, a.y));

function refract(direction: Vec, normal: Vec, eta: number): Vec {
  const cosI = -dot(direction, normal);
  const k = 1 - eta * eta * (1 - cosI * cosI);
  if (k < 0) return direction;
  return normalize(add(mul(direction, eta), mul(normal, eta * cosI - Math.sqrt(k))));
}

function refractiveIndex(lambda: number) {
  const l2 = lambda * lambda;
  return Math.sqrt(1 + N_F2.reduce((sum, [b, c]) => sum + (b * l2) / (l2 - c), 0));
}

const LEFT_FACE = normalize(sub(PRISM_TRIANGLE.left, PRISM_TRIANGLE.apex));
const RIGHT_FACE = normalize(sub(PRISM_TRIANGLE.right, PRISM_TRIANGLE.apex));
const LEFT_NORMAL: Vec = { x: -LEFT_FACE.y, y: LEFT_FACE.x };
const RIGHT_NORMAL: Vec = { x: RIGHT_FACE.y, y: -RIGHT_FACE.x };

function exitDirection(lambda: number) {
  const n = refractiveIndex(lambda);
  const inside = refract(normalize(INCIDENT), LEFT_NORMAL, 1 / n);
  return refract(inside, mul(RIGHT_NORMAL, -1), n);
}

const AXIS = normalize(add(exitDirection(WAVELENGTH_UM.red), exitDirection(WAVELENGTH_UM.violet)));
const AXIS_DEG = (Math.atan2(AXIS.y, AXIS.x) * 180) / Math.PI;
const APERTURE = sub(
  add(PRISM_TRIANGLE.apex, mul(RIGHT_FACE, dot(sub(EXIT, PRISM_TRIANGLE.apex), RIGHT_FACE))),
  mul(RIGHT_NORMAL, RAINBOW.inset),
);

function preloadImage(src: string) {
  const image = new Image();
  image.decoding = 'async';
  image.src = src;
  return image
    .decode()
    .then(() => image)
    .catch(() => null);
}

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

const BEAM_SPAN = 2000;
const BEAM_TIP_SPAN = BEAM.tipLength + BEAM.feather;
const RAINBOW_END = RAINBOW.length + RAINBOW.feather;
const RAINBOW_SPAN = RAINBOW_END + RAINBOW.feather + 300;
const RAINBOW_TIP_SPAN = RAINBOW.tipLength + RAINBOW.feather;
const RAINBOW_THICKNESS = 2400;

const revealMask = (span: number, feather: number) =>
  `linear-gradient(to right, #000 ${pct(span - feather, span)}, transparent)`;
const tipMask = (tipLength: number, feather: number, glow: number) => {
  const peak = (tipLength / (tipLength + feather)) * 100;
  return `linear-gradient(to right, transparent, rgba(0, 0, 0, ${glow}) ${peak * 0.8}%, #000 ${peak}%, transparent)`;
};
const windowShift = (span: number, at: number) => `translateX(${(at / span) * 100}%)`;
const innerShift = (at: number) => `translateX(${(-at / FRAME.w) * 100}%)`;

type SweepRailProps = {
  origin: Vec;
  angle: number;
  span: number;
  head: number;
  thickness: number;
  mask: string;
  windowRef: Ref<HTMLDivElement>;
  innerRef: Ref<HTMLDivElement>;
  railRef?: Ref<HTMLDivElement>;
  railStyle?: CSSProperties;
  children: ReactNode;
};

function SweepRail({
  origin,
  angle,
  span,
  head,
  thickness,
  mask,
  windowRef,
  innerRef,
  railRef,
  railStyle,
  children,
}: SweepRailProps) {
  const pivot = `${pct(origin.x, FRAME.w)} ${pct(origin.y, FRAME.h)}`;
  const left = origin.x + head - span;
  const top = origin.y - thickness / 2;
  return (
    <div
      ref={railRef}
      className="absolute inset-0"
      style={{ transform: angle ? `rotate(${angle}deg)` : undefined, transformOrigin: pivot, ...railStyle }}
    >
      <div
        ref={windowRef}
        className="absolute overflow-hidden"
        style={{
          left: pct(left, FRAME.w),
          top: pct(top, FRAME.h),
          width: pct(span, FRAME.w),
          height: pct(thickness, FRAME.h),
          maskImage: mask,
          WebkitMaskImage: mask,
          willChange: 'transform',
          transform: windowShift(span, HIDDEN_X),
        }}
      >
        <div
          ref={innerRef}
          className="absolute"
          style={{
            left: pct(-left, span),
            top: pct(-top, thickness),
            width: pct(FRAME.w, span),
            height: pct(FRAME.h, thickness),
            willChange: 'transform',
            transform: innerShift(HIDDEN_X),
          }}
        >
          <div
            className="absolute inset-0"
            style={{ transform: angle ? `rotate(${-angle}deg)` : undefined, transformOrigin: pivot }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

const UNCLAMPED = { maxWidth: 'none', maxHeight: 'none', minWidth: 0, minHeight: 0 } as const;
const FILL = { ...UNCLAMPED, width: '100%', height: '100%' } as const;
const SPILL_WHITE_BOX = { x: 68, y: 44, w: 936, h: 540 } as const;
const SPILL_SPECTRUM_BOX = { x: 524, y: 60, w: 752, h: 528 } as const;
const NEON_BOX = { x: 26.74, y: -2.18, w: 1287.031, h: 628.983 } as const;
const DEPTH = {
  contactWidth: 16,
  contactBlur: 9,
  contactOpacity: 0.4,
  spillFadeMs: 400,
} as const;
const MOTES = [
  { x: 128, y: 118, r: 66, opacity: 0.075 },
  { x: 1236, y: 92, r: 46, opacity: 0.06 },
  { x: 1188, y: 648, r: 92, opacity: 0.085 },
  { x: 86, y: 664, r: 58, opacity: 0.07 },
  { x: 418, y: 34, r: 32, opacity: 0.05 },
  { x: 990, y: 726, r: 40, opacity: 0.055 },
  { x: 1312, y: 372, r: 28, opacity: 0.045 },
] as const;
const MOTE_FILL = (opacity: number) =>
  `radial-gradient(circle, rgba(232, 238, 250, ${opacity * 0.7}) 0%, rgba(232, 238, 250, ${opacity * 0.85}) 44%, rgba(236, 241, 252, ${opacity}) 56%, rgba(232, 238, 250, ${opacity * 0.45}) 64%, rgba(232, 238, 250, 0) 74%)`;
const LAMP = {
  radius: 'clamp(152px, 19.2vmax, 352px)',
  falloff: 3,
  exponent: 3.4,
  stops: 14,
  fadeInMs: 220,
  fadeOutMs: 650,
  intensity: '--prizm-lamp',
  x: '--prizm-lamp-x',
  y: '--prizm-lamp-y',
} as const;
const BURST = {
  radius: 'clamp(304px, 38.4vmax, 704px)',
  falloff: 3,
  exponent: 4.2,
  expandMs: 500,
  fadeMs: 2000,
  pool: 4,
} as const;
const burstVar = (slot: number, key: 'x' | 'y' | 'r' | 'a') => `--prizm-burst-${slot}-${key}`;
const LAMP_FILTER = 'grayscale(1)';
const lightProfile = (falloff: number, exponent: number, intensity: string, reveal: boolean) => {
  const floor = Math.exp(-falloff);
  return Array.from({ length: LAMP.stops + 1 }, (_, index) => {
    const t = index / LAMP.stops;
    const light = Math.max(0, (Math.exp(-falloff * t ** exponent) - floor) / (1 - floor));
    const lit = `${light.toFixed(3)} * var(${intensity}, 0)`;
    return `rgb(0 0 0 / calc(${reveal ? lit : `1 - ${lit}`})) ${(t * 100).toFixed(1)}%`;
  }).join(', ');
};
const lightMask = (reveal: boolean) =>
  [
    `radial-gradient(circle ${LAMP.radius} at var(${LAMP.x}, -100vmax) var(${LAMP.y}, -100vmax), ${lightProfile(LAMP.falloff, LAMP.exponent, LAMP.intensity, reveal)})`,
    ...Array.from(
      { length: BURST.pool },
      (_, slot) =>
        `radial-gradient(circle calc(${BURST.radius} * var(${burstVar(slot, 'r')}, 0) + 1px) at var(${burstVar(slot, 'x')}, -100vmax) var(${burstVar(slot, 'y')}, -100vmax), ${lightProfile(BURST.falloff, BURST.exponent, burstVar(slot, 'a'), reveal)})`,
    ),
  ].join(', ');
const LAMP_MASK = lightMask(false);
/** The lamp sits at the centre of its sliding layer (see moveLightTo). */
const LIGHT_AT_CENTRE = { [LAMP.x]: '50%', [LAMP.y]: '50%' } as CSSProperties;
const NEON_MASK = lightMask(true);
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeInOutSine = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

const registerLamp = () => {
  if (typeof CSS === 'undefined' || typeof CSS.registerProperty !== 'function') return;
  try {
    CSS.registerProperty({ name: LAMP.intensity, syntax: '<number>', inherits: false, initialValue: '0' });
  } catch {
    return;
  }
};

function placed(box: { x: number; y: number; w: number; h: number }) {
  return {
    ...UNCLAMPED,
    left: pct(box.x, FRAME.w),
    top: pct(box.y, FRAME.h),
    width: pct(box.w, FRAME.w),
    height: pct(box.h, FRAME.h),
  };
}

export default function PrismLight({
  children,
  className = '',
  prismSrc = `${ASSET_ROOT}/prism-glass-blue.svg`,
  prismLitSrc = `${ASSET_ROOT}/prism-lit.svg`,
  beamSrc = `${ASSET_ROOT}/incoming-beam.svg`,
  splashSrc = `${ASSET_ROOT}/entry-light.svg`,
  fanSrc = `${ASSET_ROOT}/inner-light.webp`,
  rainbowSrc = `${ASSET_ROOT}/spectrum.webp`,
  backdropSrc = `${ASSET_ROOT}/galaxy-depth.webp`,
  sceneSrc = `${ASSET_ROOT}/prizm-studios-depth.webp`,
  neonSrc = `${ASSET_ROOT}/prizm-studios-neon-letters.png`,
  spillWhiteSrc = `${ASSET_ROOT}/spill-white.webp`,
  spillSpectrumSrc = `${ASSET_ROOT}/spill-spectrum.webp`,
  title = 'Prizm Studios',
}: PrismLightProps) {
  const uid = `prism${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const sectionRef = useRef<HTMLElement>(null);
  const lampRef = useRef<HTMLDivElement>(null);
  const neonRef = useRef<HTMLDivElement>(null);
  const neonInnerRef = useRef<HTMLDivElement>(null);
  const spillWhiteRef = useRef<HTMLImageElement>(null);
  const spillSpectrumRef = useRef<HTMLImageElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const beamWindowRef = useRef<HTMLDivElement>(null);
  const beamInnerRef = useRef<HTMLDivElement>(null);
  const beamTipWindowRef = useRef<HTMLDivElement>(null);
  const beamTipInnerRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const splashRef = useRef<HTMLImageElement>(null);
  const litRef = useRef<HTMLImageElement>(null);
  const fanRevealRef = useRef<SVGGElement>(null);
  const whiteBlendRef = useRef<SVGGElement>(null);
  const colorBlendRef = useRef<SVGGElement>(null);
  const rainbowWindowRef = useRef<HTMLDivElement>(null);
  const rainbowInnerRef = useRef<HTMLDivElement>(null);
  const rainbowTipWindowRef = useRef<HTMLDivElement>(null);
  const rainbowTipInnerRef = useRef<HTMLDivElement>(null);
  const rainbowTipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const lamp = lampRef.current;
    const neon = neonRef.current;
    const neonInner = neonInnerRef.current;
    const neonParent = neon?.parentElement;
    if (!section || !lamp || !neon || !neonInner || !neonParent) return;
    const layers = [lamp, neon];
    const parents = [section, neonParent];
    const setAll = (name: string, value: string) => {
      layers.forEach((layer) => layer.style.setProperty(name, value));
    };
    // The lamp's light is a mask drawn once, centred in an oversized layer; the layer slides under the
    // pointer by transform, so moving the light never redraws the mask (redrawing it every frame was
    // the hero's lag). The neon letters stay put inside their sliding window by an opposite shift.
    const shifts = layers.map(() => ({ x: 0, y: 0 }));
    const measure = () => parents.map((parent) => parent.getBoundingClientRect());
    const bursts: { start: number; live: boolean; pageX: number; pageY: number }[] = Array.from({ length: BURST.pool }, () => ({
      start: 0,
      live: false,
      pageX: 0,
      pageY: 0,
    }));
    const placeBurst = (slot: number, boxes: DOMRect[]) => {
      const burst = bursts[slot];
      layers.forEach((layer, index) => {
        const x = burst.pageX - window.scrollX - boxes[index].left - shifts[index].x;
        const y = burst.pageY - window.scrollY - boxes[index].top - shifts[index].y;
        layer.style.setProperty(burstVar(slot, 'x'), `${Math.round(x)}px`);
        layer.style.setProperty(burstVar(slot, 'y'), `${Math.round(y)}px`);
      });
    };
    const moveLightTo = (clientX: number, clientY: number) => {
      const boxes = measure();
      const sizes = layers.map((layer) => ({ w: layer.offsetWidth, h: layer.offsetHeight }));
      layers.forEach((layer, index) => {
        const x = Math.round(clientX - boxes[index].left - sizes[index].w / 2);
        const y = Math.round(clientY - boxes[index].top - sizes[index].h / 2);
        shifts[index] = { x, y };
        layer.style.transform = `translate(${x}px, ${y}px)`;
      });
      neonInner.style.transform = `translate(${-shifts[1].x}px, ${-shifts[1].y}px)`;
      bursts.forEach((burst, slot) => {
        if (burst.live) placeBurst(slot, boxes);
      });
    };
    registerLamp();
    let frame = 0;
    let active = false;
    let pointerX = 0;
    let pointerY = 0;
    const setIntensity = (on: boolean) => {
      layers.forEach((layer) => {
        layer.style.transition = `${LAMP.intensity} ${on ? LAMP.fadeInMs : LAMP.fadeOutMs}ms ease-out`;
      });
      setAll(LAMP.intensity, on ? '1' : '0');
    };
    let paintedX = Number.NaN;
    let paintedY = Number.NaN;
    let paintedScrollX = Number.NaN;
    let paintedScrollY = Number.NaN;
    const paint = () => {
      frame = 0;
      const { scrollX, scrollY } = window;
      if (active && pointerX === paintedX && pointerY === paintedY && scrollX === paintedScrollX && scrollY === paintedScrollY) return;
      paintedX = pointerX;
      paintedY = pointerY;
      paintedScrollX = scrollX;
      paintedScrollY = scrollY;
      moveLightTo(pointerX, pointerY);
      if (!active) {
        active = true;
        setIntensity(true);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const track = (event: PointerEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      schedule();
    };
    const release = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      active = false;
      setIntensity(false);
    };
    const follow = () => {
      if (active) schedule();
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let nextSlot = 0;
    let burstFrame = 0;
    const animateBursts = (now: number) => {
      burstFrame = 0;
      const expandMs = reducedMotion.matches ? 0 : BURST.expandMs;
      bursts.forEach((burst, slot) => {
        if (!burst.live) return;
        const elapsed = Math.max(0, now - burst.start);
        const grow = expandMs === 0 ? 1 : easeOutCubic(Math.min(1, elapsed / expandMs));
        const fade = Math.min(1, Math.max(0, (elapsed - expandMs) / BURST.fadeMs));
        const strength = 1 - easeInOutSine(fade);
        setAll(burstVar(slot, 'r'), grow.toFixed(4));
        setAll(burstVar(slot, 'a'), strength.toFixed(4));
        if (fade >= 1) {
          bursts[slot] = { ...burst, live: false };
          setAll(burstVar(slot, 'r'), '0');
          setAll(burstVar(slot, 'a'), '0');
        }
      });
      if (bursts.some((burst) => burst.live)) burstFrame = requestAnimationFrame(animateBursts);
    };
    const burstAt = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const slot = nextSlot;
      nextSlot = (nextSlot + 1) % BURST.pool;
      bursts[slot] = { start: performance.now(), live: true, pageX: event.clientX + window.scrollX, pageY: event.clientY + window.scrollY };
      placeBurst(slot, measure());
      if (!burstFrame) burstFrame = requestAnimationFrame(animateBursts);
    };
    section.addEventListener('pointermove', track, { passive: true });
    section.addEventListener('pointerdown', track, { passive: true });
    section.addEventListener('pointerdown', burstAt, { passive: true });
    section.addEventListener('pointerleave', release);
    section.addEventListener('pointercancel', release);
    window.addEventListener('scroll', follow, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      if (burstFrame) cancelAnimationFrame(burstFrame);
      section.removeEventListener('pointermove', track);
      section.removeEventListener('pointerdown', burstAt);
      section.removeEventListener('pointerdown', track);
      section.removeEventListener('pointerleave', release);
      section.removeEventListener('pointercancel', release);
      window.removeEventListener('scroll', follow);
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const beamWindow = beamWindowRef.current;
    const beamInner = beamInnerRef.current;
    const beamTipWindow = beamTipWindowRef.current;
    const beamTipInner = beamTipInnerRef.current;
    const tip = tipRef.current;
    const splash = splashRef.current;
    const lit = litRef.current;
    const spillWhite = spillWhiteRef.current;
    const spillSpectrum = spillSpectrumRef.current;
    const fanReveal = fanRevealRef.current;
    const whiteBlend = whiteBlendRef.current;
    const colorBlend = colorBlendRef.current;
    const rainbowWindow = rainbowWindowRef.current;
    const rainbowInner = rainbowInnerRef.current;
    const rainbowTipWindow = rainbowTipWindowRef.current;
    const rainbowTipInner = rainbowTipInnerRef.current;
    const rainbowTip = rainbowTipRef.current;
    if (
      !stage ||
      !beamWindow ||
      !beamInner ||
      !beamTipWindow ||
      !beamTipInner ||
      !tip ||
      !splash ||
      !lit ||
      !spillWhite ||
      !spillSpectrum ||
      !fanReveal ||
      !whiteBlend ||
      !colorBlend ||
      !rainbowWindow ||
      !rainbowInner ||
      !rainbowTipWindow ||
      !rainbowTipInner ||
      !rainbowTip
    ) {
      return;
    }
    const blendLayers = [whiteBlend, colorBlend];
    const beamSweep = { window: beamWindow, inner: beamInner, span: BEAM_SPAN };
    const beamTipSweep = { window: beamTipWindow, inner: beamTipInner, span: BEAM_TIP_SPAN };
    const rainbowSweep = { window: rainbowWindow, inner: rainbowInner, span: RAINBOW_SPAN };
    const rainbowTipSweep = { window: rainbowTipWindow, inner: rainbowTipInner, span: RAINBOW_TIP_SPAN };
    const exitTop = sub(APERTURE, mul(RIGHT_FACE, RAINBOW.halfAperture));
    const topAlong = dot(sub(exitTop, APERTURE), AXIS);
    const rainbowStart = topAlong - RAINBOW.feather - 4;
    const rainbowEnd = RAINBOW_END;

    const running: Animation[] = [];
    const timers: number[] = [];
    let cancelled = false;
    let phaseStart = 0;
    let stopWaiting = () => {};

    const animateOn = (
      node: HTMLElement | SVGElement,
      keyframes: Keyframe[],
      { delay = 0, fill = 'none', ...timing }: KeyframeAnimationOptions,
    ) => {
      if (fill === 'both' || fill === 'backwards') {
        Object.entries(keyframes[0]).forEach(([property, value]) => {
          if (property === 'offset' || property === 'easing' || property === 'composite') return;
          if (value === null || value === undefined) return;
          node.style.setProperty(property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`), String(value));
        });
      }
      const start = () => {
        if (cancelled) return;
        const animation = node.animate(keyframes, {
          ...timing,
          fill: fill === 'both' || fill === 'forwards' ? 'forwards' : 'none',
        });
        animation.currentTime = Math.max(0, performance.now() - phaseStart - delay);
        running.push(animation);
      };
      const wait = phaseStart + delay - performance.now();
      if (wait <= 1) start();
      else timers.push(window.setTimeout(start, wait));
    };

    type Sweep = { window: HTMLDivElement; inner: HTMLDivElement; span: number };
    const placeSweep = ({ window: frame, inner, span }: Sweep, at: number) => {
      frame.style.transform = windowShift(span, at);
      inner.style.transform = innerShift(at);
    };
    const sweepOn = ({ window: frame, inner, span }: Sweep, from: number, to: number, timing: KeyframeAnimationOptions) => {
      animateOn(frame, [{ transform: windowShift(span, from) }, { transform: windowShift(span, to) }], timing);
      animateOn(inner, [{ transform: innerShift(from) }, { transform: innerShift(to) }], timing);
    };

    const showFinal = () => {
      placeSweep(beamSweep, BEAM.endX);
      placeSweep(beamTipSweep, HIDDEN_X);
      tip.style.opacity = '0';
      splash.style.opacity = '1';
      lit.style.opacity = '1';
      spillWhite.style.opacity = '1';
      spillSpectrum.style.opacity = '1';
      fanReveal.style.transform = `translateX(${FAN.revealTo}px)`;
      blendLayers.forEach((layer) => {
        layer.style.transform = `translateX(${FAN.blendTo}px)`;
      });
      placeSweep(rainbowSweep, rainbowEnd);
      placeSweep(rainbowTipSweep, HIDDEN_X);
      rainbowTip.style.opacity = '0';
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      showFinal();
      return () => {
        cancelled = true;
      };
    }

    const play = () => {
      if (cancelled) return;
      const started = performance.now();
      phaseStart = started;
      const rect = stage.getBoundingClientRect();
      const screenLeft = rect.width > 0 ? (-rect.left / rect.width) * FRAME.w : 0;
      const startX = Math.min(screenLeft, 0) - BEAM.feather - 20;
      const distance = BEAM.endX - startX;
      const duration = Math.min(BEAM.maxMs, Math.max(BEAM.minMs, (distance / BEAM.unitsPerSecond) * 1000));
      const timing: KeyframeAnimationOptions = {
        duration,
        delay: BEAM.delayMs,
        easing: BEAM.easing,
        fill: 'both',
      };
      sweepOn(beamSweep, startX, BEAM.endX, timing);
      sweepOn(beamTipSweep, startX, BEAM.endX, timing);

      const arrive = BEAM.delayMs + duration;
      const speed = (LIGHT.arrivalSlope * distance) / duration;
      const fanStart = arrive - 60;
      const fanMs = Math.min(
        LIGHT.maxFanMs,
        Math.max(LIGHT.minFanMs, (FAN.revealTo - FAN.revealFrom) / speed),
      );
      const fanSpeed = (FAN.revealTo - FAN.revealFrom) / fanMs;
      animateOn(tip, [{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], {
        duration: 900,
        delay: arrive - 60,
        easing: 'ease-out',
        fill: 'forwards',
      });
      animateOn(
        splash,
        [
          { opacity: 0, transform: 'scale(0.35)', filter: 'brightness(2.2)' },
          { opacity: 1, transform: 'scale(1.18)', filter: 'brightness(1.8)', offset: 0.3 },
          { opacity: 1, transform: 'scale(1)', filter: 'brightness(1)' },
        ],
        { duration: 700, delay: arrive - 40, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'both' },
      );
      animateOn(
        fanReveal,
        [{ transform: `translateX(${FAN.revealFrom}px)` }, { transform: `translateX(${FAN.revealTo}px)` }],
        { duration: fanMs, delay: fanStart, easing: 'linear', fill: 'both' },
      );
      const exitAt = fanStart + (LIGHT.faceX - FAN.revealFeather * 0.5 - FAN.revealFrom) / fanSpeed;
      animateOn(lit, [{ opacity: 0 }, { opacity: 1 }], {
        duration: exitAt - fanStart + 300,
        delay: fanStart,
        easing: 'ease-out',
        fill: 'both',
      });
      const blendSpeed = (FAN.blendFrom - (LIGHT.faceX - FAN.blendRamp * 0.5)) / (exitAt - fanStart);
      blendLayers.forEach((layer) => {
        animateOn(
          layer,
          [{ transform: `translateX(${FAN.blendFrom}px)` }, { transform: `translateX(${FAN.blendTo}px)` }],
          {
            duration: (FAN.blendFrom - FAN.blendTo) / blendSpeed,
            delay: fanStart,
            easing: 'linear',
            fill: 'both',
          },
        );
      });

      const topReached = fanStart + (exitTop.x - FAN.revealFeather * 0.5 - FAN.revealFrom) / fanSpeed;
      const rainbowAt = topReached - (topAlong - RAINBOW.feather * 0.5 - rainbowStart) / fanSpeed;
      const revealMs = (rainbowEnd - rainbowStart) / fanSpeed;
      const revealTiming: KeyframeAnimationOptions = {
        duration: revealMs,
        delay: rainbowAt,
        easing: 'linear',
        fill: 'both',
      };
      sweepOn(rainbowSweep, rainbowStart, rainbowEnd, revealTiming);
      sweepOn(rainbowTipSweep, rainbowStart, rainbowEnd, revealTiming);
      animateOn(spillWhite, [{ opacity: 0 }, { opacity: 1 }], {
        duration: arrive - BEAM.delayMs + DEPTH.spillFadeMs,
        delay: BEAM.delayMs,
        easing: 'ease-in',
        fill: 'both',
      });
      animateOn(spillSpectrum, [{ opacity: 0 }, { opacity: 1 }], {
        duration: revealMs + DEPTH.spillFadeMs,
        delay: rainbowAt,
        easing: 'ease-in-out',
        fill: 'both',
      });
      animateOn(
        rainbowTip,
        [{ opacity: 1 }, { opacity: 1, offset: RAINBOW.tipFadeShare }, { opacity: 0 }],
        { duration: revealMs * 1.35, delay: rainbowAt, easing: 'linear', fill: 'both' },
      );
    };

    Promise.all([beamSrc, fanSrc, prismSrc, prismLitSrc, neonSrc, spillWhiteSrc, spillSpectrumSrc, splashSrc, rainbowSrc, sceneSrc].map(preloadImage)).then(() => {
      if (cancelled) return;
      if (document.visibilityState === 'visible') {
        play();
        return;
      }
      const onVisible = () => {
        if (document.visibilityState !== 'visible') return;
        document.removeEventListener('visibilitychange', onVisible);
        play();
      };
      document.addEventListener('visibilitychange', onVisible);
      stopWaiting = () => document.removeEventListener('visibilitychange', onVisible);
    });

    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      stopWaiting();
      running.forEach((animation) => animation.cancel());
    };
  }, [beamSrc, fanSrc, prismSrc, prismLitSrc, neonSrc, spillWhiteSrc, spillSpectrumSrc, splashSrc, rainbowSrc, sceneSrc]);

  const fanFeatherId = `${uid}-fanfeather`;
  const fanRevealId = `${uid}-fanreveal`;
  const whiteRampId = `${uid}-whiteramp`;
  const colorRampId = `${uid}-colorramp`;
  const whiteMaskId = `${uid}-whitemask`;
  const colorMaskId = `${uid}-colormask`;
  const whitenId = `${uid}-whiten`;
  const frameBox = (box: { x: number; y: number; w: number; h: number }) => ({
    x: box.x,
    y: box.y,
    width: box.w,
    height: box.h,
  });
  const glassClipId = `${uid}-glassclip`;
  const glassFilterId = `${uid}-glassfilter`;
  const wallClipId = `${uid}-wallclip`;
  const capClipId = `${uid}-capclip`;
  const contactBlurId = `${uid}-contactblur`;
  const contactMaskId = `${uid}-contactmask`;
  const sceneEdge = `linear-gradient(to right, transparent, #000 ${GLASS.edgeFade}, #000 calc(100% - ${GLASS.edgeFade}), transparent), linear-gradient(to bottom, transparent, #000 ${GLASS.edgeFade}, #000 calc(100% - ${GLASS.edgeFade}), transparent)`;
  const fanMaskBox = { x: FAN_BOX.x, y: FAN_BOX.y, width: FAN_BOX.w, height: FAN_BOX.h };
  const beamBox = { x: BEAM_BOX.x, y: 0, w: BEAM_BOX.w, h: FRAME.h };
  const fanImage = { href: fanSrc, x: FAN_BOX.x, y: FAN_BOX.y, width: FAN_BOX.w, height: FAN_BOX.h };
  const splashOrigin = `${pct(ENTRY.x - SPLASH_BOX.x, SPLASH_BOX.w)} ${pct(ENTRY.y - SPLASH_BOX.y, SPLASH_BOX.h)}`;

  return (
    <section
      ref={sectionRef}
      className={`relative isolate h-[100svh] min-h-[560px] w-full overflow-hidden bg-[#0B0C15] ${className}`}
    >
      <img
        src={backdropSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
        style={{ ...FILL, transform: 'translateZ(0)' }}
      />
      <div
        ref={stageRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 select-none"
        style={{
          height: `min(100svh, ${(FRAME.h / FRAME.w) * 100}vw)`,
          aspectRatio: `${FRAME.w} / ${FRAME.h}`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <img
          src={sceneSrc}
          alt=""
          draggable={false}
          decoding="async"
          className="absolute inset-0 block h-full w-full object-cover"
          style={{
            ...FILL,
            maskImage: sceneEdge,
            WebkitMaskImage: sceneEdge,
            willChange: 'transform',
            maskComposite: 'intersect',
            WebkitMaskComposite: 'source-in',
          }}
        />
        <svg
          className="absolute inset-0 block h-full w-full overflow-visible"
          style={{ ...FILL, opacity: DEPTH.contactOpacity }}
          viewBox={`0 0 ${FRAME.w} ${FRAME.h}`}
          focusable="false"
        >
          <defs>
            <filter id={contactBlurId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={DEPTH.contactBlur} />
            </filter>
            <mask id={contactMaskId} maskUnits="userSpaceOnUse" x={0} y={0} width={FRAME.w} height={FRAME.h}>
              <rect width={FRAME.w} height={FRAME.h} fill="#fff" />
              <polygon points={PRISM_OUTLINE} fill="#000" />
            </mask>
          </defs>
          <g mask={`url(#${contactMaskId})`}>
            <polygon
              points={PRISM_OUTLINE}
              fill="none"
              stroke="#02030a"
              strokeWidth={DEPTH.contactWidth}
              strokeLinejoin="round"
              filter={`url(#${contactBlurId})`}
            />
          </g>
        </svg>
        <svg
          className="absolute inset-0 block h-full w-full overflow-visible"
          style={{ ...FILL, willChange: 'transform' }}
          viewBox={`0 0 ${FRAME.w} ${FRAME.h}`}
          focusable="false"
        >
          <defs>
            <clipPath id={glassClipId}>
              <polygon points={PRISM_OUTLINE} />
            </clipPath>
            <clipPath id={wallClipId}>
              <path d={`M${PRISM_OUTLINE}Z M${PRISM_FAR_CAP}Z`} clipRule="evenodd" />
            </clipPath>
            <clipPath id={capClipId}>
              <polygon points={PRISM_FAR_CAP} />
            </clipPath>
            <filter
              id={glassFilterId}
              filterUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
              {...frameBox(PRISM_BOX)}
            >
              <feColorMatrix in="SourceGraphic" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="red" />
              <feOffset in="red" dy={GLASS.fringe} result="redShift" />
              <feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="green" />
              <feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="blue" />
              <feOffset in="blue" dy={-GLASS.fringe} result="blueShift" />
              <feBlend in="redShift" in2="green" mode="screen" result="redGreen" />
              <feBlend in="redGreen" in2="blueShift" mode="screen" />
            </filter>
          </defs>
          <g clipPath={`url(#${glassClipId})`}>
            <g clipPath={`url(#${capClipId})`}>
              <image
                href={sceneSrc}
                x={0}
                y={0}
                width={FRAME.w}
                height={FRAME.h}
                preserveAspectRatio="xMidYMid slice"
              />
            </g>
            <g clipPath={`url(#${wallClipId})`}>
              <g filter={`url(#${glassFilterId})`}>
                <image
                  href={sceneSrc}
                  x={0}
                  y={0}
                  width={FRAME.w}
                  height={FRAME.h}
                  preserveAspectRatio="xMidYMid slice"
                  transform={`translate(${PRISM_CENTER.x} ${PRISM_CENTER.y}) scale(${GLASS.wallMagnify}) translate(${-PRISM_CENTER.x} ${-PRISM_CENTER.y - GLASS.wallShift})`}
                />
              </g>
            </g>
          </g>
        </svg>
        <div
          ref={neonRef}
          className="absolute left-0 top-0"
          style={{
            width: '300%',
            height: '300%',
            transform: 'translate(-33.3333%, -33.3333%)',
            willChange: 'transform',
            mixBlendMode: 'screen',
            maskImage: NEON_MASK,
            WebkitMaskImage: NEON_MASK,
            ...LIGHT_AT_CENTRE,
          }}
        >
          <div
            ref={neonInnerRef}
            className="absolute left-0 top-0"
            style={{ width: '33.3333%', height: '33.3333%', transform: 'translate(100%, 100%)', willChange: 'transform' }}
          >
            <img src={neonSrc} alt="" draggable={false} decoding="async" className="absolute block" style={placed(NEON_BOX)} />
          </div>
        </div>
        <img
          ref={spillWhiteRef}
          src={spillWhiteSrc}
          alt=""
          draggable={false}
          decoding="async"
          className="absolute block"
          style={{ ...placed(SPILL_WHITE_BOX), opacity: 0, mixBlendMode: 'screen' }}
        />
        <img
          ref={spillSpectrumRef}
          src={spillSpectrumSrc}
          alt=""
          draggable={false}
          decoding="async"
          className="absolute block"
          style={{ ...placed(SPILL_SPECTRUM_BOX), opacity: 0, mixBlendMode: 'screen' }}
        />
        <div className="absolute inset-0" style={{ mixBlendMode: 'screen', isolation: 'isolate' }}>
          <SweepRail
            origin={{ x: 0, y: FRAME.h / 2 }}
            angle={0}
            span={BEAM_SPAN}
            head={BEAM.feather}
            thickness={FRAME.h}
            mask={revealMask(BEAM_SPAN, BEAM.feather)}
            windowRef={beamWindowRef}
            innerRef={beamInnerRef}
          >
            <img src={beamSrc} alt="" draggable={false} decoding="async" className="absolute block" style={placed(beamBox)} />
          </SweepRail>
          <SweepRail
            origin={{ x: 0, y: FRAME.h / 2 }}
            angle={0}
            span={BEAM_TIP_SPAN}
            head={BEAM.feather}
            thickness={FRAME.h}
            mask={tipMask(BEAM.tipLength, BEAM.feather, 0.85)}
            windowRef={beamTipWindowRef}
            innerRef={beamTipInnerRef}
            railRef={tipRef}
            railStyle={{ mixBlendMode: 'plus-lighter' }}
          >
            <img src={beamSrc} alt="" draggable={false} decoding="async" className="absolute block" style={placed(beamBox)} />
          </SweepRail>
        </div>
        <svg
          className="absolute inset-0 block h-full w-full overflow-visible"
          style={{ ...FILL, willChange: 'transform' }}
          viewBox={`0 0 ${FRAME.w} ${FRAME.h}`}
          focusable="false"
        >
          <image href={prismSrc} {...frameBox(PRISM_ART_BOX)} />
        </svg>
        <img
          ref={litRef}
          src={prismLitSrc}
          alt=""
          draggable={false}
          decoding="async"
          className="absolute block"
          style={{ ...placed(PRISM_ART_BOX), opacity: 0, mixBlendMode: 'screen' }}
        />
        <svg
          className="absolute inset-0 block h-full w-full overflow-visible"
          style={{ ...FILL, willChange: 'transform' }}
          viewBox={`0 0 ${FRAME.w} ${FRAME.h}`}
          focusable="false"
        >
          <defs>
            <linearGradient id={fanFeatherId} gradientUnits="userSpaceOnUse" x1={0} x2={FAN.revealFeather} y1={0} y2={0}>
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={whiteRampId} gradientUnits="userSpaceOnUse" x1={0} x2={FAN.blendRamp} y1={0} y2={0}>
              <stop offset="0" stopColor="#fff" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.5" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={colorRampId} gradientUnits="userSpaceOnUse" x1={0} x2={FAN.blendRamp} y1={0} y2={0}>
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.5" />
              <stop offset="1" stopColor="#fff" />
            </linearGradient>
            <mask id={fanRevealId} maskUnits="userSpaceOnUse" {...fanMaskBox}>
              <g ref={fanRevealRef} style={{ transform: `translateX(${HIDDEN_X}px)` }}>
                <rect
                  x={-6000}
                  y={FAN_BOX.y}
                  width={6000 + FAN.revealFeather}
                  height={FAN_BOX.h}
                  fill={`url(#${fanFeatherId})`}
                />
              </g>
            </mask>
            <mask id={whiteMaskId} maskUnits="userSpaceOnUse" {...fanMaskBox}>
              <g ref={whiteBlendRef} style={{ transform: `translateX(${FAN.blendFrom}px)` }}>
                <rect x={-6000} y={FAN_BOX.y} width={12000} height={FAN_BOX.h} fill={`url(#${whiteRampId})`} />
              </g>
            </mask>
            <mask id={colorMaskId} maskUnits="userSpaceOnUse" {...fanMaskBox}>
              <g ref={colorBlendRef} style={{ transform: `translateX(${FAN.blendFrom}px)` }}>
                <rect x={-6000} y={FAN_BOX.y} width={12000} height={FAN_BOX.h} fill={`url(#${colorRampId})`} />
              </g>
            </mask>
            <filter id={whitenId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feColorMatrix
                type="matrix"
                values="0.39 0.71 0.2 0 0.04  0.39 0.71 0.2 0 0.06  0.39 0.71 0.2 0 0.1  0 0 0 1 0"
              />
            </filter>
          </defs>
          <g mask={`url(#${fanRevealId})`}>
            <g mask={`url(#${whiteMaskId})`}>
              <image {...fanImage} filter={`url(#${whitenId})`} />
            </g>
            <g mask={`url(#${colorMaskId})`}>
              <image {...fanImage} />
            </g>
          </g>
        </svg>
        <img
          ref={splashRef}
          src={splashSrc}
          alt=""
          draggable={false}
          decoding="async"
          className="absolute block"
          style={{ ...placed(SPLASH_BOX), opacity: 0, transformOrigin: splashOrigin }}
        />
        <div className="absolute inset-0" style={{ mixBlendMode: 'screen', isolation: 'isolate' }}>
          <SweepRail
            origin={APERTURE}
            angle={AXIS_DEG}
            span={RAINBOW_SPAN}
            head={RAINBOW.feather}
            thickness={RAINBOW_THICKNESS}
            mask={revealMask(RAINBOW_SPAN, RAINBOW.feather)}
            windowRef={rainbowWindowRef}
            innerRef={rainbowInnerRef}
          >
            <img src={rainbowSrc} alt="" draggable={false} decoding="async" className="absolute block" style={placed(RAINBOW_BOX)} />
          </SweepRail>
          <SweepRail
            origin={APERTURE}
            angle={AXIS_DEG}
            span={RAINBOW_TIP_SPAN}
            head={RAINBOW.feather}
            thickness={RAINBOW_THICKNESS}
            mask={tipMask(RAINBOW.tipLength, RAINBOW.feather, 0.8)}
            windowRef={rainbowTipWindowRef}
            innerRef={rainbowTipInnerRef}
            railRef={rainbowTipRef}
            railStyle={{ mixBlendMode: 'plus-lighter' }}
          >
            <img src={rainbowSrc} alt="" draggable={false} decoding="async" className="absolute block" style={placed(RAINBOW_BOX)} />
          </SweepRail>
        </div>
      </div>
      <div
        ref={lampRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0"
        style={{
          width: '200%',
          height: '200%',
          transform: 'translate(-25%, -25%)',
          willChange: 'transform',
          ...LIGHT_AT_CENTRE,
          backdropFilter: LAMP_FILTER,
          WebkitBackdropFilter: LAMP_FILTER,
          maskImage: LAMP_MASK,
          WebkitMaskImage: LAMP_MASK,
          maskComposite: 'intersect',
          WebkitMaskComposite: 'source-in',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2"
        style={{
          height: `min(100svh, ${(FRAME.h / FRAME.w) * 100}vw)`,
          aspectRatio: `${FRAME.w} / ${FRAME.h}`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        {MOTES.map((mote) => (
          <div
            key={`${mote.x}-${mote.y}`}
            className="absolute"
            style={{
              ...placed({ x: mote.x - mote.r, y: mote.y - mote.r, w: mote.r * 2, h: mote.r * 2 }),
              borderRadius: '50%',
              background: MOTE_FILL(mote.opacity * 0.55),
            }}
          />
        ))}
      </div>
      <h1 className="sr-only">{title}</h1>
      <div className="relative z-10 h-full">{children}</div>
    </section>
  );
}
