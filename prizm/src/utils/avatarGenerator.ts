import { synthesizeMoodPalette } from './prizmIntelligence.ts';

export const AVATAR_BORDER_RADIUS_PERCENT = 20;
export const AVATAR_MAX_DATA_URL_LENGTH = 250000;
export const POST_IMAGE_MAX_DATA_URL_LENGTH = 500000;
export const AVATAR_MIN_ZOOM = 1;
export const AVATAR_MAX_ZOOM = 3;

export interface CropLayoutInput {
  imageWidth: number;
  imageHeight: number;
  cropSize: number;
  zoom: number;
  panX: number;
  panY: number;
}

export interface CropLayoutResult {
  zoom: number;
  baseScale: number;
  totalScale: number;
  renderedWidth: number;
  renderedHeight: number;
  panX: number;
  panY: number;
  maxPanX: number;
  maxPanY: number;
  offsetX: number;
  offsetY: number;
  sx: number;
  sy: number;
  sWidth: number;
  sHeight: number;
}

function clampNumber(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

/**
 * Computes cover-scaled display geometry, clamped pan bounds, and natural-pixel
 * source crop rect so interactive preview and offscreen canvas export match 1:1.
 */
export function computeCropLayout(input: CropLayoutInput): CropLayoutResult {
  const rawZoom = Number.isFinite(input?.zoom) ? input.zoom : AVATAR_MIN_ZOOM;
  const zoom = clampNumber(rawZoom, AVATAR_MIN_ZOOM, AVATAR_MAX_ZOOM);

  const imageWidth = input?.imageWidth;
  const imageHeight = input?.imageHeight;
  const cropSize = input?.cropSize;

  if (
    !Number.isFinite(imageWidth) ||
    !Number.isFinite(imageHeight) ||
    !Number.isFinite(cropSize) ||
    imageWidth <= 0 ||
    imageHeight <= 0 ||
    cropSize <= 0
  ) {
    return {
      zoom,
      baseScale: 0,
      totalScale: 0,
      renderedWidth: 0,
      renderedHeight: 0,
      panX: 0,
      panY: 0,
      maxPanX: 0,
      maxPanY: 0,
      offsetX: 0,
      offsetY: 0,
      sx: 0,
      sy: 0,
      sWidth: 0,
      sHeight: 0,
    };
  }

  const baseScale = Math.max(cropSize / imageWidth, cropSize / imageHeight);
  const totalScale = baseScale * zoom;
  const renderedWidth = imageWidth * totalScale;
  const renderedHeight = imageHeight * totalScale;

  const maxPanX = Math.max(0, (renderedWidth - cropSize) / 2);
  const maxPanY = Math.max(0, (renderedHeight - cropSize) / 2);

  const rawPanX = Number.isFinite(input.panX) ? input.panX : 0;
  const rawPanY = Number.isFinite(input.panY) ? input.panY : 0;
  const panX = clampNumber(rawPanX, -maxPanX, maxPanX);
  const panY = clampNumber(rawPanY, -maxPanY, maxPanY);

  const offsetX = (cropSize - renderedWidth) / 2 + panX;
  const offsetY = (cropSize - renderedHeight) / 2 + panY;

  const sWidth = Math.min(imageWidth, cropSize / totalScale);
  const sHeight = Math.min(imageHeight, cropSize / totalScale);
  const sx = Math.max(0, Math.min(imageWidth - sWidth, -offsetX / totalScale));
  const sy = Math.max(0, Math.min(imageHeight - sHeight, -offsetY / totalScale));

  return {
    zoom,
    baseScale,
    totalScale,
    renderedWidth,
    renderedHeight,
    panX,
    panY,
    maxPanX,
    maxPanY,
    offsetX,
    offsetY,
    sx,
    sy,
    sWidth,
    sHeight,
  };
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generates a deterministic, crisp geometric prism SVG avatar data URL
 * from any text prompt with zero external API keys.
 */
export function generatePromptAvatarSvg(promptText: string = 'Prizm Explorer'): string {
  const prompt = String(promptText || '').trim() || 'Prizm Explorer';
  const synth = synthesizeMoodPalette(prompt);
  const [c0, c1, c2, c3, c4] = synth.colors;
  const seed = hashStr(prompt);
  const angle = seed % 360;
  const facetX = 56 + ((seed >>> 4) % 18);
  const facetY = 30 + ((seed >>> 8) % 18);
  const orbX = 88 + ((seed >>> 12) % 24);
  const orbY = 34 + ((seed >>> 16) % 24);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="256" height="256">
  <defs>
    <linearGradient id="bg" gradientTransform="rotate(${angle} 0.5 0.5)">
      <stop offset="0%" stop-color="${c0}" />
      <stop offset="100%" stop-color="${c1}" />
    </linearGradient>
    <linearGradient id="facetA" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c2}" />
      <stop offset="100%" stop-color="${c3}" />
    </linearGradient>
    <linearGradient id="facetB" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${c3}" />
      <stop offset="100%" stop-color="${c4}" />
    </linearGradient>
  </defs>
  <rect width="128" height="128" fill="url(#bg)" />
  <circle cx="${orbX}" cy="${orbY}" r="36" fill="${c2}" fill-opacity="0.28" />
  <polygon points="64,18 ${108 - (seed % 10)},98 20,${96 + (seed % 8)}" fill="url(#facetA)" fill-opacity="0.92" />
  <polygon points="64,18 ${108 - (seed % 10)},98 ${facetX},${facetY + 34}" fill="url(#facetB)" fill-opacity="0.86" />
  <polygon points="64,18 ${facetX},${facetY + 34} 20,${96 + (seed % 8)}" fill="${c4}" fill-opacity="0.24" />
  <rect x="2" y="2" width="124" height="124" rx="24" fill="none" stroke="${c4}" stroke-opacity="0.25" stroke-width="2" />
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Validates an uploaded File/Blob and reads it into an image Data URL.
 */
export function readImageFileAsDataUrl(file: File | Blob | null | undefined): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please choose a valid PNG, JPG, or WebP image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

/**
 * Renders the cropped image region onto an offscreen square canvas and encodes
 * WebP/JPEG within AVATAR_MAX_DATA_URL_LENGTH for direct D1 profile storage.
 */
export function renderCroppedAvatarDataUrl(
  img: HTMLImageElement,
  layout: CropLayoutResult,
  targetSize: number = 256
): string {
  if (!img || layout.sWidth <= 0 || layout.sHeight <= 0) {
    throw new Error('Invalid crop dimensions or unloaded image.');
  }

  const initialSize = Math.max(32, Math.round(Number.isFinite(targetSize) ? targetSize : 256));
  const candidateSizes = [initialSize, ...[256, 192, 128].filter((s) => s < initialSize)];
  const encodings: Array<{ mime: string; quality: number }> = [
    { mime: 'image/webp', quality: 0.86 },
    { mime: 'image/webp', quality: 0.76 },
    { mime: 'image/jpeg', quality: 0.84 },
    { mime: 'image/jpeg', quality: 0.74 },
  ];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  for (const size of candidateSizes) {
    canvas.width = size;
    canvas.height = size;
    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      img,
      layout.sx,
      layout.sy,
      layout.sWidth,
      layout.sHeight,
      0,
      0,
      size,
      size
    );

    for (const enc of encodings) {
      const dataUrl = canvas.toDataURL(enc.mime, enc.quality);
      if (dataUrl.startsWith(`data:${enc.mime}`) && dataUrl.length <= AVATAR_MAX_DATA_URL_LENGTH) {
        return dataUrl;
      }
    }
  }

  // Final compact fallback if an ultra-noisy source exceeds budget at 128px
  const fallbackSize = 96;
  canvas.width = fallbackSize;
  canvas.height = fallbackSize;
  ctx.clearRect(0, 0, fallbackSize, fallbackSize);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    img,
    layout.sx,
    layout.sy,
    layout.sWidth,
    layout.sHeight,
    0,
    0,
    fallbackSize,
    fallbackSize
  );
  const fallbackUrl = canvas.toDataURL('image/jpeg', 0.65);
  if (fallbackUrl.length <= AVATAR_MAX_DATA_URL_LENGTH) {
    return fallbackUrl;
  }

  throw new Error('Avatar image could not be compressed within profile storage limits.');
}

