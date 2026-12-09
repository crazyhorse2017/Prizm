import { useEffect, useId, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';

type PrismHeroProps = {
  children?: ReactNode;
  className?: string;
  prismSrc?: string;
  beamSrc?: string;
  splashSrc?: string;
  fanSrc?: string;
  holeSrc?: string;
  holeMaskSrc?: string;
  dustSrc?: string;
  rainbowSrc?: string;
  backdropSrc?: string;
  sceneSrc?: string;
  title?: string;
  shardSrcs?: readonly [string, string, string, string];
};

type Vec = { x: number; y: number };

type Shard = {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  rotate: number;
  scale: number;
  opacity: number;
  delay: number;
  target: Vec;
  spin: number;
  endScale: number;
  flightMs: number;
  drift: Vec;
  driftSpin: number;
};

const FRAME = { w: 1344, h: 756 } as const;
const BEAM_BOX = { x: -1200, w: 1880 } as const;
const PRISM_BOX = { x: 500, y: 222, w: 346, h: 298 } as const;
const SPLASH_BOX = { x: 558, y: 326, w: 86, h: 80 } as const;
const FAN_BOX = { x: 567, y: 300, w: 209, h: 120 } as const;
const ENTRY = { x: 607, y: 350 } as const;
const HOLE = { x: 748, y: 378 } as const;
const HOLE_ART_BOX = { x: 668, y: 298, w: 160, h: 160 } as const;
const HOLE_MASK_BOX = { x: 708, y: 338, w: 80, h: 80 } as const;
const DUST_BOX = { x: 638, y: 268, w: 220, h: 220 } as const;
const DUST_BACK_TURN = 150;
const RAINBOW_BOX = { x: 697, y: 316, w: 951, h: 549 } as const;
const PRISM_OUTLINE = '672,226 504,516 842,516';
const PRISM_CENTER = { x: 672, y: 419 } as const;
const PRISM_CORNERS = PRISM_OUTLINE.split(' ').map((pair) => {
  const [x, y] = pair.split(',').map(Number);
  return { x, y };
});
const PRISM_FACES = PRISM_CORNERS.map((corner, index) => {
  const next = PRISM_CORNERS[(index + 1) % PRISM_CORNERS.length];
  const middle = {
    x: PRISM_CORNERS.reduce((total, point) => total + point.x, 0) / PRISM_CORNERS.length,
    y: PRISM_CORNERS.reduce((total, point) => total + point.y, 0) / PRISM_CORNERS.length,
  };
  const length = Math.hypot(next.x - corner.x, next.y - corner.y);
  let nx = (next.y - corner.y) / length;
  let ny = -(next.x - corner.x) / length;
  if ((middle.x - corner.x) * nx + (middle.y - corner.y) * ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  return { x: corner.x, y: corner.y, nx, ny };
});
const PRISM_BOUNDS = {
  left: Math.min(...PRISM_CORNERS.map((point) => point.x)),
  right: Math.max(...PRISM_CORNERS.map((point) => point.x)),
  top: Math.min(...PRISM_CORNERS.map((point) => point.y)),
  bottom: Math.max(...PRISM_CORNERS.map((point) => point.y)),
};
const GLASS = {
  lift: 14,
  magnify: 1.06,
  fringe: 1.4,
  ripple: 7,
  rippleFrequency: '0.011 0.028',
  edgeFade: '12%',
} as const;
const SHARD_SHAPES = [
  { w: 113, h: 31 },
  { w: 107, h: 47 },
  { w: 99, h: 37 },
  { w: 93, h: 19 },
] as const;
const ASSET_ROOT = '/prizm-hero';
const DEFAULT_SHARDS = [
  `${ASSET_ROOT}/shard-1.svg`,
  `${ASSET_ROOT}/shard-2.svg`,
  `${ASSET_ROOT}/shard-3.svg`,
  `${ASSET_ROOT}/shard-4.svg`,
] as const;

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

const BURST = {
  holeMs: 280,
  rimLagMs: 30,
  rimMs: 460,
  dustMs: 1700,
  dustBackMs: 2400,
  dustReach: 2,
  dustBackReach: 2.8,
  shardLagMs: 80,
  shardStaggerMs: 200,
  shardMs: 480,
  shardEase: [0.2, 0.75, 0.3, 1],
  count: 583,
  minLength: 5,
  maxLength: 16,
  spread: 74,
  outward: { x: 0.866, y: -0.499 },
} as const;

const RAINBOW = {
  inset: 11,
  halfAperture: 36,
  length: 1000,
  feather: 90,
  tipLength: 150,
  tipFadeShare: 0.75,
} as const;

const LIGHT = {
  arrivalSlope: 0.5,
  minFanMs: 450,
  maxFanMs: 1100,
  faceX: 752,
} as const;

const SCATTER = {
  minReach: 40,
  maxReach: 720,
  spread: 1.3,
  steer: 0.95,
  jetShare: 0.22,
  jetCount: [3, 6],
  jetSigma: [0.05, 0.14],
  exitShare: 0.05,
  reachJitter: 0.12,
  evenAttempts: 12,
  originPull: 0.15,
  referenceLength: 10,
  margin: 24,
  exitOvershoot: { x: 720, y: 180 },
  flightMs: 2300,
  flightJitterMs: 250,
  spinPerUnit: 1.1,
  ease: [0.25, 0.55, 0.3, 1],
  kickAfter: 0.35,
  driftMs: 90000,
  driftSpeed: 2.4,
  driftSpin: 6,
  minGrowth: 2,
  maxGrowth: 3.2,
} as const;

const PUSH = {
  radius: 64,
  speedRadius: 0.4,
  drag: 0.34,
  shove: 0.42,
  grip: 0.9,
  maxSpeed: 1200,
  minStrokeMs: 4,
  spin: 180,
  stiffness: 7,
  damping: 0.95,
  maxOffset: 260,
  maxTurn: 180,
  maxShardSpeed: 520,
  maxSpinSpeed: 360,
  stepMs: 8,
  maxFrameMs: 34,
  restOffset: 0.06,
  restSpeed: 0.8,
  trail: 96,
  solidAfterMs: 260,
  bodyLength: 0.82,
  bodyWidth: 0.8,
  minBody: 1.2,
  cell: 56,
  maxCorrection: 1.4,
  contactSpin: 0.25,
  contactFriction: 0.3,
} as const;

const PRISM_TRIANGLE = {
  apex: { x: 672, y: 226 },
  left: { x: 504, y: 516 },
  right: { x: 842, y: 516 },
} as const;
const INCIDENT = { x: 1, y: -0.2336 } as const;
const N_BK7 = [
  [1.03961212, 0.00600069867],
  [0.231792344, 0.0200179144],
  [1.01046945, 103.560653],
] as const;
const WAVELENGTH_UM = { red: 0.7, violet: 0.4 } as const;

const HIDDEN_X = -4000;

const SPRITE = {
  levels: [256, 112, 48],
  padding: 7,
  glowBlur: 3.2,
  glowColor: 'rgba(217, 230, 255, 0.55)',
  lift: 0.6,
  sheen: 'rgba(232, 238, 255, 0.12)',
} as const;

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
  return Math.sqrt(1 + N_BK7.reduce((sum, [b, c]) => sum + (b * l2) / (l2 - c), 0));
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
  add(PRISM_TRIANGLE.apex, mul(RIGHT_FACE, dot(sub(HOLE, PRISM_TRIANGLE.apex), RIGHT_FACE))),
  mul(RIGHT_NORMAL, RAINBOW.inset),
);

function cubicBezierEase([x1, y1, x2, y2]: readonly [number, number, number, number]) {
  const axis = (t: number, a: number, b: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x: number) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 30; i += 1) {
      const mid = (lo + hi) / 2;
      if (axis(mid, x1, x2) < x) lo = mid;
      else hi = mid;
    }
    return axis((lo + hi) / 2, y1, y2);
  };
}

