import { synthesizeMoodPalette } from './prizmIntelligence.ts';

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
  const angle = (seed % 360);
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
  <rect width="128" height="128" rx="64" fill="url(#bg)" />
  <circle cx="${orbX}" cy="${orbY}" r="36" fill="${c2}" fill-opacity="0.28" />
  <polygon points="64,18 ${108 - (seed % 10)},98 20,${96 + (seed % 8)}" fill="url(#facetA)" fill-opacity="0.92" />
  <polygon points="64,18 ${108 - (seed % 10)},98 ${facetX},${facetY + 34}" fill="url(#facetB)" fill-opacity="0.86" />
  <polygon points="64,18 ${facetX},${facetY + 34} 20,${96 + (seed % 8)}" fill="${c4}" fill-opacity="0.24" />
  <circle cx="64" cy="64" r="62" fill="none" stroke="${c4}" stroke-opacity="0.25" stroke-width="2" />
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Resizes & compresses any uploaded user image into a compact 256x256 Data URL
 * so avatars store directly in Cloudflare D1 without needing R2 object storage.
 */
export function compressImageFileToDataUrl(file: any, targetSize: number = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please choose a valid PNG, JPG, or WebP image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D context unavailable.'));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = Math.max(0, Math.floor((img.width - side) / 2));
        const sy = Math.max(0, Math.floor((img.height - side) / 2));
        ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

        // Prefer compact WebP; fallback cleanly to JPEG
        let dataUrl = canvas.toDataURL('image/webp', 0.84);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
