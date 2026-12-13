/** The edit stack of a Photo Editor Pro photo: plain data, so it can be undone, saved and sent to the GPU. */

export interface CurvePoint {
  /** Input, 0..1. */
  x: number;
  /** Output, 0..1. */
  y: number;
}

export type CurveChannel = 'rgb' | 'r' | 'g' | 'b';

export const HSL_BANDS = ['red', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'magenta'] as const;
export type HslBand = (typeof HSL_BANDS)[number];
/** Centre hue of each band, in degrees (HSL wheel), in HSL_BANDS order. The shader uses the same numbers. */
export const HSL_BAND_CENTERS = [0, 30, 60, 120, 180, 225, 275, 320];

export interface BandShift {
  /** Degrees, -30..30. */
  hue: number;
  /** -100..100. */
  sat: number;
  /** -100..100. */
  lum: number;
}

export interface GradeWheel {
  /** Degrees, 0..360. */
  hue: number;
  /** 0..100. */
  amount: number;
  /** Brightness of this tonal range, -100..100. */
  lum: number;
}

export interface CropState {
  /** Crop rectangle in the rotated photo, as fractions of its width and height. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Straighten angle in degrees, -45..45. */
  angle: number;
  /** Quarter turns clockwise, 0..3. */
  turns: number;
  flipH: boolean;
  flipV: boolean;
  /** Width / height to keep while dragging, or 0 for free. */
  aspect: number;
  /** Keystone correction, -100..100. */
  perspV: number;
  perspH: number;
}

export const LEAK_SHAPES = ['edge', 'corner', 'prism', 'flare', 'long'] as const;
export type LeakShape = (typeof LEAK_SHAPES)[number];
export const LEAK_BLENDS = ['screen', 'add', 'soft'] as const;
export type LeakBlend = (typeof LEAK_BLENDS)[number];

export const MASK_TYPES = ['linear', 'radial', 'brush', 'luminance', 'color'] as const;
export type MaskType = (typeof MASK_TYPES)[number];
/** What a mask can change, each -100..100. The shader reads them in this order. */
export const MASK_ADJUST_KEYS = [
  'exposure',
  'contrast',
  'highlights',
  'shadows',
  'whites',
  'blacks',
  'temp',
  'tint',
  'hue',
  'saturation',
  'texture',
  'clarity',
  'dehaze',
  'sharpness',
  'noise',
  'blur',
] as const;
export type MaskAdjustKey = (typeof MASK_ADJUST_KEYS)[number];
export const MAX_MASKS = 8;
/** Brush masks share one RGBA texture on the GPU, a channel each. */
export const MAX_BRUSH_MASKS = 4;

export interface BrushStroke {
  erase: boolean;
  /** Radius as a fraction of the frame's long side. */
  size: number;
  /** 0..100. */
  feather: number;
  /** 0..100. */
  flow: number;
  /** x, y, x, y… as fractions of the frame. */
  points: number[];
}

export interface Mask {
  id: string;
  type: MaskType;
  name: string;
  invert: boolean;
  /** 0..100. */
  amount: number;
  /** Radial edge softness, 0..100. */
  feather: number;
  /** Linear: from (x1, y1) at full strength to (x2, y2) at none. Radial: centre (x1, y1), radii (x2, y2). Frame fractions. */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Radial rotation, degrees. */
  angle: number;
  /** Luminance range, 0..100, and how softly it fades. */
  lumFrom: number;
  lumTo: number;
  lumSmooth: number;
  /** Colour range: target hue (degrees) and tolerance 0..100. */
  hue: number;
  tol: number;
  strokes: BrushStroke[];
  adjust: Record<MaskAdjustKey, number>;
}

export const FRAME_BORDERS = ['none', 'white', 'black', 'color', 'instant', 'strip'] as const;
export type FrameBorder = (typeof FRAME_BORDERS)[number];
export const FRAME_FORMATS = ['fit', '1:1', '4:5', '9:16', '3:2'] as const;
export type FrameFormat = (typeof FRAME_FORMATS)[number];
export const TEXT_FONTS = ['display', 'body', 'serif', 'mono'] as const;
export type TextFont = (typeof TEXT_FONTS)[number];

