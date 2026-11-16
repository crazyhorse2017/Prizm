/**
 * Shared attachment rules for Direct Messages and Community Posts.
 * Pure functions only (no DOM) so the Worker enforces the same rules as the client.
 *
 * Storage note: Prizm keeps attachments in Cloudflare D1 as data URLs (no R2), and a D1 row
 * holds at most ~2 MB, so every message/post has a total size budget in addition to counts.
 */

export type AttachmentKind = 'image' | 'file';

export interface AttachmentLimits {
  maxImages: number;
  maxFiles: number;
}

/** Direct messages: up to 10 images and 5 non-image files per message. */
export const DM_ATTACHMENT_LIMITS: AttachmentLimits = { maxImages: 10, maxFiles: 5 };
/** Community posts: up to 5 images and 1 non-image file per post. */
export const POST_ATTACHMENT_LIMITS: AttachmentLimits = { maxImages: 5, maxFiles: 1 };

/** Largest single image data URL (chars). */
export const MAX_IMAGE_DATA_URL_CHARS = 500_000;
/** Largest single non-image file, in bytes of the original file. */
export const MAX_FILE_BYTES = 350 * 1024;

/** Encrypted DM payload ceiling enforced by the Worker (fits a D1 row with headroom). */
export const DM_ENCRYPTED_PAYLOAD_MAX_CHARS = 1_800_000;
/**
 * Plaintext DM payload budget checked on the client before encrypting. Encryption + base64
 * grows the payload by ~4/3, so this keeps the encrypted payload under the Worker ceiling.
 */
export const DM_PLAINTEXT_PAYLOAD_MAX_CHARS = 1_300_000;

/** Combined post attachment budget (all images + file data URLs). */
export const POST_ATTACHMENTS_TOTAL_MAX_CHARS = 1_600_000;
/** Combined budget for a post's images alone. */
export const POST_IMAGES_TOTAL_MAX_CHARS = 1_500_000;

/** Non-image file types that may be attached (downloaded only — never rendered inline). */
export const ALLOWED_FILE_TYPES: Record<string, string> = {
  'application/pdf': 'PDF',
  'text/plain': 'Text',
  'text/markdown': 'Markdown',
  'text/csv': 'CSV',
  'application/json': 'JSON',
  'text/css': 'CSS',
  'application/zip': 'ZIP',
  'application/x-zip-compressed': 'ZIP',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint',
};

/** Extension fallback when a browser reports an empty or generic MIME type. */
export const FILE_EXTENSION_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  json: 'application/json',
  css: 'text/css',
  zip: 'application/zip',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

/** Accept attribute for file pickers (images + the allowed file types). */
export const FILE_INPUT_ACCEPT = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  ...Object.keys(ALLOWED_FILE_TYPES),
  ...Object.keys(FILE_EXTENSION_TYPES).map((ext) => `.${ext}`),
].join(',');

export interface FileAttachmentData {
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
}

const IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function isImageDataUrl(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_IMAGE_DATA_URL_CHARS && IMAGE_DATA_URL_RE.test(value);
}

export function isImageMimeType(mime: string): boolean {
  return /^image\/(png|jpeg|jpg|webp|gif)$/i.test(String(mime || ''));
}

/** Resolve a safe MIME type for a file (by declared type, else by extension). Null = not allowed. */
export function resolveAllowedFileType(name: string, declaredType: string): string | null {
  const declared = String(declaredType || '').toLowerCase().split(';')[0].trim();
  if (declared && ALLOWED_FILE_TYPES[declared]) return declared;
  const ext = String(name || '').toLowerCase().split('.').pop() || '';
  return FILE_EXTENSION_TYPES[ext] || null;
}

export function describeFileType(mimeType: string): string {
  return ALLOWED_FILE_TYPES[String(mimeType || '').toLowerCase()] || 'File';
}

export function formatBytes(bytes: number): string {
  const n = Math.max(0, Number(bytes) || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10 * 1024 ? 1 : 0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Clean a user-supplied file name for display/download (no paths, control chars, or huge names). */
export function sanitizeFileName(name: string): string {
  const base = String(name || 'file').split(/[\\/]/).pop() || 'file';
  // eslint-disable-next-line no-control-regex
  const cleaned = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, '').trim().slice(0, 120);
  return cleaned || 'file';
}

/**
 * Validate a non-image file attachment (shape, allowed type, size, and that the data URL's
 * MIME type matches). Returns the sanitized attachment or an error message.
 */
export function validateFileAttachment(
  raw: any
): { ok: true; file: FileAttachmentData } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'Invalid file attachment.' };
  const name = sanitizeFileName(String(raw.name || ''));
  const mimeType = resolveAllowedFileType(name, String(raw.mimeType || ''));
  if (!mimeType) {
    return { ok: false, error: `"${name}" is not a supported file type.` };
  }
  const dataUrl = String(raw.dataUrl || '');
  const prefix = `data:${mimeType};base64,`;
  if (!dataUrl.startsWith(prefix) || !/^[A-Za-z0-9+/=]*$/.test(dataUrl.slice(prefix.length))) {
    return { ok: false, error: `"${name}" could not be read as a ${describeFileType(mimeType)} file.` };
  }
  const base64Len = dataUrl.length - prefix.length;
  const decodedBytes = Math.floor((base64Len * 3) / 4);
  if (decodedBytes > MAX_FILE_BYTES) {
    return { ok: false, error: `"${name}" is larger than the ${formatBytes(MAX_FILE_BYTES)} file limit.` };
  }
  return { ok: true, file: { name, mimeType, size: decodedBytes, dataUrl } };
}

