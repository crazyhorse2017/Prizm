import { normalizeHex } from './colorMath.ts';

/*
 * The color and palette someone is working with, kept for this browser tab only (sessionStorage),
 * so they survive the full page loads between the Studio and the Developer Portal. It's tagged
 * with whose it is ('guest' or the account id) and only restored for that same person.
 */

const KEY = 'prizm_working_palette_v1';

export type WorkingPalette = { color: string; palette: string[] };

function store(custom?: Storage | null): Storage | null {
  if (custom) return custom;
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

export function readWorkingPalette(owner: string, custom?: Storage | null): WorkingPalette | null {
  try {
    const raw = store(custom)?.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.owner !== owner) return null;
    const color = normalizeHex(data.color);
    const palette = (Array.isArray(data.palette) ? data.palette : []).map((c: unknown) => normalizeHex(c)).filter(Boolean) as string[];
    if (!color || palette.length < 2) return null;
    return { color, palette };
  } catch {
    return null;
  }
}

export function writeWorkingPalette(owner: string, working: WorkingPalette, custom?: Storage | null): void {
  try {
    store(custom)?.setItem(KEY, JSON.stringify({ owner, color: working.color, palette: working.palette }));
  } catch {
    // storage full or blocked: the palette just won't carry over to the next full page load
  }
}
