/**
 * Browser-side attachment handling shared by the DM composer and the Community Post composer:
 * reading picked/pasted files, compressing images to fit a size budget, and enforcing limits.
 * Uses data URLs (what Prizm stores in D1) — no object URLs are created, so nothing leaks.
 */
import { compressPostImageFileToDataUrl } from './avatarGenerator.ts';
import {
  MAX_FILE_BYTES,
  formatBytes,
  isImageMimeType,
  planAttachmentAdd,
  resolveAllowedFileType,
  sanitizeFileName,
} from './attachments.ts';
import type { AttachmentLimits } from './attachments.ts';

export interface PendingAttachment {
  /** Stable client id for keys / removal. */
  id: string;
  kind: 'image' | 'file';
  name: string;
  mimeType: string;
  /** Size of the encoded data (images) or the original file (files), in bytes. */
  size: number;
  dataUrl: string;
  /** Images: the type the file was picked/pasted as (it is sent compressed, usually as WebP). */
  originalMimeType?: string;
  /** Original image blob, kept so images can be re-compressed to fit the send budget. */
  source?: Blob;
  /** Where it came from (paste vs. picker) — both are treated identically. */
  origin: 'picker' | 'paste';
}

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `att_${Date.now().toString(36)}_${idCounter}`;
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

/** Image files (by MIME) from a paste event; text pastes are left alone. */
export function getPastedFiles(e: { clipboardData: DataTransfer | null }): File[] {
  const items = e.clipboardData?.items;
  if (!items) return [];
  const files: File[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.kind === 'file') {
      const f = item.getAsFile();
      if (f) files.push(f);
    }
  }
  return files;
}

function classify(file: File): 'image' | 'file' | null {
  if (isImageMimeType(file.type)) return 'image';
  return resolveAllowedFileType(file.name, file.type) ? 'file' : null;
}

/**
 * Turn picked or pasted files into attachments while respecting the count limits.
 * Returns what was added plus a message for anything rejected (unsupported type, too large,
 * over the limit) so the caller can show it — nothing is dropped silently.
 */
export async function processIncomingFiles(params: {
  files: File[];
  current: PendingAttachment[];
  limits: AttachmentLimits;
  contextLabel: string;
  /** Per-image data URL budget (chars). */
  imageBudget: number;
  origin: 'picker' | 'paste';
}): Promise<{ added: PendingAttachment[]; messages: string[] }> {
  const messages: string[] = [];
  const images: File[] = [];
  const others: File[] = [];
  const unsupported: string[] = [];
  for (const file of params.files) {
    const kind = classify(file);
    if (kind === 'image') images.push(file);
    else if (kind === 'file') others.push(file);
    else unsupported.push(sanitizeFileName(file.name || 'file'));
  }
  if (unsupported.length) {
    messages.push(
      `${unsupported.slice(0, 3).join(', ')}${unsupported.length > 3 ? '…' : ''} ${
        unsupported.length === 1 ? 'is not a supported file type' : 'are not supported file types'
      }.`
    );
  }

  const current = {
    images: params.current.filter((a) => a.kind === 'image').length,
    files: params.current.filter((a) => a.kind === 'file').length,
  };
  const plan = planAttachmentAdd(
    current,
    { images: images.length, files: others.length },
    params.limits,
    params.contextLabel
  );
  if (plan.message) messages.push(plan.message);

  const added: PendingAttachment[] = [];
  for (const file of images.slice(0, plan.acceptImages)) {
    try {
      const dataUrl = await compressPostImageFileToDataUrl(file, 1600, params.imageBudget);
      const mimeType = dataUrl.slice(5, dataUrl.indexOf(';'));
      const originalMimeType = isImageMimeType(file.type) ? file.type.toLowerCase() : mimeType;
      const originalExt = IMAGE_EXTENSIONS[originalMimeType] || IMAGE_EXTENSIONS[mimeType] || 'png';
      added.push({
        id: nextId(),
        kind: 'image',
        name: sanitizeFileName(file.name || `pasted-image.${originalExt}`),
        mimeType,
        originalMimeType,
        size: Math.floor(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4),
        dataUrl,
        source: file,
        origin: params.origin,
      });
    } catch (err: any) {
      messages.push(err?.message || `Could not process ${file.name || 'image'}.`);
    }
  }
  for (const file of others.slice(0, plan.acceptFiles)) {
    const name = sanitizeFileName(file.name);
    if (file.size > MAX_FILE_BYTES) {
      messages.push(`"${name}" is ${formatBytes(file.size)} — files must be ${formatBytes(MAX_FILE_BYTES)} or smaller.`);
      continue;
    }
    const mimeType = resolveAllowedFileType(file.name, file.type) || 'application/octet-stream';
    try {
      let dataUrl = await readAsDataUrl(file);
      // Normalize the MIME label (some browsers report "" or a generic type).
      const comma = dataUrl.indexOf(',');
      dataUrl = `data:${mimeType};base64,${dataUrl.slice(comma + 1)}`;
      added.push({ id: nextId(), kind: 'file', name, mimeType, size: file.size, dataUrl, origin: params.origin });
    } catch {
      messages.push(`Could not read "${name}".`);
    }
  }
  return { added, messages };
}

