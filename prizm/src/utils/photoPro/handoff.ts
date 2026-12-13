import type { PhotoEditState } from '../photoEditor.ts';
import { colorTransform, hasEdits, hasSpatialEdits } from '../photoEditor.ts';
import type { Lut3D } from './lut.ts';

/**
 * Open in Pro: the free Photo Editor hands its photo and edits to Photo Editor Pro, so the photo arrives looking
 * exactly as it did. Colour-only edits (the usual case) travel as a LUT applied to the untouched original: Pro shows
 * it as a look whose strength stays adjustable, and Before/After still shows the real original. Edits that depend
 * on position (blur, sharpen, effects, a filter's vignette or grain) can't be a LUT, so then everything is baked in.
 */
export interface ProHandoff {
  /** The original photo, or the fully edited one when `baked`. */
  blob: Blob;
  name: string;
  lut: Lut3D | null;
  /** True when the free editor's edits are already in the pixels. */
  baked: boolean;
  at: number;
}

export const HANDOFF_LOOK_ID = 'cube:handoff';
/** A handoff older than this is ignored (someone came back to Pro much later). */
const MAX_AGE_MS = 60 * 60 * 1000;
const DB = 'prizm-photo-handoff';
const STORE = 'handoff';

/** How the free editor's state should travel. */
export function planHandoff(state: PhotoEditState): 'none' | 'lut' | 'bake' {
  if (!hasEdits(state)) return 'none';
  return hasSpatialEdits(state) ? 'bake' : 'lut';
}

/** The free editor's colour edits as a 3D LUT. Exact up to trilinear interpolation between grid points. */
export function freeEditsLut(state: PhotoEditState, size = 65): Lut3D {
  const f = colorTransform(state);
  const data = new Float32Array(size * size * size * 3);
  let o = 0;
  for (let b = 0; b < size; b++) {
    for (let g = 0; g < size; g++) {
      for (let r = 0; r < size; r++) {
        const out = f((r / (size - 1)) * 255, (g / (size - 1)) * 255, (b / (size - 1)) * 255);
        data[o++] = out[0] / 255;
        data[o++] = out[1] / 255;
        data[o++] = out[2] / 255;
      }
    }
  }
  return { title: 'From Photo Editor', size, data };
}

let pending: ProHandoff | null = null;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function dbRun(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<unknown> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const req = run(db.transaction(STORE, mode).objectStore(STORE));
        req.onsuccess = () => {
          db.close();
          resolve(req.result);
        };
        req.onerror = () => {
          db.close();
          reject(req.error);
        };
      })
  );
}

/**
 * Keeps the handoff in memory and in IndexedDB on this device, so a reload on the way still finds it.
 * The photo never leaves the browser.
 */
export async function setProHandoff(h: ProHandoff): Promise<void> {
  pending = h;
  try {
    await dbRun('readwrite', (s) => s.put(h, 'current'));
  } catch {
    // Private windows may refuse IndexedDB; the in-memory copy still covers the normal path.
  }
}

/**
 * The latest handoff, if it is recent. It stays on this device (not consumed), so reloading Pro reopens the photo;
 * the next Open in Pro replaces it.
 */
export async function readProHandoff(now = Date.now()): Promise<ProHandoff | null> {
  let h = pending;
  try {
    const stored = (await dbRun('readonly', (s) => s.get('current'))) as ProHandoff | undefined;
    if (stored && (!h || stored.at >= h.at)) h = stored;
  } catch {
    // No IndexedDB: only the in-memory copy.
  }
  return h && now - h.at <= MAX_AGE_MS ? h : null;
}