function seed() {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    return crypto.getRandomValues(new Uint32Array(1))[0];
  }
  return Math.floor(Math.random() * 4294967296);
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Bounds = { left: number; top: number; right: number; bottom: number };

function buildShards(random: () => number, bounds: Bounds): Shard[] {
  const outwardAngle = Math.atan2(BURST.outward.y, BURST.outward.x);
  const gauss = () => (random() + random() + random() - 1.5) / 1.5;
  const cluster = Array.from({ length: BURST.count }, (_, index) => {
    const shape = index % SHARD_SHAPES.length;
    const angle = random() < 0.85 ? outwardAngle + gauss() * 1.5 : random() * Math.PI * 2;
    const distance = 4 + BURST.spread * Math.pow(random(), 1.35);
    const x = HOLE.x + Math.cos(angle) * distance;
    const y = HOLE.y + Math.sin(angle) * distance;
    const length = BURST.minLength + (BURST.maxLength - BURST.minLength) * Math.pow(random(), 1.6);
    const reach = distance / (BURST.spread + 4);
    return {
      x,
      y,
      fromX: HOLE.x + (x - HOLE.x) * 0.3,
      fromY: HOLE.y + (y - HOLE.y) * 0.3,
      rotate: (angle * 180) / Math.PI + (random() - 0.5) * 80 + (random() < 0.5 ? 180 : 0),
      scale: length / SHARD_SHAPES[shape].w,
      opacity: 0.85 + random() * 0.15,
      delay: reach * BURST.shardStaggerMs + random() * 70,
    };
  });
  const normal = () => {
    let u = 0;
    while (u === 0) u = random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
  };
  const between = ([low, high]: readonly [number, number]) => low + random() * (high - low);
  const normalAngle = Math.atan2(RIGHT_NORMAL.y, RIGHT_NORMAL.x);
  const axisAngle = Math.atan2(AXIS.y, AXIS.x);
  const turn = Math.atan2(Math.sin(axisAngle - normalAngle), Math.cos(axisAngle - normalAngle));
  const centerAngle = normalAngle + turn * SCATTER.steer;
  const jets = Array.from({ length: Math.round(between(SCATTER.jetCount)) }, () => ({
    offset: (random() * 2 - 1) * SCATTER.spread * 0.8,
    sigma: between(SCATTER.jetSigma),
  }));
  const edgeDistance = (from: Vec, heading: Vec) => {
    const toSide =
      heading.x > 0 ? (bounds.right - from.x) / heading.x : heading.x < 0 ? (bounds.left - from.x) / heading.x : Infinity;
    const toEnd =
      heading.y > 0 ? (bounds.bottom - from.y) / heading.y : heading.y < 0 ? (bounds.top - from.y) / heading.y : Infinity;
    return { toEdge: Math.min(toSide, toEnd), sideFirst: toSide < toEnd };
  };
  const launches = cluster.map((shard, index) => {
    const jet = random() < SCATTER.jetShare ? jets[Math.floor(random() * jets.length)] : null;
    const fromHole = sub(shard, HOLE);
    const aim = (offset: number) => {
      const impulse = { x: Math.cos(centerAngle + offset), y: Math.sin(centerAngle + offset) };
      const radial = Math.hypot(fromHole.x, fromHole.y) > 0 ? normalize(fromHole) : impulse;
      return normalize(add(mul(impulse, 1 - SCATTER.originPull), mul(radial, SCATTER.originPull)));
    };
    let heading = aim(jet ? jet.offset + normal() * jet.sigma : (random() * 2 - 1) * SCATTER.spread);
    for (let attempt = 0; !jet && attempt < SCATTER.evenAttempts; attempt += 1) {
      const room = Math.min(SCATTER.maxReach, edgeDistance(shard, heading).toEdge) / SCATTER.maxReach;
      if (random() < room * room) break;
      heading = aim((random() * 2 - 1) * SCATTER.spread);
    }
    const { toEdge, sideFirst } = edgeDistance(shard, heading);
    if (random() < SCATTER.exitShare) {
      return { heading, reach: toEdge + (sideFirst ? SCATTER.exitOvershoot.x : SCATTER.exitOvershoot.y) };
    }
    const outer = Math.max(SCATTER.minReach, Math.min(SCATTER.maxReach, toEdge - SCATTER.margin));
    const length = shard.scale * SHARD_SHAPES[index % SHARD_SHAPES.length].w;
    const lightness = Math.min(1, Math.sqrt(SCATTER.referenceLength / length));
    const area = Math.sqrt(SCATTER.minReach ** 2 + random() * (outer ** 2 - SCATTER.minReach ** 2));
    const jitter = 1 + (random() * 2 - 1) * SCATTER.reachJitter;
    return { heading, reach: Math.min(outer, area * jitter * (0.85 + 0.15 * lightness)) };
  });
  return cluster.map((shard, index) => {
    const { heading, reach } = launches[index];
    const spinSign = random() < 0.5 ? -1 : 1;
    const length = shard.scale * SHARD_SHAPES[index % SHARD_SHAPES.length].w;
    const spinRate = (0.6 + random() * 0.8) * Math.sqrt(SCATTER.referenceLength / length);
    return {
      ...shard,
      target: add(shard, mul(heading, reach)),
      spin: spinSign * reach * SCATTER.spinPerUnit * spinRate,
      endScale: shard.scale * (SCATTER.minGrowth + random() * (SCATTER.maxGrowth - SCATTER.minGrowth)),
      flightMs: SCATTER.flightMs + (random() - 0.5) * 2 * SCATTER.flightJitterMs,
      drift: mul(heading, ((SCATTER.driftSpeed * Math.min(reach, SCATTER.maxReach)) / SCATTER.maxReach) * (SCATTER.driftMs / 1000)),
      driftSpin: spinSign * SCATTER.driftSpin * spinRate * (SCATTER.driftMs / 1000),
    };
  });
}

