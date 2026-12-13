import type { ProEdits } from './edits.ts';
import { DEVELOP_GROUPS, copyGroups, defaultEdits, newId, sanitizeEdits } from './edits.ts';
import { getCookieConsent } from '../cookieConsent.ts';

/** Presets carry the develop settings only (DEVELOP_GROUPS): applying one never touches the crop, masks or frame. */
export interface Preset {
  id: string;
  name: string;
  group: string;
  edits: ProEdits;
  builtIn?: boolean;
}

function built(id: string, name: string, change: (e: ProEdits) => void): Preset {
  const e = defaultEdits();
  change(e);
  return { id, name, group: 'Prizm', edits: e, builtIn: true };
}

export const BUILT_IN_PRESETS: Preset[] = [
  built('clear-day', 'Clear day', (e) => {
    e.light = { ...e.light, exposure: 0.15, contrast: 18, highlights: -35, shadows: 25, whites: 12, blacks: -10 };
    e.color = { ...e.color, vibrance: 22, temp: 4 };
    e.detail = { ...e.detail, clarity: 12, dehaze: 10, texture: 8 };
  }),
  built('window-light', 'Soft window light', (e) => {
    e.light = { ...e.light, exposure: 0.25, contrast: -12, highlights: -45, shadows: 30 };
    e.color = { ...e.color, temp: 10, vibrance: 8, saturation: -6 };
    e.detail = { ...e.detail, clarity: -10 };
    e.effects = { ...e.effects, diffusion: 20 };
  }),
  built('night-clean', 'Night clean-up', (e) => {
    e.light = { ...e.light, exposure: 0.4, highlights: -40, shadows: 35, blacks: -12 };
    e.color = { ...e.color, temp: -8 };
    e.detail = { ...e.detail, noise: 45, colorNoise: 60, sharpen: 25, sharpenMasking: 40 };
  }),
  built('matte-fade', 'Matte fade', (e) => {
    e.curves.rgb = [
      { x: 0, y: 0.1 },
      { x: 0.5, y: 0.52 },
      { x: 1, y: 0.94 },
    ];
    e.light = { ...e.light, contrast: -10 };
    e.color = { ...e.color, saturation: -18 };
    e.effects = { ...e.effects, grain: 18 };
  }),
  built('teal-amber', 'Teal and amber', (e) => {
    e.grade = {
      shadows: { hue: 190, amount: 35, lum: 0 },
      midtones: { hue: 30, amount: 8, lum: 0 },
      highlights: { hue: 35, amount: 30, lum: 0 },
      balance: 0,
      blending: 60,
    };
    e.light = { ...e.light, contrast: 15 };
    e.hsl.orange = { hue: 0, sat: 10, lum: 5 };
    e.hsl.blue = { hue: -10, sat: -10, lum: -5 };
  }),
];

/** Puts a preset's develop settings onto the photo's edits. */
export function applyPreset(current: ProEdits, preset: Preset): ProEdits {
  return copyGroups(current, preset.edits, DEVELOP_GROUPS);
}

const LINK_PREFIX = 'prizm-preset:';

/** A preset as one line of text to paste somewhere and back (base64 of its JSON). */
export function encodePreset(p: Preset): string {
  const json = JSON.stringify({ n: p.name, g: p.group, e: copyGroups(defaultEdits(), p.edits, DEVELOP_GROUPS) });
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return LINK_PREFIX + btoa(bin);
}

/** Reads a pasted preset line, or returns null if it isn't one. */
export function decodePreset(text: string): Preset | null {
  const t = text.trim();
  const i = t.indexOf(LINK_PREFIX);
  if (i < 0 || t.length > 200_000) return null;
  try {
    const bin = atob(t.slice(i + LINK_PREFIX.length).replace(/\s+/g, ''));
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0))));
    const name = typeof raw?.n === 'string' && raw.n.trim() ? raw.n.trim().slice(0, 40) : 'Imported preset';
    const group = typeof raw?.g === 'string' ? raw.g.trim().slice(0, 30) : '';
    return { id: newId('preset'), name, group, edits: copyGroups(defaultEdits(), sanitizeEdits(raw?.e), DEVELOP_GROUPS) };
  } catch {
    return null;
  }
}

const STORE_KEY = 'prizm_pro_presets';

/** Saved presets live in this browser only when preferences cookies are allowed; otherwise for this visit. */
export function canSavePresets(): boolean {
  return getCookieConsent().preferences;
}

export function loadUserPresets(): Preset[] {
  if (!canSavePresets()) return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORE_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.slice(0, 200).map((p: any) => ({
      id: typeof p?.id === 'string' ? p.id.slice(0, 64) : newId('preset'),
      name: typeof p?.name === 'string' ? p.name.slice(0, 40) : 'Preset',
      group: typeof p?.group === 'string' ? p.group.slice(0, 30) : '',
      edits: copyGroups(defaultEdits(), sanitizeEdits(p?.edits), DEVELOP_GROUPS),
    }));
  } catch {
    return [];
  }
}

export function saveUserPresets(list: Preset[]): boolean {
  if (!canSavePresets()) return false;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(list.map(({ id, name, group, edits }) => ({ id, name, group, edits }))));
    return true;
  } catch {
    return false;
  }
}