export interface TextLayer {
  id: string;
  text: string;
  font: TextFont;
  /** Height as a percentage of the canvas's short side, 2..20. */
  size: number;
  color: string;
  /** Centre, as fractions of the whole canvas. */
  x: number;
  y: number;
}

export interface FrameState {
  border: FrameBorder;
  format: FrameFormat;
  /** Border width as a percentage of the photo's long side, 0..20. */
  width: number;
  color: string;
  date: boolean;
  texts: TextLayer[];
}

/** Every numeric field: [min, max, default]. defaultEdits and sanitizeEdits both read this, so they can't drift. */
const R = {
  light: {
    exposure: [-5, 5, 0],
    contrast: [-100, 100, 0],
    highlights: [-100, 100, 0],
    shadows: [-100, 100, 0],
    whites: [-100, 100, 0],
    blacks: [-100, 100, 0],
  },
  color: { temp: [-100, 100, 0], tint: [-100, 100, 0], vibrance: [-100, 100, 0], saturation: [-100, 100, 0] },
  detail: {
    texture: [-100, 100, 0],
    clarity: [-100, 100, 0],
    dehaze: [-100, 100, 0],
    sharpen: [0, 100, 0],
    sharpenRadius: [0.5, 3, 1],
    sharpenDetail: [0, 100, 25],
    sharpenMasking: [0, 100, 0],
    noise: [0, 100, 0],
    colorNoise: [0, 100, 0],
  },
  lens: { distortion: [-100, 100, 0], vignetting: [-100, 100, 0], purpleFringe: [0, 100, 0], greenFringe: [0, 100, 0] },
  effects: {
    vignette: [-100, 100, 0],
    vignetteMidpoint: [0, 100, 50],
    vignetteRoundness: [-100, 100, 0],
    vignetteFeather: [0, 100, 50],
    grain: [0, 100, 0],
    grainSize: [0, 100, 25],
    grainRoughness: [0, 100, 50],
    fringing: [0, 100, 0],
    halation: [0, 100, 0],
    bloom: [0, 100, 0],
    diffusion: [0, 100, 0],
    glow: [0, 100, 0],
    dust: [0, 100, 0],
    scratches: [0, 100, 0],
    leak: [0, 100, 0],
    leakAngle: [0, 360, 30],
    tiltShift: [0, 100, 0],
    focusLine: [0, 100, 50],
    focusBand: [0, 100, 30],
    bandAngle: [-90, 90, 0],
    motionBlur: [0, 100, 0],
    motionAngle: [0, 180, 0],
  },
  tone: {
    highlights: [-100, 100, 0],
    lights: [-100, 100, 0],
    darks: [-100, 100, 0],
    shadows: [-100, 100, 0],
    split1: [10, 40, 25],
    split2: [35, 65, 50],
    split3: [60, 90, 75],
  },
} as const;
type Ranges = typeof R;
type NumGroup<G extends keyof Ranges> = { -readonly [K in keyof Ranges[G]]: number };

export interface ProEdits {
  light: NumGroup<'light'>;
  color: NumGroup<'color'>;
  detail: NumGroup<'detail'>;
  lens: NumGroup<'lens'>;
  effects: NumGroup<'effects'> & { leakShape: LeakShape; leakBlend: LeakBlend };
  curves: Record<CurveChannel, CurvePoint[]>;
  /** The parametric curve: four tonal regions split at three points, laid over the point curve. */
  tone: NumGroup<'tone'>;
  hsl: Record<HslBand, BandShift>;
  grade: { shadows: GradeWheel; midtones: GradeWheel; highlights: GradeWheel; balance: number; blending: number };
  crop: CropState;
  masks: Mask[];
  frame: FrameState;
  /** A built-in look (looks.ts) or an imported .cube LUT, blended in at `strength` (0..100). */
  look: { id: string; strength: number };
  /** Varies dust, scratches, leaks and grain without changing their amounts. */
  seed: number;
}