/** Total encoded size (chars) of a set of attachments. */
export function totalAttachmentChars(list: PendingAttachment[]): number {
  return list.reduce((sum, a) => sum + a.dataUrl.length, 0);
}

/**
 * Re-compress images (from their original blobs) so all attachments fit within `budgetChars`.
 * Files are never altered. Returns null when even maximum compression cannot fit.
 */
export async function fitAttachmentsToBudget(
  list: PendingAttachment[],
  budgetChars: number
): Promise<PendingAttachment[] | null> {
  if (totalAttachmentChars(list) <= budgetChars) return list;
  const fileChars = list.filter((a) => a.kind === 'file').reduce((s, a) => s + a.dataUrl.length, 0);
  const imageItems = list.filter((a) => a.kind === 'image');
  if (imageItems.length === 0) return null;
  const perImage = Math.floor((budgetChars - fileChars) / imageItems.length);
  if (perImage < 20000) return null;
  const out: PendingAttachment[] = [];
  for (const att of list) {
    if (att.kind !== 'image' || att.dataUrl.length <= perImage) {
      out.push(att);
      continue;
    }
    if (!att.source) return null;
    try {
      const dataUrl = await compressPostImageFileToDataUrl(att.source, 1280, perImage);
      out.push({ ...att, dataUrl, size: Math.floor(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4) });
    } catch {
      return null;
    }
  }
  return totalAttachmentChars(out) <= budgetChars ? out : null;
}

/** File extension per raster image type that Prizm sends or saves. */
const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/bmp': 'bmp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

const EXTENSION_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jfif: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  bmp: 'image/bmp',
  heic: 'image/heic',
  heif: 'image/heif',
};

/** Types a browser canvas can reliably write (so a saved image can be turned back into them). */
const CANVAS_WRITABLE = new Set(['image/png', 'image/jpeg', 'image/webp']);

/** The raster image type of a base64 data URL, or null (svg, scripts, links and other data refused). */
export function rasterDataUrlType(dataUrl: string): string | null {
  const m = /^data:(image\/[a-z0-9.+-]+);base64,/i.exec(String(dataUrl || ''));
  if (!m) return null;
  const type = m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
  return IMAGE_EXTENSIONS[type] && !type.startsWith('image/hei') ? type : null;
}

/**
 * The type a DM image should be saved as: the type it was uploaded as. Images are sent compressed
 * (usually WebP) to fit the encrypted message, so the original type comes from `originalType`
 * (newer messages) or the file name's extension (older ones). Types a browser can't write fall back
 * to the closest one: GIF, BMP and AVIF save as PNG (lossless), HEIC/HEIF as JPEG.
 * With no clue about the original, the image is saved as it was sent.
 */