type Sprite = { canvas: HTMLCanvasElement; pixels: number };

function bakeSprites(image: HTMLImageElement, shape: { w: number; h: number }): Sprite[] {
  return SPRITE.levels.map((pixels) => {
    const unit = pixels / shape.w;
    const width = Math.ceil((shape.w + SPRITE.padding * 2) * unit);
    const height = Math.ceil((shape.h + SPRITE.padding * 2) * unit);
    const base = document.createElement('canvas');
    base.width = width;
    base.height = height;
    const baseContext = base.getContext('2d');
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!baseContext || !context) return { canvas, pixels };
    const inset = SPRITE.padding * unit;
    baseContext.drawImage(image, inset, inset, shape.w * unit, shape.h * unit);
    baseContext.globalCompositeOperation = 'lighter';
    baseContext.globalAlpha = SPRITE.lift;
    baseContext.drawImage(image, inset, inset, shape.w * unit, shape.h * unit);
    baseContext.globalAlpha = 1;
    baseContext.globalCompositeOperation = 'source-atop';
    baseContext.fillStyle = SPRITE.sheen;
    baseContext.fillRect(0, 0, width, height);
    context.shadowColor = SPRITE.glowColor;
    context.shadowBlur = SPRITE.glowBlur * unit;
    context.drawImage(base, 0, 0);
    return { canvas, pixels };
  });
}

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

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

function placed(box: { x: number; y: number; w: number; h: number }) {
  return {
    ...UNCLAMPED,
    left: pct(box.x, FRAME.w),
    top: pct(box.y, FRAME.h),
    width: pct(box.w, FRAME.w),
    height: pct(box.h, FRAME.h),
  };
}