/** [min, max, default] of a numeric field, for sliders. */
export function rangeOf<G extends keyof Ranges>(group: G, key: keyof Ranges[G]): readonly [number, number, number] {
  return (R[group] as any)[key] as readonly [number, number, number];
}

const identityCurve = (): CurvePoint[] => [
  { x: 0, y: 0 },
  { x: 1, y: 1 },
];

function defaultsOf<G extends keyof Ranges>(g: G): NumGroup<G> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(R[g])) out[k] = (v as readonly number[])[2];
  return out as NumGroup<G>;
}

export function defaultMaskAdjust(): Record<MaskAdjustKey, number> {
  const out = {} as Record<MaskAdjustKey, number>;
  for (const k of MASK_ADJUST_KEYS) out[k] = 0;
  return out;
}

export function defaultEdits(): ProEdits {
  const hsl = {} as Record<HslBand, BandShift>;
  for (const band of HSL_BANDS) hsl[band] = { hue: 0, sat: 0, lum: 0 };
  return {
    light: defaultsOf('light'),
    color: defaultsOf('color'),
    detail: defaultsOf('detail'),
    lens: defaultsOf('lens'),
    effects: { ...defaultsOf('effects'), leakShape: 'edge', leakBlend: 'screen' },
    curves: { rgb: identityCurve(), r: identityCurve(), g: identityCurve(), b: identityCurve() },
    tone: defaultsOf('tone'),
    hsl,
    grade: {
      shadows: { hue: 220, amount: 0, lum: 0 },
      midtones: { hue: 40, amount: 0, lum: 0 },
      highlights: { hue: 45, amount: 0, lum: 0 },
      balance: 0,
      blending: 50,
    },
    crop: { x: 0, y: 0, w: 1, h: 1, angle: 0, turns: 0, flipH: false, flipV: false, aspect: 0, perspV: 0, perspH: 0 },
    masks: [],
    frame: { border: 'none', format: 'fit', width: 5, color: '#F4F1EA', date: false, texts: [] },
    look: { id: 'none', strength: 100 },
    seed: 0,
  };
}

export function cloneEdits(e: ProEdits): ProEdits {
  return JSON.parse(JSON.stringify(e)) as ProEdits;
}