/**
 * Resizes & compresses any uploaded user image into a compact 256x256 Data URL
 * so avatars store directly in Cloudflare D1 without needing R2 object storage.
 */
export async function compressImageFileToDataUrl(
  file: File | Blob | null | undefined,
  targetSize: number = 256
): Promise<string> {
  const dataUrl = await readImageFileAsDataUrl(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
    el.onload = () => resolve(el);
    el.src = dataUrl;
  });

  const imageWidth = img.naturalWidth || img.width;
  const imageHeight = img.naturalHeight || img.height;
  const layout = computeCropLayout({
    imageWidth,
    imageHeight,
    cropSize: targetSize,
    zoom: AVATAR_MIN_ZOOM,
    panX: 0,
    panY: 0,
  });

  return renderCroppedAvatarDataUrl(img, layout, targetSize);
}

/**
 * Compresses an uploaded image file for a Community Feed post while preserving
 * its natural aspect ratio (downscaling proportionally only if width or height
 * exceeds maxDimension) and keeping the base64 Data URL within POST_IMAGE_MAX_DATA_URL_LENGTH.
 */
export async function compressPostImageFileToDataUrl(
  file: File | Blob | null | undefined,
  maxDimension: number = 1200,
  maxChars: number = POST_IMAGE_MAX_DATA_URL_LENGTH
): Promise<string> {
  // Callers sending several images at once pass a smaller per-image budget so the whole
  // message/post stays within the database row size.
  const budget = Math.max(20000, Math.min(POST_IMAGE_MAX_DATA_URL_LENGTH, Math.round(maxChars)));
  const dataUrl = await readImageFileAsDataUrl(file);
  if (
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(dataUrl) &&
    dataUrl.length <= budget &&
    file?.type === 'image/gif'
  ) {
    return dataUrl;
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
    el.onload = () => resolve(el);
    el.src = dataUrl;
  });

  const naturalWidth = Math.max(1, img.naturalWidth || img.width || 1);
  const naturalHeight = Math.max(1, img.naturalHeight || img.height || 1);
  const initialMax = Math.max(32, Math.round(Number.isFinite(maxDimension) ? maxDimension : 1200));
  const candidateMaxDims = [initialMax, ...[960, 720, 540, 384, 256].filter((d) => d < initialMax)];
  const encodings: Array<{ mime: string; quality?: number }> = [
    { mime: 'image/webp', quality: 0.86 },
    { mime: 'image/webp', quality: 0.75 },
    { mime: 'image/jpeg', quality: 0.84 },
    { mime: 'image/jpeg', quality: 0.72 },
    { mime: 'image/png' },
  ];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  for (const maxDim of candidateMaxDims) {
    const scale = Math.min(1, maxDim / Math.max(naturalWidth, naturalHeight));
    const width = Math.max(1, Math.round(naturalWidth * scale));
    const height = Math.max(1, Math.round(naturalHeight * scale));
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, naturalWidth, naturalHeight, 0, 0, width, height);

    for (const enc of encodings) {
      const encoded =
        enc.quality !== undefined ? canvas.toDataURL(enc.mime, enc.quality) : canvas.toDataURL(enc.mime);
      if (encoded.startsWith(`data:${enc.mime}`) && encoded.length <= budget) {
        return encoded;
      }
    }
  }

  throw new Error(
    `Image could not be compressed within the ${Math.round(budget / 1000)} KB attachment limit.`
  );
}
