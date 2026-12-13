import type { Lut3D } from './lut.ts';
import { bakeLut } from './lut.ts';
import { hexToRgb, rgbToHsl } from '../colorMath.ts';
import type { ProEdits } from './edits.ts';

/**
 * Prizm's built-in looks, named after painters' pigments. Each is a colour transform baked into a 17³ LUT on
 * first use, blended in by the look strength.
 */
export interface LookDef {
  id: string;
  name: string;
  note: string;
  fn: (r: number, g: number, b: number) => [number, number, number];
}

const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
/** Gentle S-curve; k > 0 adds contrast. */
const s = (v: number, k: number) => {
  const c = v - 0.5;
  return 0.5 + c * (1 + k) - 4 * k * c * c * c;
};
const sat = (r: number, g: number, b: number, amt: number): [number, number, number] => {
  const y = luma(r, g, b);
  return [mix(y, r, amt), mix(y, g, amt), mix(y, b, amt)];
};
/** Tints shadows toward one colour and highlights toward another. */
const split = (
  r: number,
  g: number,
  b: number,
  lo: [number, number, number],
  hi: [number, number, number],
  amt: number
): [number, number, number] => {
  const y = luma(r, g, b);
  const ws = (1 - smooth(0.05, 0.55, y)) * amt;
  const wh = smooth(0.45, 0.95, y) * amt;
  return [r + (lo[0] - 0.5) * ws + (hi[0] - 0.5) * wh, g + (lo[1] - 0.5) * ws + (hi[1] - 0.5) * wh, b + (lo[2] - 0.5) * ws + (hi[2] - 0.5) * wh];
};
/** Lifts the black point, for a matte print. */
const fade = (v: number, amt: number) => amt + v * (1 - amt);