/**
 * Plan how many new attachments fit under the limits. Returns the accepted counts plus a
 * human-readable message for anything that would exceed a limit (never silently dropped:
 * callers show the message and add nothing beyond the accepted counts).
 */
export function planAttachmentAdd(
  current: { images: number; files: number },
  incoming: { images: number; files: number },
  limits: AttachmentLimits,
  contextLabel: string
): { acceptImages: number; acceptFiles: number; message: string | null } {
  const roomImages = Math.max(0, limits.maxImages - current.images);
  const roomFiles = Math.max(0, limits.maxFiles - current.files);
  const acceptImages = Math.min(roomImages, incoming.images);
  const acceptFiles = Math.min(roomFiles, incoming.files);
  const problems: string[] = [];
  if (incoming.images > roomImages) {
    problems.push(
      `${limits.maxImages} image${limits.maxImages === 1 ? '' : 's'}`
    );
  }
  if (incoming.files > roomFiles) {
    problems.push(`${limits.maxFiles} file${limits.maxFiles === 1 ? '' : 's'}`);
  }
  const message = problems.length
    ? `${contextLabel} can include at most ${problems.join(' and ')}. ` +
      `${incoming.images - acceptImages + (incoming.files - acceptFiles)} attachment(s) were not added.`
    : null;
  return { acceptImages, acceptFiles, message };
}

/**
 * Server-side validation for a Community Post's attachments.
 * Accepts the new `images` array (and legacy single `imageDataUrl`) plus an optional `file`.
 */
export function validatePostAttachments(body: any):
  | { ok: true; images: string[]; file: FileAttachmentData | null }
  | { ok: false; error: string } {
  const rawImages: unknown[] = Array.isArray(body?.images)
    ? body.images
    : body?.imageDataUrl
      ? [body.imageDataUrl]
      : [];
  const images = rawImages
    .map((img) => (typeof img === 'string' ? img.trim() : ''))
    .filter((img) => img !== '');
  if (images.length > POST_ATTACHMENT_LIMITS.maxImages) {
    return { ok: false, error: `Posts can include at most ${POST_ATTACHMENT_LIMITS.maxImages} images.` };
  }
  for (const img of images) {
    if (!isImageDataUrl(img)) {
      return {
        ok: false,
        error: 'Invalid or oversized image attachment. Upload PNG, JPEG, WebP, or GIF images under 500 KB each.',
      };
    }
  }
  const imagesTotal = images.reduce((sum, img) => sum + img.length, 0);
  if (imagesTotal > POST_IMAGES_TOTAL_MAX_CHARS) {
    return { ok: false, error: 'The attached images are too large together. Remove one or use smaller images.' };
  }

  const rawFiles: unknown[] = Array.isArray(body?.files) ? body.files : body?.file ? [body.file] : [];
  if (rawFiles.length > POST_ATTACHMENT_LIMITS.maxFiles) {
    return { ok: false, error: `Posts can include at most ${POST_ATTACHMENT_LIMITS.maxFiles} file.` };
  }
  let file: FileAttachmentData | null = null;
  if (rawFiles.length === 1) {
    const checked = validateFileAttachment(rawFiles[0]);
    if (!checked.ok) return checked;
    file = checked.file;
  }
  if (imagesTotal + (file ? file.dataUrl.length : 0) > POST_ATTACHMENTS_TOTAL_MAX_CHARS) {
    return { ok: false, error: 'The attachments are too large together. Remove one or use smaller files.' };
  }
  return { ok: true, images, file };
}

/** Parse a stored post images_json column (with legacy image_data_url fallback). */
export function parseStoredPostImages(imagesJson: unknown, legacyImage: unknown): string[] {
  let list: string[] = [];
  if (typeof imagesJson === 'string' && imagesJson.trim()) {
    try {
      const parsed = JSON.parse(imagesJson);
      if (Array.isArray(parsed)) list = parsed.filter((x) => typeof x === 'string' && x);
    } catch {
      list = [];
    }
  }
  if (list.length === 0 && typeof legacyImage === 'string' && legacyImage) {
    list = [legacyImage];
  }
  return list;
}

/** Parse a stored post file_json column. */
export function parseStoredPostFile(fileJson: unknown): FileAttachmentData | null {
  if (typeof fileJson !== 'string' || !fileJson.trim()) return null;
  try {
    const parsed = JSON.parse(fileJson);
    const checked = validateFileAttachment(parsed);
    return checked.ok ? checked.file : null;
  } catch {
    return null;
  }
}
