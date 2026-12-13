/**
 * The .prizm project file: a ZIP holding manifest.json (format and version) and project.json (the work).
 * Written with the existing zipWriter; read here with a small, strict reader. Opened files are treated
 * as untrusted: sizes are capped, only the two JSON entries are read, and every field is validated.
 */
import { createZip } from './zipWriter.ts';

/** A .prizm file is a renamed .zip; this is its media type (manifest.webmanifest's file handler uses it too). */
export const PRIZM_PROJECT_MIME = 'application/vnd.prizm+zip';
export const PRIZM_PROJECT_FORMAT = 'prizm-project';
export const PRIZM_PROJECT_VERSION = 1;
export const MAX_PROJECT_BYTES = 50 * 1024 * 1024;
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_PALETTE = 64;

export interface PrizmProjectData {
  activeColor: string;
  palette: string[];
  paletteNames: string[];
}

export type PrizmProjectReadResult = { ok: true; project: PrizmProjectData } | { ok: false; error: string };

const HEX = /^#[0-9a-f]{6}$/i;

export function buildProjectFile(project: PrizmProjectData, savedAt: Date = new Date()): Uint8Array {
  const manifest = { format: PRIZM_PROJECT_FORMAT, version: PRIZM_PROJECT_VERSION, savedAt: savedAt.toISOString() };
  const data: PrizmProjectData = {
    activeColor: project.activeColor,
    palette: project.palette.slice(0, MAX_PALETTE),
    paletteNames: project.paletteNames.slice(0, MAX_PALETTE),
  };
  return createZip(
    [
      { name: 'manifest.json', content: JSON.stringify(manifest, null, 2) },
      { name: 'project.json', content: JSON.stringify(data, null, 2) },
    ],
    savedAt
  );
}

// Reads one named entry from a ZIP via its central directory. Stored and deflated entries only.
async function readZipEntry(bytes: Uint8Array, wanted: string): Promise<Uint8Array | null> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('not a zip');
  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  if (count > 1000) throw new Error('too many entries');
  const decoder = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (p + 46 > bytes.length || view.getUint32(p, true) !== 0x02014b50) throw new Error('bad directory');
    const method = view.getUint16(p + 10, true);
    const compSize = view.getUint32(p + 20, true);
    const size = view.getUint32(p + 24, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
    if (name !== wanted) continue;
    if (size > MAX_JSON_BYTES || compSize > MAX_JSON_BYTES) throw new Error('entry too large');
    if (local + 30 > bytes.length || view.getUint32(local, true) !== 0x04034b50) throw new Error('bad entry');
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const raw = bytes.subarray(start, start + compSize);
    if (raw.length !== compSize) throw new Error('truncated');
    if (method === 0) return raw;
    if (method !== 8) throw new Error('unsupported compression');
    const out = await new Response(new Blob([raw as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    if (out.byteLength > MAX_JSON_BYTES) throw new Error('entry too large');
    return new Uint8Array(out);
  }
  return null;
}

export async function readProjectFile(bytes: Uint8Array): Promise<PrizmProjectReadResult> {
  if (!bytes || bytes.length === 0 || bytes.length > MAX_PROJECT_BYTES) return { ok: false, error: 'This file is empty or too large.' };
  let manifest: any;
  let project: any;
  try {
    const m = await readZipEntry(bytes, 'manifest.json');
    const d = await readZipEntry(bytes, 'project.json');
    if (!m || !d) return { ok: false, error: 'This is not a Prizm project file.' };
    manifest = JSON.parse(new TextDecoder().decode(m));
    project = JSON.parse(new TextDecoder().decode(d));
  } catch {
    return { ok: false, error: 'This project file is damaged and could not be read.' };
  }
  if (manifest?.format !== PRIZM_PROJECT_FORMAT || !Number.isInteger(manifest?.version)) return { ok: false, error: 'This is not a Prizm project file.' };
  if (manifest.version > PRIZM_PROJECT_VERSION) return { ok: false, error: 'This project was saved by a newer version of Prizm. Update Prizm to open it.' };

  const palette = Array.isArray(project?.palette) ? project.palette : null;
  const names = Array.isArray(project?.paletteNames) ? project.paletteNames : [];
  if (
    typeof project?.activeColor !== 'string' ||
    !HEX.test(project.activeColor) ||
    !palette ||
    palette.length > MAX_PALETTE ||
    !palette.every((c: unknown) => typeof c === 'string' && HEX.test(c)) ||
    names.length > MAX_PALETTE ||
    !names.every((n: unknown) => typeof n === 'string' && n.length <= 80)
  ) {
    return { ok: false, error: 'This project file has invalid contents.' };
  }
  return {
    ok: true,
    project: {
      activeColor: project.activeColor.toLowerCase(),
      palette: palette.map((c: string) => c.toLowerCase()),
      paletteNames: names.slice(0, palette.length),
    },
  };
}