export const LOOKS: LookDef[] = [
  {
    id: 'ultramarine',
    name: 'Ultramarine',
    note: 'cool shadows, clean whites',
    fn: (r, g, b) => {
      const [a, c, d] = split(r, g, b, [0.38, 0.44, 0.7], [0.52, 0.51, 0.48], 0.35);
      return [s(a, 0.12), s(c, 0.12), s(d, 0.12)];
    },
  },
  {
    id: 'vermilion',
    name: 'Vermilion',
    note: 'warm and punchy',
    fn: (r, g, b) => {
      const [a, c, d] = sat(r, g, b, 1.18);
      return [s(a * 1.04, 0.18), s(c * 0.99, 0.18), s(d * 0.92, 0.18)];
    },
  },
  {
    id: 'ochre',
    name: 'Ochre',
    note: 'faded gold, matte',
    fn: (r, g, b) => {
      const [a, c, d] = split(r, g, b, [0.56, 0.5, 0.38], [0.6, 0.54, 0.4], 0.3);
      const [e, f, h] = sat(a, c, d, 0.85);
      return [fade(e, 0.06), fade(f, 0.05), fade(h, 0.03)];
    },
  },
  {
    id: 'viridian',
    name: 'Viridian',
    note: 'deep greens, teal shade',
    fn: (r, g, b) => {
      const [a, c, d] = split(r, g, b, [0.38, 0.52, 0.52], [0.53, 0.52, 0.46], 0.32);
      return [s(a * 0.97, 0.1), s(c * 1.02, 0.1), s(d, 0.1)];
    },
  },
  {
    id: 'cobalt',
    name: 'Cobalt',
    note: 'blue hour, low warmth',
    fn: (r, g, b) => {
      const [a, c, d] = sat(r * 0.94, g * 0.99, b * 1.08, 0.9);
      return [s(a, 0.08), s(c, 0.08), s(d, 0.08)];
    },
  },
  {
    id: 'madder',
    name: 'Rose Madder',
    note: 'soft pink highlights',
    fn: (r, g, b) => {
      const [a, c, d] = split(r, g, b, [0.5, 0.47, 0.5], [0.62, 0.48, 0.5], 0.32);
      return [fade(a, 0.03), fade(c, 0.03), fade(d, 0.04)];
    },
  },
  {
    id: 'umber',
    name: 'Burnt Umber',
    note: 'brown shadows, old print',
    fn: (r, g, b) => {
      const [a, c, d] = sat(r, g, b, 0.7);
      const [e, f, h] = split(a, c, d, [0.6, 0.48, 0.38], [0.55, 0.52, 0.46], 0.4);
      return [fade(s(e, 0.1), 0.05), fade(s(f, 0.1), 0.04), fade(s(h, 0.1), 0.03)];
    },
  },
  {
    id: 'cerulean',
    name: 'Cerulean',
    note: 'airy, bright sky',
    fn: (r, g, b) => {
      const [a, c, d] = split(r, g, b, [0.46, 0.5, 0.56], [0.48, 0.51, 0.55], 0.3);
      return [fade(a, 0.04) * 1.02, fade(c, 0.04) * 1.02, fade(d, 0.05) * 1.03];
    },
  },
  {
    id: 'indigo',
    name: 'Indigo',
    note: 'moody night',
    fn: (r, g, b) => {
      const [a, c, d] = sat(r, g, b, 0.75);
      const [e, f, h] = split(a * 0.92, c * 0.94, d, [0.4, 0.42, 0.62], [0.5, 0.5, 0.52], 0.4);
      return [s(e, 0.2), s(f, 0.2), s(h, 0.2)];
    },
  },
  {
    id: 'lampblack',
    name: 'Lamp Black',
    note: 'hard black and white',
    fn: (r, g, b) => {
      const y = s(luma(r, g, b), 0.35);
      return [y, y, y];
    },
  },
  {
    id: 'titanium',
    name: 'Titanium White',
    note: 'soft black and white',
    fn: (r, g, b) => {
      const y = fade(luma(r * 1.05, g, b * 0.9), 0.07);
      return [y, y, y];
    },
  },
  {
    id: 'sepia',
    name: 'Sepia',
    note: 'warm monochrome',
    fn: (r, g, b) => {
      const y = fade(s(luma(r, g, b), 0.1), 0.04);
      return [y * 1.07, y * 0.97, y * 0.82];
    },
  },
];

const baked = new Map<string, Lut3D>();

/** The LUT for a built-in look, baked once and cached. */
export function lookLut(id: string): Lut3D | null {
  const def = LOOKS.find((l) => l.id === id);
  if (!def) return null;
  let lut = baked.get(id);
  if (!lut) {
    lut = bakeLut(17, def.fn, def.name);
    baked.set(id, lut);
  }
  return lut;
}

/**
 * Turns a palette into a colour grade: its darkest colour tints the shadows, its middle one the midtones and its
 * lightest the highlights, each at an amount scaled by how colourful it is.
 */
export function gradeFromPalette(hexes: string[], strength = 1): ProEdits['grade'] | null {
  const cols = hexes
    .map((hex) => rgbToHsl(hexToRgb(hex)))
    .filter((c) => c && Number.isFinite(c.h))
    .sort((a, b) => a.l - b.l);
  if (cols.length === 0) return null;
  const pick = (i: number) => cols[Math.min(cols.length - 1, Math.max(0, i))];
  const wheel = (c: { h: number; s: number; l: number }) => ({
    hue: Math.round(((c.h % 360) + 360) % 360),
    // HSL saturation (0..100) means little near black or white, so weigh it by how far l is from the ends.
    amount: Math.round(Math.min(60, c.s * (1 - Math.abs(c.l - 50) / 60) * 0.6 * strength)),
    lum: 0,
  });
  return {
    shadows: wheel(pick(0)),
    midtones: wheel(pick(Math.floor((cols.length - 1) / 2))),
    highlights: wheel(pick(cols.length - 1)),
    balance: 0,
    blending: 50,
  };
}