export function resolveImageSaveType(
  sentType: string,
  originalType: string | undefined,
  fileName: string | undefined
): string {
  let original = String(originalType || '').toLowerCase();
  if (original === 'image/jpg') original = 'image/jpeg';
  if (!IMAGE_EXTENSIONS[original]) {
    const ext = /\.([a-z0-9]{2,5})$/i.exec(String(fileName || '').trim())?.[1]?.toLowerCase() || '';
    original = EXTENSION_TYPES[ext] || '';
  }
  if (!original || original === sentType) return sentType;
  if (CANVAS_WRITABLE.has(original)) return original;
  if (original === 'image/heic' || original === 'image/heif') return 'image/jpeg';
  // GIF / BMP / AVIF: keep the sent file when it already is that type, else lossless PNG.
  return 'image/png';
}

/**
 * File name for saving a message image: its own name when it has one (with the extension of the
 * type it is saved as), otherwise "prizm-image-YYYYMMDD-HHMM" (plus "-2", "-3"... when a message
 * has several). Returns null unless the value is a base64 data URL of a raster image.
 */
export function imageSaveFileName(
  dataUrl: string,
  alt: string | undefined,
  sentAt: string,
  index: number = 0,
  total: number = 1,
  saveType?: string
): string | null {
  const sentType = rasterDataUrlType(dataUrl);
  if (!sentType) return null;
  const ext = IMAGE_EXTENSIONS[saveType && IMAGE_EXTENSIONS[saveType] ? saveType : sentType];
  const suffix = total > 1 ? `-${index + 1}` : '';
  const named = String(alt || '').trim().replace(/\.[a-z0-9]{1,5}$/i, '');
  if (named) return `${named}${total > 1 && index > 0 ? suffix : ''}.${ext}`;
  const d = new Date(sentAt);
  const t = Number.isFinite(d.getTime()) ? d : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}-${pad(t.getHours())}${pad(t.getMinutes())}`;
  return `prizm-image-${stamp}${suffix}.${ext}`;
}

/**
 * Re-encodes an image data URL as `targetType` with a canvas (JPEG gets a white background, since
 * it has no transparency). Returns the original when it already is that type, or when the browser
 * can't produce the requested type.
 */
export async function convertImageDataUrl(dataUrl: string, targetType: string): Promise<string> {
  const sentType = rasterDataUrlType(dataUrl);
  if (!sentType || sentType === targetType || !CANVAS_WRITABLE.has(targetType)) return dataUrl;
  if (typeof document === 'undefined') return dataUrl;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('decode failed'));
      el.src = dataUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, img.naturalWidth || img.width);
    canvas.height = Math.max(1, img.naturalHeight || img.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;
    if (targetType === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);
    const out = canvas.toDataURL(targetType, 0.95);
    return out.startsWith(`data:${targetType};base64,`) ? out : dataUrl;
  } catch {
    return dataUrl;
  }
}

/**
 * Saves a DM image as the type it was uploaded as (see resolveImageSaveType). Returns the file name
 * used, or null when the attachment isn't a raster image.
 */
export async function saveMessageImage(
  image: { dataUrl: string; alt?: string; originalType?: string },
  sentAt: string,
  index: number = 0,
  total: number = 1
): Promise<string | null> {
  const sentType = rasterDataUrlType(image.dataUrl);
  if (!sentType) return null;
  const wanted = resolveImageSaveType(sentType, image.originalType, image.alt);
  const converted = await convertImageDataUrl(image.dataUrl, wanted);
  const finalType = rasterDataUrlType(converted) || sentType;
  const name = imageSaveFileName(converted, image.alt, sentAt, index, total, finalType);
  if (!name) return null;
  downloadDataUrl(converted, name);
  return name;
}

/** Trigger a download of a data-URL attachment (files are never opened inline). */
export function downloadDataUrl(dataUrl: string, fileName: string): void {
  if (typeof document === 'undefined') return;
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = sanitizeFileName(fileName);
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