export default function PrismHero({
  children,
  className = '',
  prismSrc = `${ASSET_ROOT}/prism.svg`,
  beamSrc = `${ASSET_ROOT}/beam.svg`,
  splashSrc = `${ASSET_ROOT}/splash.svg`,
  fanSrc = `${ASSET_ROOT}/fan.svg`,
  holeSrc = `${ASSET_ROOT}/hole.svg`,
  holeMaskSrc = `${ASSET_ROOT}/hole-mask.svg`,
  dustSrc = `${ASSET_ROOT}/dust.svg`,
  rainbowSrc = `${ASSET_ROOT}/rainbow.svg`,
  backdropSrc = `${ASSET_ROOT}/galaxy.svg`,
  sceneSrc = `${ASSET_ROOT}/prizm-studios.png`,
  title = 'Prizm Studios',
  shardSrcs = DEFAULT_SHARDS,
}: PrismHeroProps) {
  const uid = `prism${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const stageRef = useRef<HTMLDivElement>(null);
  const beamWindowRef = useRef<HTMLDivElement>(null);
  const beamInnerRef = useRef<HTMLDivElement>(null);
  const beamTipWindowRef = useRef<HTMLDivElement>(null);
  const beamTipInnerRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const splashRef = useRef<HTMLImageElement>(null);
  const shardKey = shardSrcs.join('\n');
  const fanRevealRef = useRef<SVGGElement>(null);
  const whiteBlendRef = useRef<SVGGElement>(null);
  const colorBlendRef = useRef<SVGGElement>(null);
  const holeCutRef = useRef<SVGGElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const rimRef = useRef<HTMLImageElement>(null);
  const dustRef = useRef<HTMLImageElement>(null);
  const dustBackRef = useRef<HTMLImageElement>(null);
  const shardCanvasRef = useRef<HTMLCanvasElement>(null);
  const rainbowWindowRef = useRef<HTMLDivElement>(null);
  const rainbowInnerRef = useRef<HTMLDivElement>(null);
  const rainbowTipWindowRef = useRef<HTMLDivElement>(null);
  const rainbowTipInnerRef = useRef<HTMLDivElement>(null);
  const rainbowTipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const beamWindow = beamWindowRef.current;
    const beamInner = beamInnerRef.current;
    const beamTipWindow = beamTipWindowRef.current;
    const beamTipInner = beamTipInnerRef.current;
    const tip = tipRef.current;
    const splash = splashRef.current;
    const fanReveal = fanRevealRef.current;
    const whiteBlend = whiteBlendRef.current;
    const colorBlend = colorBlendRef.current;
    const holeCut = holeCutRef.current;
    const rim = rimRef.current;
    const dust = dustRef.current;
    const dustBack = dustBackRef.current;
    const shardCanvas = shardCanvasRef.current;
    const shardContext = shardCanvas?.getContext('2d');
    const rainbowWindow = rainbowWindowRef.current;
    const rainbowInner = rainbowInnerRef.current;
    const rainbowTipWindow = rainbowTipWindowRef.current;
    const rainbowTipInner = rainbowTipInnerRef.current;
    const rainbowTip = rainbowTipRef.current;
    if (
      !section ||
      !stage ||
      !beamWindow ||
      !beamInner ||
      !beamTipWindow ||
      !beamTipInner ||
      !tip ||
      !splash ||
      !fanReveal ||
      !whiteBlend ||
      !colorBlend ||
      !holeCut ||
      !rim ||
      !dust ||
      !dustBack ||
      !shardCanvas ||
      !shardContext ||
      !rainbowWindow ||
      !rainbowInner ||
      !rainbowTipWindow ||
      !rainbowTipInner ||
      !rainbowTip
    ) {
      return;
    }
    const blendLayers = [whiteBlend, colorBlend];
    const stageBox = stage.getBoundingClientRect();
    const sectionBox = section.getBoundingClientRect();
    const frameUnit = stageBox.width > 0 ? stageBox.width / FRAME.w : 1;
    const shards = buildShards(mulberry32(seed()), {
      left: (sectionBox.left - stageBox.left) / frameUnit,
      top: (sectionBox.top - stageBox.top) / frameUnit,
      right: (sectionBox.right - stageBox.left) / frameUnit,
      bottom: (sectionBox.bottom - stageBox.top) / frameUnit,
    });
    const shardEase = cubicBezierEase(BURST.shardEase);
    const scatterEase = cubicBezierEase(SCATTER.ease);
    const sprites: Sprite[][] = [];
    const view = { originX: 0, originY: 0, unit: 1, ratio: 1, width: 0, height: 0 };
    let clock: (() => number) | null = null;
    let schedule: { assemble: number; kick: number }[] = [];
    let frame = 0;
    let finished = false;
    let stillTime = Infinity;
    const dirty = { left: 0, top: 0, right: 0, bottom: 0 };
    const offsetX = new Float32Array(shards.length);
    const offsetY = new Float32Array(shards.length);
    const velocityX = new Float32Array(shards.length);
    const velocityY = new Float32Array(shards.length);
    const turn = new Float32Array(shards.length);
    const turnSpeed = new Float32Array(shards.length);
    const anchorX = new Float32Array(shards.length);
    const anchorY = new Float32Array(shards.length);
    const baseTurn = new Float32Array(shards.length);
    const size = new Float32Array(shards.length);
    const alpha = new Float32Array(shards.length);
    const live = new Uint8Array(shards.length);
    const solid = new Uint8Array(shards.length);
    const cellOf = new Int32Array(shards.length);
    const members = new Int32Array(shards.length);
    const bodyX = new Float32Array(shards.length);
    const bodyY = new Float32Array(shards.length);
    const bodyUx = new Float32Array(shards.length);
    const bodyUy = new Float32Array(shards.length);
    const bodyReach = new Float32Array(shards.length);
    const bodyRadius = new Float32Array(shards.length);
    const bodyInertia = new Float32Array(shards.length);
    let cellStart = new Int32Array(1);
    let cellFill = new Int32Array(1);
    const trail: { x: number; y: number; t: number }[] = [];
    const omega = Math.sqrt(PUSH.stiffness);
    const friction = 2 * PUSH.damping * omega;
    let moving = false;
    let lastStep = 0;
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
      fanReveal.style.transform = `translateX(${FAN.revealTo}px)`;
      blendLayers.forEach((layer) => {
        layer.style.transform = `translateX(${FAN.blendTo}px)`;
      });
      holeCut.style.opacity = '1';
      holeCut.style.transform = 'scale(1)';
      rim.style.opacity = '1';
      rim.style.transform = 'scale(1)';
      placeSweep(rainbowSweep, rainbowEnd);
      placeSweep(rainbowTipSweep, HIDDEN_X);
      rainbowTip.style.opacity = '0';
    };

    const measure = () => {
      const sectionBox = section.getBoundingClientRect();
      const stageBox = stage.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      view.ratio = ratio;
      view.width = sectionBox.width;
      view.height = sectionBox.height;
      view.unit = stageBox.width / FRAME.w;
      view.originX = stageBox.left - sectionBox.left;
      view.originY = stageBox.top - sectionBox.top;
      shardCanvas.style.left = `${sectionBox.left - stageBox.left}px`;
      shardCanvas.style.top = `${sectionBox.top - stageBox.top}px`;
      shardCanvas.style.width = `${sectionBox.width}px`;
      shardCanvas.style.height = `${sectionBox.height}px`;
      shardCanvas.width = Math.round(sectionBox.width * ratio);
      shardCanvas.height = Math.round(sectionBox.height * ratio);
      dirty.left = 0;
      dirty.top = 0;
      dirty.right = 0;
      dirty.bottom = 0;
    };

    const shardState = (index: number, time: number) => {
      const shard = shards[index];
      const { assemble, kick } = schedule[index];
      if (time < assemble) return null;
      const a = time < assemble + BURST.shardMs ? shardEase((time - assemble) / BURST.shardMs) : 1;
      const flown = time - kick;
      const f = flown <= 0 ? 0 : flown < shard.flightMs ? scatterEase(flown / shard.flightMs) : 1;
      const d = flown <= shard.flightMs ? 0 : Math.min(1, (flown - shard.flightMs) / SCATTER.driftMs);
      return {
        x: lerp(shard.fromX, shard.x, a) + (shard.target.x - shard.x) * f + shard.drift.x * d,
        y: lerp(shard.fromY, shard.y, a) + (shard.target.y - shard.y) * f + shard.drift.y * d,
        rotate: lerp(shard.rotate - 40, shard.rotate, a) + shard.spin * f + shard.driftSpin * d,
        scale: lerp(shard.scale * 0.45, shard.scale, a) * lerp(1, shard.endScale / shard.scale, f),
        opacity: shard.opacity * a,
      };
    };

    const sample = (time: number) => {
      if (schedule.length !== shards.length) {
        live.fill(0);
        solid.fill(0);
        return;
      }
      for (let index = 0; index < shards.length; index += 1) {
        const state = shardState(index, time);
        if (!state || state.opacity <= 0) {
          live[index] = 0;
          solid[index] = 0;
          continue;
        }
        live[index] = 1;
        solid[index] = time - schedule[index].kick > PUSH.solidAfterMs ? 1 : 0;
        anchorX[index] = state.x;
        anchorY[index] = state.y;
        baseTurn[index] = state.rotate;
        size[index] = state.scale;
        alpha[index] = state.opacity;
      }
    };

    const paint = () => {
      const { ratio, unit } = view;
      shardContext.setTransform(1, 0, 0, 1, 0, 0);
      if (dirty.right > dirty.left && dirty.bottom > dirty.top) {
        shardContext.clearRect(dirty.left, dirty.top, dirty.right - dirty.left, dirty.bottom - dirty.top);
      }
      dirty.left = Infinity;
      dirty.top = Infinity;
      dirty.right = -Infinity;
      dirty.bottom = -Infinity;
      if (sprites.length === 0) return;
      shardContext.imageSmoothingEnabled = true;
      shardContext.imageSmoothingQuality = 'medium';
      const reachX = view.width * ratio;
      const reachY = view.height * ratio;
      for (let index = 0; index < shards.length; index += 1) {
        if (!live[index]) continue;
        const shape = index % SHARD_SHAPES.length;
        const outline = SHARD_SHAPES[shape];
        const scale = size[index] * unit * ratio;
        const x = (view.originX + (anchorX[index] + offsetX[index]) * unit) * ratio;
        const y = (view.originY + (anchorY[index] + offsetY[index]) * unit) * ratio;
        const span = (outline.w + SPRITE.padding * 2) * scale;
        if (x < -span || y < -span || x > reachX + span || y > reachY + span) continue;
        const radius = span * 0.75 + 2;
        dirty.left = Math.min(dirty.left, Math.floor(x - radius));
        dirty.top = Math.min(dirty.top, Math.floor(y - radius));
        dirty.right = Math.max(dirty.right, Math.ceil(x + radius));
        dirty.bottom = Math.max(dirty.bottom, Math.ceil(y + radius));
        const onScreen = outline.w * scale;
        const levels = sprites[shape];
        let sprite = levels[0];
        for (const level of levels) {
          if (level.pixels >= onScreen * 1.25) sprite = level;
        }
        const angle = ((baseTurn[index] + turn[index]) * Math.PI) / 180;
        const cos = Math.cos(angle) * scale;
        const sin = Math.sin(angle) * scale;
        shardContext.globalAlpha = alpha[index];
        shardContext.setTransform(cos, sin, -sin, cos, x, y);
        shardContext.drawImage(
          sprite.canvas,
          -outline.w / 2 - SPRITE.padding,
          -outline.h / 2 - SPRITE.padding,
          outline.w + SPRITE.padding * 2,
          outline.h + SPRITE.padding * 2,
        );
      }
      shardContext.globalAlpha = 1;
    };

    const drawShards = (time: number) => {
      sample(time);
      paint();
    };

    let endTime = Number.NaN;
    const finalTime = () => {
      if (Number.isNaN(endTime)) {
        endTime = Math.max(...shards.map((shard, index) => schedule[index].kick + shard.flightMs + SCATTER.driftMs));
      }
      return endTime;
    };

    const shapeBodies = () => {
      for (let index = 0; index < shards.length; index += 1) {
        if (!solid[index]) continue;
        const shape = SHARD_SHAPES[index % SHARD_SHAPES.length];
        const angle = ((baseTurn[index] + turn[index]) * Math.PI) / 180;
        const reach = shape.w * size[index] * PUSH.bodyLength * 0.5;
        const radius = Math.max(PUSH.minBody, shape.h * size[index] * PUSH.bodyWidth * 0.5);
        bodyX[index] = anchorX[index] + offsetX[index];
        bodyY[index] = anchorY[index] + offsetY[index];
        bodyUx[index] = Math.cos(angle) * reach;
        bodyUy[index] = Math.sin(angle) * reach;
        bodyReach[index] = reach + radius;
        bodyRadius[index] = radius;
        bodyInertia[index] = reach * reach + radius * radius;
      }
    };

    const nudge = (index: number, pushX: number, pushY: number) => {
      offsetX[index] += pushX;
      offsetY[index] += pushY;
      bodyX[index] += pushX;
      bodyY[index] += pushY;
    };

    const impact = (index: number, impulseX: number, impulseY: number, leverX: number, leverY: number) => {
      velocityX[index] += impulseX;
      velocityY[index] += impulseY;
      turnSpeed[index] += (((leverX * impulseY - leverY * impulseX) / bodyInertia[index]) * PUSH.contactSpin * 180) / Math.PI;
    };

    const collideShards = () => {
      const unit = view.unit || 1;
      const left = -view.originX / unit - PUSH.cell;
      const top = -view.originY / unit - PUSH.cell;
      const columns = Math.max(1, Math.ceil(view.width / unit / PUSH.cell) + 2);
      const rows = Math.max(1, Math.ceil(view.height / unit / PUSH.cell) + 2);
      const cells = columns * rows;
      if (cellStart.length < cells + 1) cellStart = new Int32Array(cells + 1);
      if (cellFill.length < cells) cellFill = new Int32Array(cells);
      cellStart.fill(0, 0, cells + 1);
      for (let index = 0; index < shards.length; index += 1) {
        cellOf[index] = -1;
        if (!solid[index]) continue;
        const column = Math.floor((bodyX[index] - left) / PUSH.cell);
        const row = Math.floor((bodyY[index] - top) / PUSH.cell);
        if (column < 0 || row < 0 || column >= columns || row >= rows) continue;
        cellOf[index] = column + row * columns;
        cellStart[cellOf[index] + 1] += 1;
      }
      for (let cell = 0; cell < cells; cell += 1) cellStart[cell + 1] += cellStart[cell];
      cellFill.set(cellStart.subarray(0, cells));
      for (let index = 0; index < shards.length; index += 1) {
        if (cellOf[index] >= 0) members[cellFill[cellOf[index]]++] = index;
      }
      for (let index = 0; index < shards.length; index += 1) {
        const home = cellOf[index];
        if (home < 0) continue;
        const column = home % columns;
        const row = (home - column) / columns;
        for (let dy = -1; dy <= 1; dy += 1) {
          const near = row + dy;
          if (near < 0 || near >= rows) continue;
          for (let dx = -1; dx <= 1; dx += 1) {
            const across = column + dx;
            if (across < 0 || across >= columns) continue;
            const cell = across + near * columns;
            for (let slot = cellStart[cell]; slot < cellStart[cell + 1]; slot += 1) {
              const other = members[slot];
              if (other <= index) continue;
              const gapX = bodyX[index] - bodyX[other];
              const gapY = bodyY[index] - bodyY[other];
              const limit = bodyReach[index] + bodyReach[other];
              if (gapX * gapX + gapY * gapY >= limit * limit) continue;
              const ax = bodyX[index] - bodyUx[index];
              const ay = bodyY[index] - bodyUy[index];
              const bx = bodyX[other] - bodyUx[other];
              const by = bodyY[other] - bodyUy[other];
              const d1x = bodyUx[index] * 2;
              const d1y = bodyUy[index] * 2;
              const d2x = bodyUx[other] * 2;
              const d2y = bodyUy[other] * 2;
              const rx = ax - bx;
              const ry = ay - by;
              const l1 = d1x * d1x + d1y * d1y;
              const l2 = d2x * d2x + d2y * d2y;
              const f = d2x * rx + d2y * ry;
              const c = d1x * rx + d1y * ry;
              const m = d1x * d2x + d1y * d2y;
              const denominator = l1 * l2 - m * m;
              let s = denominator > 1e-6 ? Math.min(1, Math.max(0, (m * f - c * l2) / denominator)) : 0;
              let t = l2 > 1e-6 ? (m * s + f) / l2 : 0;
              if (t < 0) {
                t = 0;
                s = l1 > 1e-6 ? Math.min(1, Math.max(0, -c / l1)) : 0;
              } else if (t > 1) {
                t = 1;
                s = l1 > 1e-6 ? Math.min(1, Math.max(0, (m - c) / l1)) : 0;
              }
              const pax = ax + d1x * s;
              const pay = ay + d1y * s;
              const pbx = bx + d2x * t;
              const pby = by + d2y * t;
              let nx = pax - pbx;
              let ny = pay - pby;
              const contact = bodyRadius[index] + bodyRadius[other];
              const distanceSq = nx * nx + ny * ny;
              if (distanceSq >= contact * contact) continue;
              const distance = Math.sqrt(distanceSq);
              if (distance > 1e-4) {
                nx /= distance;
                ny /= distance;
              } else {
                const fallback = Math.hypot(gapX, gapY);
                nx = fallback > 1e-4 ? gapX / fallback : 1;
                ny = fallback > 1e-4 ? gapY / fallback : 0;
              }
              const depth = Math.min(contact - distance, PUSH.maxCorrection) * 0.5;
              nudge(index, nx * depth, ny * depth);
              nudge(other, -nx * depth, -ny * depth);
              const relativeX = velocityX[index] - velocityX[other];
              const relativeY = velocityY[index] - velocityY[other];
              const closing = relativeX * nx + relativeY * ny;
              if (closing >= 0) continue;
              const slideX = relativeX - closing * nx;
              const slideY = relativeY - closing * ny;
              const impulseX = (-closing * nx - slideX * PUSH.contactFriction) * 0.5;
              const impulseY = (-closing * ny - slideY * PUSH.contactFriction) * 0.5;
              impact(index, impulseX, impulseY, pax - bodyX[index], pay - bodyY[index]);
              impact(other, -impulseX, -impulseY, pbx - bodyX[other], pby - bodyY[other]);
            }
          }
        }
      }
    };

    const collidePrism = () => {
      for (let index = 0; index < shards.length; index += 1) {
        if (!solid[index]) continue;
        const x = bodyX[index];
        const y = bodyY[index];
        const extent = bodyReach[index];
        if (
          x + extent < PRISM_BOUNDS.left ||
          x - extent > PRISM_BOUNDS.right ||
          y + extent < PRISM_BOUNDS.top ||
          y - extent > PRISM_BOUNDS.bottom
        ) {
          continue;
        }
        const radius = bodyRadius[index];
        let deepest = 0;
        let pushX = 0;
        let pushY = 0;
        let leverX = 0;
        let leverY = 0;
        for (let probe = -1; probe <= 1; probe += 0.5) {
          const px = x + bodyUx[index] * probe;
          const py = y + bodyUy[index] * probe;
          let outside = -Infinity;
          let face = PRISM_FACES[0];
          for (const edge of PRISM_FACES) {
            const reach = (px - edge.x) * edge.nx + (py - edge.y) * edge.ny;
            if (reach > outside) {
              outside = reach;
              face = edge;
            }
          }
          const depth = radius - outside;
          if (depth > deepest) {
            deepest = depth;
            pushX = face.nx;
            pushY = face.ny;
            leverX = bodyUx[index] * probe;
            leverY = bodyUy[index] * probe;
          }
        }
        if (deepest <= 0) continue;
        const move = Math.min(deepest, PUSH.maxCorrection * 2);
        nudge(index, pushX * move, pushY * move);
        const closing = velocityX[index] * pushX + velocityY[index] * pushY;
        if (closing >= 0) continue;
        const slideX = velocityX[index] - closing * pushX;
        const slideY = velocityY[index] - closing * pushY;
        impact(
          index,
          -closing * pushX - slideX * PUSH.contactFriction,
          -closing * pushY - slideY * PUSH.contactFriction,
          leverX,
          leverY,
        );
      }
    };

    const strike = (fromX: number, fromY: number, toX: number, toY: number, seconds: number) => {
      const dx = toX - fromX;
      const dy = toY - fromY;
      const length = Math.hypot(dx, dy);
      if (length < 0.01) return;
      const elapsed = Math.max(seconds, PUSH.minStrokeMs / 1000);
      const pace = Math.min(length / elapsed, PUSH.maxSpeed);
      const pushX = (dx / length) * pace;
      const pushY = (dy / length) * pace;
      const radius = PUSH.radius * (1 + (PUSH.speedRadius * pace) / PUSH.maxSpeed);
      const lengthSq = length * length;
      for (let index = 0; index < shards.length; index += 1) {
        if (!live[index]) continue;
        const sx = anchorX[index] + offsetX[index];
        const sy = anchorY[index] + offsetY[index];
        const along = Math.min(1, Math.max(0, ((sx - fromX) * dx + (sy - fromY) * dy) / lengthSq));
        const rx = sx - (fromX + dx * along);
        const ry = sy - (fromY + dy * along);
        const gap = Math.hypot(rx, ry);
        if (gap >= radius) continue;
        const nx = gap > 0.001 ? rx / gap : -dy / length;
        const ny = gap > 0.001 ? ry / gap : dx / length;
        const falloff = 1 - gap / radius;
        const weight = falloff * falloff * PUSH.grip;
        const targetX = pushX * PUSH.drag + nx * pace * PUSH.shove;
        const targetY = pushY * PUSH.drag + ny * pace * PUSH.shove;
        velocityX[index] += (targetX - velocityX[index]) * weight;
        velocityY[index] += (targetY - velocityY[index]) * weight;
        turnSpeed[index] += ((nx * pushY - ny * pushX) / PUSH.maxSpeed) * PUSH.spin * weight;
        moving = true;
      }
    };

    const consumeTrail = () => {
      if (trail.length < 2) return;
      const box = section.getBoundingClientRect();
      const unit = view.unit || 1;
      const toFrameX = (x: number) => (x - box.left - view.originX) / unit;
      const toFrameY = (y: number) => (y - box.top - view.originY) / unit;
      for (let index = 1; index < trail.length; index += 1) {
        const from = trail[index - 1];
        const to = trail[index];
        strike(toFrameX(from.x), toFrameY(from.y), toFrameX(to.x), toFrameY(to.y), (to.t - from.t) / 1000);
      }
      trail.splice(0, trail.length - 1);
    };

    const simulate = (seconds: number) => {
      const steps = Math.max(1, Math.ceil((seconds * 1000) / PUSH.stepMs));
      const step = seconds / steps;
      for (let tick = 0; tick < steps; tick += 1) {
        for (let index = 0; index < shards.length; index += 1) {
          if (!live[index]) {
            offsetX[index] = 0;
            offsetY[index] = 0;
            velocityX[index] = 0;
            velocityY[index] = 0;
            turn[index] = 0;
            turnSpeed[index] = 0;
            continue;
          }
          velocityX[index] += (-PUSH.stiffness * offsetX[index] - friction * velocityX[index]) * step;
          velocityY[index] += (-PUSH.stiffness * offsetY[index] - friction * velocityY[index]) * step;
          turnSpeed[index] += (-PUSH.stiffness * turn[index] - friction * turnSpeed[index]) * step;
          offsetX[index] += velocityX[index] * step;
          offsetY[index] += velocityY[index] * step;
          turn[index] += turnSpeed[index] * step;
        }
        shapeBodies();
        collideShards();
        collidePrism();
        for (let index = 0; index < shards.length; index += 1) {
          if (!live[index]) continue;
          const reach = Math.hypot(offsetX[index], offsetY[index]);
          if (reach > PUSH.maxOffset) {
            offsetX[index] *= PUSH.maxOffset / reach;
            offsetY[index] *= PUSH.maxOffset / reach;
          }
          turn[index] = Math.max(-PUSH.maxTurn, Math.min(PUSH.maxTurn, turn[index]));
          const speed = Math.hypot(velocityX[index], velocityY[index]);
          if (speed > PUSH.maxShardSpeed) {
            velocityX[index] *= PUSH.maxShardSpeed / speed;
            velocityY[index] *= PUSH.maxShardSpeed / speed;
          }
          turnSpeed[index] = Math.max(-PUSH.maxSpinSpeed, Math.min(PUSH.maxSpinSpeed, turnSpeed[index]));
        }
      }
      let awake = false;
      for (let index = 0; index < shards.length; index += 1) {
        if (!live[index]) continue;
        if (Math.hypot(velocityX[index], velocityY[index]) > PUSH.restSpeed || Math.abs(turnSpeed[index]) > PUSH.restSpeed) {
          awake = true;
          continue;
        }
        velocityX[index] = 0;
        velocityY[index] = 0;
        turnSpeed[index] = 0;
        if (Math.abs(offsetX[index]) < PUSH.restOffset && Math.abs(offsetY[index]) < PUSH.restOffset) {
          offsetX[index] = 0;
          offsetY[index] = 0;
        }
        if (Math.abs(turn[index]) < PUSH.restOffset) turn[index] = 0;
      }
      moving = awake;
    };

    const render = (now: number) => {
      frame = 0;
      if (cancelled) return;
      const seconds = lastStep ? Math.min(now - lastStep, PUSH.maxFrameMs) / 1000 : 1 / 60;
      lastStep = now;
      const time = clock ? clock() : Infinity;
      sample(time);
      consumeTrail();
      const choreographed = clock !== null && time < finalTime();
      if (moving || choreographed) simulate(seconds);
      paint();
      if (clock && (moving || choreographed)) {
        frame = requestAnimationFrame(render);
      } else {
        finished = true;
        lastStep = 0;
      }
    };

    const wake = () => {
      if (frame || cancelled || !clock) return;
      frame = requestAnimationFrame(render);
    };

    const resize = new ResizeObserver(() => {
      measure();
      if (finished || !clock) {
        drawShards(clock ? clock() : stillTime);
      }
    });
    resize.observe(section);
    measure();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      showFinal();
      stillTime = 0;
      schedule = shards.map((shard) => ({ assemble: -Infinity, kick: -shard.flightMs }));
      Promise.all(shardKey.split('\n').map(preloadImage)).then((images) => {
        if (cancelled) return;
        images.forEach((image, shape) => {
          sprites[shape] = image ? bakeSprites(image, SHARD_SHAPES[shape]) : [];
        });
        finished = true;
        drawShards(stillTime);
      });
      return () => {
        cancelled = true;
        resize.disconnect();
      };
    }

    const onPointerMove = (event: PointerEvent) => {
      const points = typeof event.getCoalescedEvents === 'function' ? event.getCoalescedEvents() : [];
      for (const point of points.length > 0 ? points : [event]) {
        trail.push({ x: point.clientX, y: point.clientY, t: point.timeStamp });
      }
      if (trail.length > PUSH.trail) trail.splice(0, trail.length - PUSH.trail);
      wake();
    };
    const onPointerLeave = () => {
      trail.length = 0;
    };
    section.addEventListener('pointermove', onPointerMove, { passive: true });
    section.addEventListener('pointerleave', onPointerLeave);
    section.addEventListener('pointercancel', onPointerLeave);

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
      const burstAt = fanStart + (LIGHT.faceX - FAN.revealFeather * 0.5 - FAN.revealFrom) / fanSpeed;
      const blendSpeed = (FAN.blendFrom - (LIGHT.faceX - FAN.blendRamp * 0.5)) / (burstAt - fanStart);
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

      const burstEase = 'cubic-bezier(0.15, 0.7, 0.25, 1)';
      animateOn(
        holeCut,
        [
          { opacity: 0, transform: 'scale(0.25)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: BURST.holeMs, delay: burstAt, easing: burstEase, fill: 'both' },
      );
      animateOn(
        rim,
        [
          { opacity: 0, transform: 'scale(0.55)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: BURST.rimMs, delay: burstAt + BURST.rimLagMs, easing: burstEase, fill: 'both' },
      );
      const puff = (
        node: HTMLElement,
        duration: number,
        fromScale: number,
        toScale: number,
        turn: number,
        spin: number,
      ) => {
        animateOn(
          node,
          [
            { transform: `rotate(${turn}deg) scale(${fromScale})` },
            { transform: `rotate(${turn + spin}deg) scale(${toScale})` },
          ],
          { duration, delay: burstAt - 20, easing: 'cubic-bezier(0.05, 0.75, 0.2, 1)', fill: 'both' },
        );
        animateOn(
          node,
          [{ opacity: 0 }, { opacity: 1, offset: 0.07 }, { opacity: 0.8, offset: 0.3 }, { opacity: 0 }],
          { duration, delay: burstAt - 20, easing: 'linear', fill: 'both' },
        );
      };
      puff(dust, BURST.dustMs, 0.2, BURST.dustReach, 0, 8);
      puff(dustBack, BURST.dustBackMs, 0.35, BURST.dustBackReach, DUST_BACK_TURN, -14);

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
      animateOn(
        rainbowTip,
        [{ opacity: 1 }, { opacity: 1, offset: RAINBOW.tipFadeShare }, { opacity: 0 }],
        { duration: revealMs * 1.35, delay: rainbowAt, easing: 'linear', fill: 'both' },
      );
      const frontReaches = (point: Vec) => {
        const along = dot(sub(point, APERTURE), AXIS) + RAINBOW.feather * 0.5;
        return rainbowAt + Math.max(0, along - rainbowStart) / fanSpeed;
      };
      schedule = shards.map((shard) => {
        const assemble = burstAt + BURST.shardLagMs + shard.delay;
        return { assemble, kick: Math.max(frontReaches(shard), assemble + BURST.shardMs * SCATTER.kickAfter) };
      });
      clock = () => performance.now() - started;
      frame = requestAnimationFrame(render);
    };

    Promise.all([
      Promise.all(shardKey.split('\n').map(preloadImage)),
      Promise.all([beamSrc, fanSrc, prismSrc, holeSrc, holeMaskSrc, dustSrc, rainbowSrc, sceneSrc].map(preloadImage)),
    ]).then(([images]) => {
      if (cancelled) return;
      images.forEach((image, shape) => {
        sprites[shape] = image ? bakeSprites(image, SHARD_SHAPES[shape]) : [];
      });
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
      cancelAnimationFrame(frame);
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerleave', onPointerLeave);
      section.removeEventListener('pointercancel', onPointerLeave);
      timers.forEach((timer) => window.clearTimeout(timer));
      stopWaiting();
      resize.disconnect();
      running.forEach((animation) => animation.cancel());
    };
  }, [beamSrc, fanSrc, prismSrc, holeSrc, holeMaskSrc, dustSrc, rainbowSrc, sceneSrc, shardKey]);

  const fanFeatherId = `${uid}-fanfeather`;
  const fanRevealId = `${uid}-fanreveal`;
  const whiteRampId = `${uid}-whiteramp`;
  const colorRampId = `${uid}-colorramp`;
  const whiteMaskId = `${uid}-whitemask`;
  const colorMaskId = `${uid}-colormask`;
  const whitenId = `${uid}-whiten`;
  const holeId = `${uid}-hole`;
  const composited = (box: { x: number; y: number; w: number; h: number }) => ({
    opacity: 0,
    willChange: 'transform, opacity',
    transformOrigin: `${pct(HOLE.x - box.x, box.w)} ${pct(HOLE.y - box.y, box.h)}`,
  });
  const burstOrigin = {
    transformBox: 'view-box',
    transformOrigin: `${HOLE.x}px ${HOLE.y}px`,
  } as const;
  const frameBox = (box: { x: number; y: number; w: number; h: number }) => ({
    x: box.x,
    y: box.y,
    width: box.w,
    height: box.h,
  });
  const glassClipId = `${uid}-glassclip`;
  const glassFilterId = `${uid}-glassfilter`;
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
          style={{ ...FILL, willChange: 'transform' }}
          viewBox={`0 0 ${FRAME.w} ${FRAME.h}`}
          focusable="false"
        >
          <defs>
            <clipPath id={glassClipId}>
              <polygon points={PRISM_OUTLINE} />
            </clipPath>
            <filter
              id={glassFilterId}
              filterUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
              {...frameBox(PRISM_BOX)}
            >
              <feTurbulence type="fractalNoise" baseFrequency={GLASS.rippleFrequency} numOctaves={2} seed={7} result="noise" />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale={GLASS.ripple}
                xChannelSelector="R"
                yChannelSelector="G"
                result="warped"
              />
              <feColorMatrix in="warped" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="red" />
              <feOffset in="red" dx={-GLASS.fringe} result="redShift" />
              <feColorMatrix in="warped" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="green" />
              <feColorMatrix in="warped" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="blue" />
              <feOffset in="blue" dx={GLASS.fringe} result="blueShift" />
              <feBlend in="redShift" in2="green" mode="screen" result="redGreen" />
              <feBlend in="redGreen" in2="blueShift" mode="screen" />
            </filter>
          </defs>
          <g clipPath={`url(#${glassClipId})`}>
            <g filter={`url(#${glassFilterId})`}>
              <image
                href={sceneSrc}
                x={0}
                y={0}
                width={FRAME.w}
                height={FRAME.h}
                preserveAspectRatio="xMidYMid slice"
                transform={`translate(${PRISM_CENTER.x} ${PRISM_CENTER.y}) scale(${GLASS.magnify}) translate(${-PRISM_CENTER.x} ${-PRISM_CENTER.y - GLASS.lift})`}
              />
            </g>
          </g>
        </svg>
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
          style={{ ...FILL, willChange: 'transform', mixBlendMode: 'screen' }}
          viewBox={`0 0 ${FRAME.w} ${FRAME.h}`}
          focusable="false"
        >
          <defs>
            <mask id={holeId} maskUnits="userSpaceOnUse" {...frameBox(PRISM_BOX)}>
              <rect {...frameBox(PRISM_BOX)} fill="#fff" />
              <g ref={holeCutRef} style={{ ...burstOrigin, opacity: 0 }}>
                <image href={holeMaskSrc} {...frameBox(HOLE_MASK_BOX)} />
              </g>
            </mask>
          </defs>
          <g mask={`url(#${holeId})`}>
            <image href={prismSrc} {...frameBox(PRISM_BOX)} />
          </g>
        </svg>
        <img
          ref={rimRef}
          src={holeSrc}
          alt=""
          draggable={false}
          decoding="async"
          className="absolute block"
          style={{ ...placed(HOLE_ART_BOX), ...composited(HOLE_ART_BOX) }}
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
        <img
          ref={dustBackRef}
          src={dustSrc}
          alt=""
          draggable={false}
          decoding="async"
          className="absolute block"
          style={{ ...placed(DUST_BOX), ...composited(DUST_BOX), transform: `rotate(${DUST_BACK_TURN}deg)` }}
        />
        <canvas ref={shardCanvasRef} className="absolute block" style={UNCLAMPED} />
        <img
          ref={dustRef}
          src={dustSrc}
          alt=""
          draggable={false}
          decoding="async"
          className="absolute block"
          style={{ ...placed(DUST_BOX), ...composited(DUST_BOX) }}
        />
      </div>
      <h1 className="sr-only">{title}</h1>
      <div className="relative z-10 h-full">{children}</div>
    </section>
  );
}