export function editsEqual(a: ProEdits, b: ProEdits): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** True when nothing is edited (the seed alone doesn't count). */
export function isDefaultEdits(e: ProEdits): boolean {
  return editsEqual({ ...e, seed: 0 }, defaultEdits());
}

export type EditGroup = 'light' | 'color' | 'detail' | 'lens' | 'effects' | 'curves' | 'tone' | 'hsl' | 'grade' | 'crop' | 'masks' | 'frame' | 'look';
export const EDIT_GROUPS: EditGroup[] = ['light', 'color', 'detail', 'lens', 'effects', 'curves', 'tone', 'hsl', 'grade', 'crop', 'masks', 'frame', 'look'];
/** What a preset carries and what Paste edits copies: the develop settings, never the crop, masks or frame. */
export const DEVELOP_GROUPS: EditGroup[] = ['light', 'color', 'detail', 'lens', 'effects', 'curves', 'tone', 'hsl', 'grade', 'look'];

/** True when one group differs from its default (used for the "edited" marks on panel headers). */
export function groupEdited(e: ProEdits, group: EditGroup): boolean {
  return JSON.stringify(e[group]) !== JSON.stringify(defaultEdits()[group]);
}

/** Puts one group back to its default and returns a new edit stack. */
export function resetGroup(e: ProEdits, group: EditGroup): ProEdits {
  const next = cloneEdits(e);
  (next as any)[group] = defaultEdits()[group];
  return next;
}

/** Copies `groups` from `from` onto `to` (Paste edits, presets). */
export function copyGroups(to: ProEdits, from: ProEdits, groups: EditGroup[]): ProEdits {
  const next = cloneEdits(to);
  const src = cloneEdits(from);
  for (const g of groups) (next as any)[g] = (src as any)[g];
  return next;
}

let idCounter = 0;
export function newId(prefix: string): string {
  idCounter = (idCounter + 1) % 1e6;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

export function newMask(type: MaskType, name: string): Mask {
  const radial = type === 'radial';
  return {
    id: newId('mask'),
    type,
    name,
    invert: false,
    amount: 100,
    feather: 50,
    x1: 0.5,
    y1: radial ? 0.5 : 0.1,
    x2: radial ? 0.25 : 0.5,
    y2: radial ? 0.25 : 0.55,
    angle: 0,
    lumFrom: 60,
    lumTo: 100,
    lumSmooth: 20,
    hue: 210,
    tol: 30,
    strokes: [],
    adjust: defaultMaskAdjust(),
  };
}

function pick<T extends string>(v: unknown, list: readonly T[], fallback: T): T {
  return list.includes(v as T) ? (v as T) : fallback;
}

const HEX = /^#[0-9a-f]{6}$/i;
const MAX_STROKES = 300;
const MAX_STROKE_NUMBERS = 4000;
export const MAX_TEXTS = 12;

/**
 * Reads an edit stack saved earlier (a project, a pasted preset), keeping only known fields with sane values,
 * so a damaged or hostile file can never put NaN or strings into the shader.
 */
export function sanitizeEdits(input: unknown): ProEdits {
  const base = defaultEdits();
  const src = (input && typeof input === 'object' ? input : {}) as any;
  const num = (v: unknown, lo: number, hi: number, fallback: number) => {
    const n = Number(v);
    return v !== null && v !== '' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
  };
  for (const g of Object.keys(R) as (keyof Ranges)[]) {
    const target = base[g] as Record<string, number>;
    for (const [k, v] of Object.entries(R[g])) {
      const [lo, hi, d] = v as readonly number[];
      target[k] = num(src[g]?.[k], lo, hi, d);
    }
  }
  base.effects.leakShape = pick(src.effects?.leakShape, LEAK_SHAPES, 'edge');
  base.effects.leakBlend = pick(src.effects?.leakBlend, LEAK_BLENDS, 'screen');
  for (const ch of ['rgb', 'r', 'g', 'b'] as CurveChannel[]) {
    const pts = Array.isArray(src.curves?.[ch]) ? src.curves[ch] : null;
    if (pts && pts.length >= 2 && pts.length <= 16) {
      base.curves[ch] = pts
        .map((p: any) => ({ x: num(p?.x, 0, 1, 0), y: num(p?.y, 0, 1, 0) }))
        .sort((a: CurvePoint, b: CurvePoint) => a.x - b.x);
    }
  }
  for (const band of HSL_BANDS) {
    const b = src.hsl?.[band];
    base.hsl[band] = { hue: num(b?.hue, -30, 30, 0), sat: num(b?.sat, -100, 100, 0), lum: num(b?.lum, -100, 100, 0) };
  }
  for (const w of ['shadows', 'midtones', 'highlights'] as const) {
    const g = src.grade?.[w];
    base.grade[w] = { hue: num(g?.hue, 0, 360, base.grade[w].hue), amount: num(g?.amount, 0, 100, 0), lum: num(g?.lum, -100, 100, 0) };
  }
  base.grade.balance = num(src.grade?.balance, -100, 100, 0);
  base.grade.blending = num(src.grade?.blending, 0, 100, 50);
  const c = src.crop || {};
  base.crop = {
    x: num(c.x, 0, 1, 0),
    y: num(c.y, 0, 1, 0),
    w: num(c.w, 0.01, 1, 1),
    h: num(c.h, 0.01, 1, 1),
    angle: num(c.angle, -45, 45, 0),
    turns: Math.round(num(c.turns, 0, 3, 0)),
    flipH: c.flipH === true,
    flipV: c.flipV === true,
    aspect: num(c.aspect, 0, 10, 0),
    perspV: num(c.perspV, -100, 100, 0),
    perspH: num(c.perspH, -100, 100, 0),
  };
  base.crop.w = Math.min(base.crop.w, 1 - base.crop.x);
  base.crop.h = Math.min(base.crop.h, 1 - base.crop.y);
  const masks = Array.isArray(src.masks) ? src.masks.slice(0, MAX_MASKS) : [];
  let brushes = 0;
  for (const m of masks) {
    const type = pick(m?.type, MASK_TYPES, 'linear');
    if (type === 'brush' && ++brushes > MAX_BRUSH_MASKS) continue;
    const out = newMask(type, typeof m?.name === 'string' ? m.name.slice(0, 40) : 'Mask');
    if (typeof m?.id === 'string' && /^[\w-]{1,64}$/.test(m.id)) out.id = m.id;
    out.invert = m?.invert === true;
    out.amount = num(m?.amount, 0, 100, 100);
    out.feather = num(m?.feather, 0, 100, 50);
    for (const k of ['x1', 'y1', 'x2', 'y2'] as const) out[k] = num(m?.[k], -1, 2, out[k]);
    out.angle = num(m?.angle, -180, 180, 0);
    out.lumFrom = num(m?.lumFrom, 0, 100, out.lumFrom);
    out.lumTo = num(m?.lumTo, 0, 100, out.lumTo);
    out.lumSmooth = num(m?.lumSmooth, 0, 100, out.lumSmooth);
    out.hue = num(m?.hue, 0, 360, out.hue);
    out.tol = num(m?.tol, 0, 100, out.tol);
    for (const k of MASK_ADJUST_KEYS) out.adjust[k] = num(m?.adjust?.[k], -100, 100, 0);
    const strokes = Array.isArray(m?.strokes) ? m.strokes.slice(0, MAX_STROKES) : [];
    out.strokes = strokes.map((s: any) => ({
      erase: s?.erase === true,
      size: num(s?.size, 0.002, 0.5, 0.05),
      feather: num(s?.feather, 0, 100, 50),
      flow: num(s?.flow, 1, 100, 100),
      points: (Array.isArray(s?.points) ? s.points.slice(0, MAX_STROKE_NUMBERS) : []).map((p: unknown) => num(p, -1, 2, 0)),
    }));
    base.masks.push(out);
  }
  const f = src.frame || {};
  base.frame = {
    border: pick(f.border, FRAME_BORDERS, 'none'),
    format: pick(f.format, FRAME_FORMATS, 'fit'),
    width: num(f.width, 0, 20, 5),
    color: typeof f.color === 'string' && HEX.test(f.color) ? f.color : '#F4F1EA',
    date: f.date === true,
    texts: (Array.isArray(f.texts) ? f.texts.slice(0, MAX_TEXTS) : []).map((t: any) => ({
      id: typeof t?.id === 'string' && /^[\w-]{1,64}$/.test(t.id) ? t.id : newId('text'),
      text: typeof t?.text === 'string' ? t.text.slice(0, 200) : '',
      font: pick(t?.font, TEXT_FONTS, 'display'),
      size: num(t?.size, 2, 20, 6),
      color: typeof t?.color === 'string' && HEX.test(t.color) ? t.color : '#FFFFFF',
      x: num(t?.x, 0, 1, 0.5),
      y: num(t?.y, 0, 1, 0.5),
    })),
  };
  base.look = {
    id: typeof src.look?.id === 'string' && /^[a-z0-9:_-]{1,64}$/i.test(src.look.id) ? src.look.id : 'none',
    strength: num(src.look?.strength, 0, 100, 100),
  };
  base.seed = Math.round(num(src.seed, 0, 9999, 0));
  return base;
}
