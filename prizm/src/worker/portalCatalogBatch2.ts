import type { PortalCatalogItemDefinition } from './portalCatalog.ts';

/**
 * Batch 2 of the 120-product catalog (src/data/marketplaceCatalog.ts): the last three Snippets and
 * thirteen CLI Tools. Server-only, like portalCatalog.ts. Behaviour is tested in
 * tests/suites/marketplaceBatch2.test.ts. Prices are placeholders until the owner approves them.
 */
export const MARKETPLACE_ITEMS_BATCH_2: readonly PortalCatalogItemDefinition[] = [
  {
    id: "svg-optimization-utility",
    title: "SVG Optimization Utility",
    label: "SVG Optimizer - Prizm",
    category: 'snippet',
    description: "Cleans SVG markup, removes unnecessary metadata, simplifies attributes, and prepares assets for production use.",
    tagline: "Smaller, cleaner SVG markup with ids and titles kept where they matter.",
    badge: "Package · SVG",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM"],
    tags: ["svg", "optimize", "icons"],
    previewColors: ["#31394D", "#65BFA5", "#F6F7F9"],
    files: {
      "package.json": `{
  "name": "@prizm-color/svg-optimize",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/svgOptimize.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/svgOptimize.js": `// SVG Optimization - Prizm
// Cleans SVG markup with plain string passes, so it runs in browsers, Node and workers alike.

const EDITOR_PREFIXES = ['sodipodi', 'inkscape', 'sketch', 'serif', 'figma'];
const EDITOR_NAMESPACES = /^xmlns:(sodipodi|inkscape|sketch|serif|figma|dc|cc|rdf)$/;
const DROP_ATTRS = new Set(['xml:space', 'enable-background', 'version', 'data-name', 'xmlns:xlink']);
const NUMERIC_ATTRS = new Set([
  'd', 'points', 'transform', 'viewBox', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
  'width', 'height', 'stroke-width', 'offset', 'opacity', 'fill-opacity', 'stroke-opacity', 'fx', 'fy',
]);

const byteLength = (s) => new TextEncoder().encode(s).length;

// Rounds every decimal in a value to the given precision and drops trailing zeros.
export function roundNumbers(value, precision = 3) {
  return value.replace(/-?\\d*\\.\\d+(?:e[-+]?\\d+)?/gi, (n) => {
    const r = Number(Number(n).toFixed(precision));
    return Object.is(r, -0) ? '0' : String(r);
  });
}

function cleanAttributes(attrs, keepIds, options) {
  let out = '';
  // SVG is XML, so every attribute has a quoted value.
  for (const m of attrs.matchAll(/([\\w:.-]+)\\s*=\\s*(?:"([^"]*)"|'([^']*)')/g)) {
    const name = m[1];
    let value = m[2] ?? m[3] ?? '';
    const prefix = name.split(':')[0];
    if (EDITOR_PREFIXES.includes(prefix) || EDITOR_NAMESPACES.test(name) || DROP_ATTRS.has(name)) continue;
    // xlink:href is only needed when something still uses the xlink prefix; keep it but note it.
    if (name === 'id' && options.removeUnusedIds && !keepIds.has(value)) continue;
    if (name === 'style' && !value.trim()) continue;
    if (NUMERIC_ATTRS.has(name)) value = roundNumbers(value, options.precision);
    out += \` \${name}="\${value.replace(/"/g, '&quot;')}"\`;
  }
  return out;
}

/**
 * Optimizes SVG markup. Options:
 *  precision (3)          decimals kept in coordinates and numeric attributes
 *  removeTitle (false)    drop <title>; keep it when the SVG needs an accessible name
 *  removeUnusedIds (true) drop ids nothing refers to
 * Returns { svg, before, after, savedBytes, savedPercent }.
 */
export function optimizeSvg(input, options = {}) {
  const o = { precision: 3, removeTitle: false, removeUnusedIds: true, ...options };
  let s = String(input);
  const before = byteLength(s);

  // Prolog, comments and editor data
  s = s.replace(/<\\?xml[\\s\\S]*?\\?>/g, '').replace(/<!DOCTYPE[\\s\\S]*?>/gi, '').replace(/<!--[\\s\\S]*?-->/g, '');
  s = s.replace(/<metadata[\\s\\S]*?<\\/metadata>/gi, '').replace(/<metadata\\b[^>]*\\/>/gi, '');
  for (const p of EDITOR_PREFIXES) {
    s = s.replace(new RegExp(\`<\${p}:([\\\\w-]+)\\\\b[^>]*\\\\/>\`, 'g'), '');
    s = s.replace(new RegExp(\`<\${p}:([\\\\w-]+)\\\\b[^>]*>[\\\\s\\\\S]*?<\\\\/\${p}:\\\\1>\`, 'g'), '');
  }
  if (o.removeTitle) s = s.replace(/<title\\b[^>]*>[\\s\\S]*?<\\/title>/gi, '');

  // Any "#name" left in the document may be a reference (url(#a), href="#a", CSS #a), so those ids stay.
  const keepIds = new Set([...s.matchAll(/#([A-Za-z_][\\w.:-]*)/g)].map((m) => m[1]));

  // Attributes on every start tag
  s = s.replace(/<([A-Za-z][\\w:.-]*)((?:\\s+[\\w:.-]+\\s*=\\s*(?:"[^"]*"|'[^']*'))*)\\s*(\\/?)>/g, (_m, tag, attrs, self) => {
    return \`<\${tag}\${cleanAttributes(attrs, keepIds, o)}\${self ? '/' : ''}>\`;
  });

  // Empty groups and defs, repeated until nothing changes (nested empties)
  let prev;
  do {
    prev = s;
    s = s.replace(/<g\\b[^>]*\\/>/g, '').replace(/<g\\b[^>]*>\\s*<\\/g>/g, '').replace(/<defs\\b[^>]*\\/>/g, '').replace(/<defs\\b[^>]*>\\s*<\\/defs>/g, '');
  } while (s !== prev);

  // Indentation between tags; spaces inside a line are kept because <text> can need them
  s = s.replace(/>\\s*\\n\\s*</g, '><').trim();

  const after = byteLength(s);
  return { svg: s, before, after, savedBytes: before - after, savedPercent: before ? Math.round(((before - after) / before) * 1000) / 10 : 0 };
}`,
      "README.md": `# SVG Optimization Utility

Cleans SVG markup for production. Plain string passes, so it runs in browsers, Node and workers.

\`\`\`js
import { optimizeSvg } from '@prizm-color/svg-optimize';

const { svg, before, after, savedPercent } = optimizeSvg(source, { precision: 2 });
\`\`\`

## What it removes
- XML prolog, doctype, comments and \`<metadata>\`
- Editor data from Inkscape, Sodipodi, Sketch, Serif and Figma (elements, attributes and namespaces)
- \`version\`, \`xml:space\`, \`enable-background\`, \`data-name\` and empty \`style\`
- Ids nothing refers to (anything still named with \`#id\` anywhere is kept)
- Empty \`<g>\` and \`<defs>\`, and indentation between tags

Numbers in coordinates and sizes are rounded to \`precision\` decimals (default 3).

## Options
- \`precision\`: decimals to keep (3)
- \`removeTitle\`: also drop \`<title>\`; leave it off when the SVG needs an accessible name (false)
- \`removeUnusedIds\`: (true)

It does not merge paths or rewrite path data; for that level, use a full optimizer such as SVGO.`,
    },
  },
  {
    id: "image-metadata-extractor",
    title: "Image Metadata Extractor",
    label: "Image Metadata - Prizm",
    category: 'snippet',
    description: "Retrieves image dimensions, MIME types, file sizes, EXIF metadata where available, and other image properties.",
    tagline: "Size, type and EXIF from image bytes, without decoding the image.",
    badge: "Package · Images",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["JavaScript ESM", "EXIF"],
    tags: ["images", "exif", "metadata"],
    previewColors: ["#5B9BF8", "#31394D", "#E89378"],
    files: {
      "package.json": `{
  "name": "@prizm-color/image-metadata",
  "version": "1.0.0",
  "type": "module",
  "exports": "./src/imageMetadata.js",
  "files": [
    "src"
  ],
  "sideEffects": false
}`,
      "src/imageMetadata.js": `// Image Metadata - Prizm
// Reads size, type and EXIF details straight from image bytes. No decoding, no canvas.

const EXIF_TAGS = {
  0x010f: 'make', 0x0110: 'model', 0x0112: 'orientation', 0x0131: 'software', 0x0132: 'modifiedAt',
  0x9003: 'takenAt', 0x829a: 'exposureTime', 0x829d: 'fNumber', 0x8827: 'iso', 0x920a: 'focalLength', 0xa434: 'lens',
};
const EXIF_POINTER = 0x8769;
const GPS_POINTER = 0x8825;

const ascii = (b, start, len) => String.fromCharCode(...b.subarray(start, start + len));

function toBytes(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  throw new TypeError('Expected a Uint8Array or ArrayBuffer');
}

// --- EXIF (a TIFF structure inside the JPEG APP1 segment) ---

function readIfd(view, tiff, offset, little, out, depth = 0) {
  if (depth > 2 || offset + 2 > view.byteLength) return;
  const count = view.getUint16(offset, little);
  for (let i = 0; i < count; i++) {
    const e = offset + 2 + i * 12;
    if (e + 12 > view.byteLength) return;
    const tag = view.getUint16(e, little);
    const type = view.getUint16(e + 2, little);
    const n = view.getUint32(e + 4, little);
    const size = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }[type] || 1;
    const at = n * size <= 4 ? e + 8 : tiff + view.getUint32(e + 8, little);
    if (tag === GPS_POINTER) out.hasGps = true;
    if (tag === EXIF_POINTER) {
      readIfd(view, tiff, tiff + view.getUint32(e + 8, little), little, out, depth + 1);
      continue;
    }
    const key = EXIF_TAGS[tag];
    if (!key || at + n * size > view.byteLength) continue;
    if (type === 2) out[key] = ascii(new Uint8Array(view.buffer, view.byteOffset), at, n).replace(/\\0+$/, '').trim();
    else if (type === 3) out[key] = view.getUint16(at, little);
    else if (type === 4) out[key] = view.getUint32(at, little);
    else if (type === 5 || type === 10) {
      const num = type === 5 ? view.getUint32(at, little) : view.getInt32(at, little);
      const den = type === 5 ? view.getUint32(at + 4, little) : view.getInt32(at + 4, little);
      out[key] = den ? num / den : null;
    }
  }
}

export function parseExif(bytes) {
  const b = toBytes(bytes);
  if (ascii(b, 0, 6) !== 'Exif\\0\\0') return null;
  const view = new DataView(b.buffer, b.byteOffset + 6, b.byteLength - 6);
  const order = view.getUint16(0, false);
  if (order !== 0x4949 && order !== 0x4d4d) return null;
  const little = order === 0x4949;
  const out = { hasGps: false };
  readIfd(view, 0, view.getUint32(4, little), little, out);
  return out;
}

// --- Formats ---

function png(b, v) {
  return { mime: 'image/png', width: v.getUint32(16), height: v.getUint32(20), bitDepth: b[24], hasAlpha: b[25] === 4 || b[25] === 6 };
}

function jpeg(b, v) {
  const info = { mime: 'image/jpeg', width: null, height: null, exif: null };
  let p = 2;
  while (p + 4 <= b.length) {
    if (b[p] !== 0xff) { p++; continue; }
    const marker = b[p + 1];
    if (marker === 0xd9 || marker === 0xda) break; // end of image or start of scan
    const len = v.getUint16(p + 2);
    if (marker === 0xe1 && !info.exif) info.exif = parseExif(b.subarray(p + 4, p + 2 + len));
    // Start-of-frame markers carry the size; C4, C8 and CC are other segments.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      info.height = v.getUint16(p + 5);
      info.width = v.getUint16(p + 7);
      info.progressive = marker === 0xc2;
    }
    p += 2 + len;
  }
  return info;
}

function webp(b, v) {
  const chunk = ascii(b, 12, 4);
  if (chunk === 'VP8X') return { mime: 'image/webp', width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)), hasAlpha: Boolean(b[20] & 0x10), animated: Boolean(b[20] & 0x02) };
  if (chunk === 'VP8L') {
    const bits = v.getUint32(21, true);
    return { mime: 'image/webp', width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1, lossless: true };
  }
  return { mime: 'image/webp', width: v.getUint16(26, true) & 0x3fff, height: v.getUint16(28, true) & 0x3fff };
}

function avif(b, v) {
  // The 'ispe' box holds the image size.
  for (let p = 0; p + 20 <= b.length; p++) {
    if (b[p] === 0x69 && ascii(b, p, 4) === 'ispe') return { mime: 'image/avif', width: v.getUint32(p + 8), height: v.getUint32(p + 12) };
  }
  return { mime: 'image/avif', width: null, height: null };
}

function svg(b) {
  const text = new TextDecoder().decode(b.subarray(0, 4096));
  const tag = /<svg\\b[^>]*>/i.exec(text)?.[0] || '';
  const attr = (n) => new RegExp(\`\\\\s\${n}\\\\s*=\\\\s*["']([^"']+)["']\`, 'i').exec(tag)?.[1];
  const box = attr('viewBox')?.trim().split(/[\\s,]+/).map(Number);
  const num = (s) => (s && /^[\\d.]+(px)?$/.test(s) ? parseFloat(s) : null);
  return { mime: 'image/svg+xml', width: num(attr('width')) ?? box?.[2] ?? null, height: num(attr('height')) ?? box?.[3] ?? null, viewBox: box || null };
}

/** Reads metadata from image bytes. Returns null when the format isn't recognised. */
export function getImageMetadata(input) {
  const b = toBytes(input);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let info = null;
  if (b.length >= 26 && b[0] === 0x89 && ascii(b, 1, 3) === 'PNG') info = png(b, v);
  else if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) info = jpeg(b, v);
  else if (b.length >= 10 && ascii(b, 0, 4) === 'GIF8') info = { mime: 'image/gif', width: v.getUint16(6, true), height: v.getUint16(8, true) };
  else if (b.length >= 30 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') info = webp(b, v);
  else if (b.length >= 26 && ascii(b, 0, 2) === 'BM') info = { mime: 'image/bmp', width: v.getInt32(18, true), height: Math.abs(v.getInt32(22, true)) };
  else if (b.length >= 12 && ascii(b, 4, 4) === 'ftyp' && /avi[fs]/.test(ascii(b, 8, 4))) info = avif(b, v);
  else if (/<svg[\\s>]/i.test(new TextDecoder().decode(b.subarray(0, 1024)))) info = svg(b);
  if (!info) return null;

  info.bytes = b.length;
  // EXIF orientations 5 to 8 rotate the image a quarter turn, so it displays with width and height swapped.
  const o = info.exif?.orientation;
  const swap = o >= 5 && o <= 8;
  info.displayWidth = swap ? info.height : info.width;
  info.displayHeight = swap ? info.width : info.height;
  info.aspectRatio = info.width && info.height ? Math.round((info.displayWidth / info.displayHeight) * 1000) / 1000 : null;
  return info;
}

/** Reads a File or Blob (for example from an <input type="file">) and adds its name and type. */
export async function readImageMetadata(file) {
  const info = getImageMetadata(new Uint8Array(await file.arrayBuffer()));
  if (!info) return null;
  return { ...info, name: file.name ?? null, lastModified: file.lastModified ? new Date(file.lastModified) : null };
}

export function formatBytes(n) {
  if (n < 1024) return \`\${n} B\`;
  const units = ['KB', 'MB', 'GB'];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return \`\${v.toFixed(v < 10 ? 1 : 0)} \${units[i]}\`;
}`,
      "README.md": `# Image Metadata Extractor

Reads image facts straight from the file's bytes: type, width, height, file size and, for JPEG, EXIF.

\`\`\`js
import { readImageMetadata, getImageMetadata, formatBytes } from '@prizm-color/image-metadata';

const info = await readImageMetadata(fileInput.files[0]);
// { mime: 'image/jpeg', width: 4032, height: 3024, displayWidth: 3024, displayHeight: 4032,
//   bytes: 2483120, exif: { make, model, orientation: 6, takenAt, fNumber, iso, hasGps: true }, ... }
formatBytes(info.bytes); // '2.4 MB'

getImageMetadata(uint8Array); // the same, from bytes (Node: readFileSync)
\`\`\`

Formats: PNG, JPEG, GIF, WebP (lossy, lossless and extended), BMP, AVIF and SVG. Unknown formats return \`null\`.

## Notes
- \`displayWidth\` and \`displayHeight\` swap for EXIF orientations 5 to 8, which is how browsers show those photos.
- \`exif.hasGps\` is true when the photo carries a location. Strip it before publishing someone's photo.
- GPS coordinates themselves are not read.
- SVG sizes come from \`width\`/\`height\` in pixels, or the \`viewBox\`.`,
    },
  },
  {
    id: "css-animation-presets",
    title: "CSS Animation Presets",
    label: "Animation Presets - Prizm",
    category: 'snippet',
    description: "Collection of reusable transitions, keyframes, hover effects, entrance animations, and reduced-motion-aware animation utilities.",
    tagline: "Entrance, hover and attention animations that respect reduced motion.",
    badge: "Package · Motion",
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["CSS", "Web Animations API"],
    tags: ["animation", "css", "motion", "a11y"],
    previewColors: ["#8B75C9", "#E89378", "#5B9BF8"],
    files: {
      "package.json": `{
  "name": "@prizm-color/animation-presets",
  "version": "1.0.0",
  "type": "module",
  "exports": {
    ".": "./src/animate.js",
    "./animations.css": "./src/animations.css"
  },
  "files": [
    "src"
  ],
  "sideEffects": [
    "./src/animations.css"
  ]
}`,
      "src/animations.css": `/* CSS Animation Presets - Prizm */
/* Every preset moves only transform and opacity, so it stays smooth. Reduced motion is at the end. */

:root {
  --pz-duration-fast: 150ms;
  --pz-duration: 240ms;
  --pz-duration-slow: 420ms;
  --pz-ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --pz-ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --pz-ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --pz-distance: 12px;
  --pz-delay: 0ms;
}

/* Keyframes */
@keyframes pz-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes pz-fade-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes pz-slide-up { from { opacity: 0; transform: translateY(var(--pz-distance)); } to { opacity: 1; transform: none; } }
@keyframes pz-slide-down { from { opacity: 0; transform: translateY(calc(var(--pz-distance) * -1)); } to { opacity: 1; transform: none; } }
@keyframes pz-slide-left { from { opacity: 0; transform: translateX(var(--pz-distance)); } to { opacity: 1; transform: none; } }
@keyframes pz-slide-right { from { opacity: 0; transform: translateX(calc(var(--pz-distance) * -1)); } to { opacity: 1; transform: none; } }
@keyframes pz-scale-in { from { opacity: 0; transform: scale(0.94); } to { opacity: 1; transform: none; } }
@keyframes pz-pop { 0% { transform: scale(1); } 40% { transform: scale(1.08); } 100% { transform: scale(1); } }
@keyframes pz-shake { 0%, 100% { transform: none; } 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
@keyframes pz-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
@keyframes pz-spin { to { transform: rotate(360deg); } }

/* Entrance and exit classes */
.pz-fade-in { animation: pz-fade-in var(--pz-duration) var(--pz-ease-out) var(--pz-delay) both; }
.pz-fade-out { animation: pz-fade-out var(--pz-duration-fast) ease-in var(--pz-delay) both; }
.pz-slide-up { animation: pz-slide-up var(--pz-duration) var(--pz-ease-out) var(--pz-delay) both; }
.pz-slide-down { animation: pz-slide-down var(--pz-duration) var(--pz-ease-out) var(--pz-delay) both; }
.pz-slide-left { animation: pz-slide-left var(--pz-duration) var(--pz-ease-out) var(--pz-delay) both; }
.pz-slide-right { animation: pz-slide-right var(--pz-duration) var(--pz-ease-out) var(--pz-delay) both; }
.pz-scale-in { animation: pz-scale-in var(--pz-duration) var(--pz-ease-spring) var(--pz-delay) both; }

/* Attention */
.pz-pop { animation: pz-pop var(--pz-duration-slow) var(--pz-ease-out); }
.pz-shake { animation: pz-shake 360ms var(--pz-ease-in-out); }
.pz-pulse { animation: pz-pulse 1.6s var(--pz-ease-in-out) infinite; }
.pz-spin { animation: pz-spin 0.9s linear infinite; }

/* Stagger children: set --pz-stagger on the parent */
.pz-stagger > * { --pz-delay: calc(var(--pz-index, 0) * var(--pz-stagger, 60ms)); }

/* Hover and press effects */
.pz-hover-lift { transition: transform var(--pz-duration-fast) var(--pz-ease-out); }
.pz-hover-lift:hover { transform: translateY(-2px); }
.pz-hover-grow { transition: transform var(--pz-duration-fast) var(--pz-ease-out); }
.pz-hover-grow:hover { transform: scale(1.03); }
.pz-hover-dim { transition: opacity var(--pz-duration-fast) ease; }
.pz-hover-dim:hover { opacity: 0.8; }
.pz-press { transition: transform 90ms ease; }
.pz-press:active { transform: scale(0.97); }

/* Transition helpers */
.pz-transition { transition: transform var(--pz-duration) var(--pz-ease-out), opacity var(--pz-duration) var(--pz-ease-out); }
.pz-transition-fast { transition: transform var(--pz-duration-fast) var(--pz-ease-out), opacity var(--pz-duration-fast) var(--pz-ease-out); }

/* Scroll reveal: animate.js adds .pz-revealed. Content stays visible when scripts are off. */
.pz-reveal-ready .pz-reveal { opacity: 0; transform: translateY(var(--pz-distance)); }
.pz-reveal-ready .pz-reveal.pz-revealed { opacity: 1; transform: none; transition: transform var(--pz-duration-slow) var(--pz-ease-out) var(--pz-delay), opacity var(--pz-duration-slow) var(--pz-ease-out) var(--pz-delay); }

/* Reduced motion: movement goes, fades stay short, looping effects stop */
@media (prefers-reduced-motion: reduce) {
  .pz-slide-up, .pz-slide-down, .pz-slide-left, .pz-slide-right, .pz-scale-in { animation-name: pz-fade-in; }
  .pz-pop, .pz-shake, .pz-pulse { animation: none; }
  .pz-spin { animation-duration: 2.4s; }
  .pz-hover-lift:hover, .pz-hover-grow:hover, .pz-press:active { transform: none; }
  .pz-reveal-ready .pz-reveal { transform: none; }
}`,
      "src/animate.js": `// CSS Animation Presets - Prizm
// The same presets for script use (Web Animations API), plus scroll reveal and a reduced-motion check.

export const EASINGS = {
  out: 'cubic-bezier(0.22, 1, 0.36, 1)',
  inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
};

// Keyframes only touch transform and opacity.
export const PRESETS = {
  fadeIn: { keyframes: [{ opacity: 0 }, { opacity: 1 }], duration: 240, easing: EASINGS.out },
  fadeOut: { keyframes: [{ opacity: 1 }, { opacity: 0 }], duration: 150, easing: 'ease-in' },
  slideUp: { keyframes: [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], duration: 240, easing: EASINGS.out },
  slideDown: { keyframes: [{ opacity: 0, transform: 'translateY(-12px)' }, { opacity: 1, transform: 'none' }], duration: 240, easing: EASINGS.out },
  scaleIn: { keyframes: [{ opacity: 0, transform: 'scale(0.94)' }, { opacity: 1, transform: 'none' }], duration: 240, easing: EASINGS.spring },
  pop: { keyframes: [{ transform: 'scale(1)' }, { transform: 'scale(1.08)', offset: 0.4 }, { transform: 'scale(1)' }], duration: 420, easing: EASINGS.out },
  shake: {
    keyframes: [{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }],
    duration: 360,
    easing: EASINGS.inOut,
  },
};

// Presets that only move things become a short fade for people who asked for less motion.
const MOTION_ONLY = new Set(['pop', 'shake']);

export function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Plays a preset on an element. Options: duration, delay, easing, reducedMotion (defaults to the user's setting).
 * Returns the Animation, or null when reduced motion skips it.
 */
export function animate(el, name, options = {}) {
  const preset = PRESETS[name];
  if (!preset) throw new Error(\`Unknown animation preset: \${name}\`);
  const reduced = options.reducedMotion ?? prefersReducedMotion();
  if (reduced && MOTION_ONLY.has(name)) return null;
  const keyframes = reduced ? preset.keyframes.map(({ transform, ...rest }) => rest) : preset.keyframes;
  return el.animate(keyframes, {
    duration: reduced ? Math.min(options.duration ?? preset.duration, 150) : options.duration ?? preset.duration,
    delay: options.delay ?? 0,
    easing: options.easing ?? preset.easing,
    fill: 'both',
  });
}

/** Animates several elements one after another, \`stagger\` ms apart. */
export function stagger(elements, name, { stagger: gap = 60, ...options } = {}) {
  return [...elements].map((el, i) => animate(el, name, { ...options, delay: (options.delay ?? 0) + i * gap }));
}

/**
 * Reveals \`.pz-reveal\` elements (from animations.css) as they scroll into view.
 * Adds .pz-reveal-ready to <html> only once it runs, so content is never hidden without scripts.
 * Returns a function that stops watching.
 */
export function revealOnScroll(target = '.pz-reveal', { root = null, threshold = 0.15, once = true } = {}) {
  const elements = typeof target === 'string' ? document.querySelectorAll(target) : target;
  if (typeof IntersectionObserver !== 'function') return () => {};
  document.documentElement.classList.add('pz-reveal-ready');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('pz-revealed');
          if (once) observer.unobserve(entry.target);
        } else if (!once) entry.target.classList.remove('pz-revealed');
      }
    },
    { root, threshold }
  );
  elements.forEach((el) => observer.observe(el));
  return () => observer.disconnect();
}`,
      "README.md": `# CSS Animation Presets

Ready-made animations as CSS classes and as JavaScript. Every preset moves only \`transform\` and \`opacity\`.

## CSS
\`\`\`html
<link rel="stylesheet" href="src/animations.css">
<div class="pz-slide-up" style="--pz-delay: 120ms">...</div>
<button class="pz-hover-lift pz-press">Save</button>
\`\`\`
Classes: \`pz-fade-in\`, \`pz-fade-out\`, \`pz-slide-up|down|left|right\`, \`pz-scale-in\`, \`pz-pop\`, \`pz-shake\`, \`pz-pulse\`, \`pz-spin\`, \`pz-hover-lift\`, \`pz-hover-grow\`, \`pz-hover-dim\`, \`pz-press\`, \`pz-transition\`, \`pz-transition-fast\`.
Tune with \`--pz-duration\`, \`--pz-delay\`, \`--pz-distance\` and the \`--pz-ease-*\` variables.

## JavaScript
\`\`\`js
import { animate, stagger, revealOnScroll } from '@prizm-color/animation-presets';

animate(dialog, 'scaleIn');
stagger(document.querySelectorAll('.card'), 'slideUp', { stagger: 60 });
const stop = revealOnScroll('.pz-reveal'); // elements fade up as they scroll into view
\`\`\`

## Reduced motion
With \`prefers-reduced-motion: reduce\`, slides and scales become short fades, pop, shake and pulse stop, and hover movement is turned off. Scroll reveal only hides content once its script runs, so nothing stays invisible without JavaScript.`,
    },
  },
  {
    id: "prizm-init-cli",
    title: "Prizm Init CLI",
    label: "Prizm Init - Prizm",
    category: 'cli',
    description: "Generates ready-to-use application starters with configurable frameworks, languages, styling systems, and project structures.",
    tagline: "New Vite projects for React, Vue, Svelte or plain TypeScript in one command.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI", "Vite"],
    tags: ["cli", "starter", "scaffold", "vite"],
    previewColors: ["#181A20", "#8B75C9", "#5B9BF8"],
    installCommand: "node bin/prizm-init.mjs my-app --framework react --styling tailwind",
    files: {
      "package.json": `{
  "name": "@prizm-color/init",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-init": "./bin/prizm-init.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ]
}`,
      "src/createStarter.js": `// Prizm Init - Prizm
// Returns the files for a new Vite project as { path: content }. The CLI writes them to disk.

export const FRAMEWORKS = ['react', 'vue', 'svelte', 'vanilla'];
export const STYLING = ['css', 'tailwind', 'none'];
export const STRUCTURES = ['flat', 'feature'];

// Versions current when this starter was published; update them here.
export const VERSIONS = {
  vite: '^8.4.2',
  typescript: '^5.9.3',
  react: '^19.3.1',
  'react-dom': '^19.3.1',
  '@types/react': '^19.3.3',
  '@types/react-dom': '^19.3.0',
  '@vitejs/plugin-react': '^6.3.1',
  vue: '^3.5.47',
  '@vitejs/plugin-vue': '^6.1.1',
  svelte: '^5.60.2',
  '@sveltejs/vite-plugin-svelte': '^7.3.3',
  tailwindcss: '^4.3.5',
  '@tailwindcss/vite': '^4.3.5',
};

const pick = (names) => Object.fromEntries(names.map((n) => [n, VERSIONS[n]]));

export function validateProjectName(name) {
  if (!/^[a-z0-9][a-z0-9._-]{0,213}$/.test(name)) return 'Use lowercase letters, numbers, dots, dashes or underscores, starting with a letter or number';
  if (['node_modules', 'favicon.ico'].includes(name)) return \`"\${name}" is a reserved name\`;
  return null;
}

/**
 * Options: framework (react), typescript (true), styling (css), structure (flat | feature).
 * "feature" adds src/features/<name>/ folders with an example feature; "flat" keeps components in src/components.
 */
export function createStarter(name, options = {}) {
  const o = { framework: 'react', typescript: true, styling: 'css', structure: 'flat', ...options };
  const problem = validateProjectName(name);
  if (problem) throw new Error(problem);
  if (!FRAMEWORKS.includes(o.framework)) throw new Error(\`Unknown framework. Use \${FRAMEWORKS.join(', ')}\`);
  if (!STYLING.includes(o.styling)) throw new Error(\`Unknown styling. Use \${STYLING.join(', ')}\`);
  if (!STRUCTURES.includes(o.structure)) throw new Error(\`Unknown structure. Use \${STRUCTURES.join(', ')}\`);

  const ts = o.typescript;
  const js = ts ? 'ts' : 'js';
  const tailwind = o.styling === 'tailwind';
  const files = {};
  const dev = { vite: VERSIONS.vite, ...(ts ? { typescript: VERSIONS.typescript } : {}), ...(tailwind ? pick(['tailwindcss', '@tailwindcss/vite']) : {}) };
  let deps = {};
  const plugins = [];
  const imports = [];
  if (tailwind) {
    imports.push("import tailwindcss from '@tailwindcss/vite';");
    plugins.push('tailwindcss()');
  }

  // Shared stylesheet
  const css = tailwind
    ? \`@import "tailwindcss";\\n\`
    : o.styling === 'css'
      ? \`:root {\\n  color-scheme: light dark;\\n  font-family: system-ui, sans-serif;\\n  line-height: 1.5;\\n}\\n\\nbody {\\n  margin: 0;\\n}\\n\\n.app {\\n  max-width: 60rem;\\n  margin: 0 auto;\\n  padding: 2rem 1.5rem;\\n}\\n\`
      : '';
  if (css) files['src/styles.css'] = css;
  const styleImport = css ? \`import './styles.css';\\n\` : '';
  const appClass = tailwind ? 'mx-auto max-w-3xl px-6 py-8' : 'app';
  const featureDir = o.structure === 'feature' ? 'src/features/greeting' : 'src/components';

  if (o.framework === 'react') {
    deps = pick(['react', 'react-dom']);
    Object.assign(dev, pick(['@vitejs/plugin-react']), ts ? pick(['@types/react', '@types/react-dom']) : {});
    imports.push("import react from '@vitejs/plugin-react';");
    plugins.unshift('react()');
    const x = ts ? 'tsx' : 'jsx';
    files[\`src/main.\${x}\`] = \`import { StrictMode } from 'react';\\nimport { createRoot } from 'react-dom/client';\\n\${styleImport}import App from './App';\\n\\ncreateRoot(document.getElementById('root')\${ts ? '!' : ''}).render(\\n  <StrictMode>\\n    <App />\\n  </StrictMode>\\n);\\n\`;
    files[\`src/App.\${x}\`] = \`import { Greeting } from '\${o.structure === 'feature' ? './features/greeting' : './components/Greeting'}';\\n\\nexport default function App() {\\n  return (\\n    <main className="\${appClass}">\\n      <Greeting name="\${name}" />\\n    </main>\\n  );\\n}\\n\`;
    files[\`\${featureDir}/Greeting.\${x}\`] = \`export function Greeting({ name }\${ts ? ': { name: string }' : ''}) {\\n  return <h1>Hello from {name}</h1>;\\n}\\n\`;
    if (o.structure === 'feature') files[\`\${featureDir}/index.\${js}\`] = \`export { Greeting } from './Greeting';\\n\`;
  } else if (o.framework === 'vue') {
    deps = pick(['vue']);
    Object.assign(dev, pick(['@vitejs/plugin-vue']));
    imports.push("import vue from '@vitejs/plugin-vue';");
    plugins.unshift('vue()');
    files[\`src/main.\${js}\`] = \`import { createApp } from 'vue';\\n\${styleImport}import App from './App.vue';\\n\\ncreateApp(App).mount('#root');\\n\`;
    files['src/App.vue'] = \`<script setup\${ts ? ' lang="ts"' : ''}>\\nimport Greeting from '\${o.structure === 'feature' ? './features/greeting/Greeting.vue' : './components/Greeting.vue'}';\\n</script>\\n\\n<template>\\n  <main class="\${appClass}">\\n    <Greeting name="\${name}" />\\n  </main>\\n</template>\\n\`;
    files[\`\${featureDir}/Greeting.vue\`] = \`<script setup\${ts ? ' lang="ts"' : ''}>\\n\${ts ? 'defineProps<{ name: string }>();' : 'defineProps({ name: String });'}\\n</script>\\n\\n<template>\\n  <h1>Hello from {{ name }}</h1>\\n</template>\\n\`;
    if (ts) files['src/env.d.ts'] = \`/// <reference types="vite/client" />\\ndeclare module '*.vue' {\\n  import type { DefineComponent } from 'vue';\\n  const component: DefineComponent;\\n  export default component;\\n}\\n\`;
  } else if (o.framework === 'svelte') {
    Object.assign(dev, pick(['svelte', '@sveltejs/vite-plugin-svelte']));
    imports.push("import { svelte } from '@sveltejs/vite-plugin-svelte';");
    plugins.unshift('svelte()');
    files[\`src/main.\${js}\`] = \`import { mount } from 'svelte';\\n\${styleImport}import App from './App.svelte';\\n\\nmount(App, { target: document.getElementById('root')\${ts ? '!' : ''} });\\n\`;
    files['src/App.svelte'] = \`<script\${ts ? ' lang="ts"' : ''}>\\n  import Greeting from '\${o.structure === 'feature' ? './features/greeting/Greeting.svelte' : './components/Greeting.svelte'}';\\n</script>\\n\\n<main class="\${appClass}">\\n  <Greeting name="\${name}" />\\n</main>\\n\`;
    files[\`\${featureDir}/Greeting.svelte\`] = \`<script\${ts ? ' lang="ts"' : ''}>\\n  let { name }\${ts ? ': { name: string }' : ''} = $props();\\n</script>\\n\\n<h1>Hello from {name}</h1>\\n\`;
    files['svelte.config.js'] = \`import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';\\n\\nexport default { preprocess: vitePreprocess() };\\n\`;
  } else {
    files[\`src/main.\${js}\`] = \`\${styleImport}import { greeting } from '\${o.structure === 'feature' ? './features/greeting/greeting' : './components/greeting'}';\\n\\nconst root = document.getElementById('root')\${ts ? '!' : ''};\\nroot.className = '\${appClass}';\\nroot.append(greeting('\${name}'));\\n\`;
    files[\`\${featureDir}/greeting.\${js}\`] = \`export function greeting(name\${ts ? ': string' : ''})\${ts ? ': HTMLElement' : ''} {\\n  const h1 = document.createElement('h1');\\n  h1.textContent = \\\`Hello from \\\${name}\\\`;\\n  return h1;\\n}\\n\`;
  }

  const entry = o.framework === 'react' ? \`/src/main.\${ts ? 'tsx' : 'jsx'}\` : \`/src/main.\${js}\`;
  files['index.html'] = \`<!doctype html>\\n<html lang="en">\\n  <head>\\n    <meta charset="UTF-8" />\\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\\n    <title>\${name}</title>\\n  </head>\\n  <body>\\n    <div id="root"></div>\\n    <script type="module" src="\${entry}"></script>\\n  </body>\\n</html>\\n\`;
  files[\`vite.config.\${js}\`] = \`import { defineConfig } from 'vite';\\n\${imports.join('\\n')}\\n\\nexport default defineConfig({\\n  plugins: [\${plugins.join(', ')}],\\n});\\n\`;
  if (ts) {
    files['tsconfig.json'] = JSON.stringify({
      compilerOptions: {
        target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', lib: ['ES2022', 'DOM', 'DOM.Iterable'],
        strict: true, noEmit: true, skipLibCheck: true, isolatedModules: true, allowImportingTsExtensions: false,
        ...(o.framework === 'react' ? { jsx: 'react-jsx' } : {}), types: ['vite/client'],
      },
      include: ['src'],
    }, null, 2) + '\\n';
  }
  files['package.json'] = JSON.stringify({
    name, private: true, version: '0.1.0', type: 'module',
    scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview', ...(ts && o.framework !== 'vue' && o.framework !== 'svelte' ? { typecheck: 'tsc' } : {}) },
    ...(Object.keys(deps).length ? { dependencies: deps } : {}),
    devDependencies: Object.fromEntries(Object.entries(dev).sort()),
  }, null, 2) + '\\n';
  files['.gitignore'] = 'node_modules\\ndist\\n.DS_Store\\n*.local\\n';
  files['README.md'] = \`# \${name}\\n\\nCreated with Prizm Init (\${o.framework}, \${ts ? 'TypeScript' : 'JavaScript'}, \${o.styling} styling, \${o.structure} structure).\\n\\n\\\`\\\`\\\`sh\\nnpm install\\nnpm run dev\\n\\\`\\\`\\\`\\n\`;
  return files;
}`,
      "bin/prizm-init.mjs": `#!/usr/bin/env node
// Prizm Init CLI - Prizm
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createStarter, FRAMEWORKS, STRUCTURES, STYLING } from '../src/createStarter.js';

const HELP = \`Usage: prizm-init <project-name> [options]

  --framework \${FRAMEWORKS.join('|')}   (default react)
  --js                    JavaScript instead of TypeScript
  --styling \${STYLING.join('|')}     (default css)
  --structure \${STRUCTURES.join('|')}     flat: src/components; feature: src/features/<name>
  --dir <folder>          Create the project here (default ./<project-name>)
  --dry-run               List files without writing
\`;

try {
  const argv = process.argv.slice(2);
  const opts = {};
  let name;
  let dir;
  let dry = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      process.stdout.write(HELP);
      process.exit(0);
    } else if (a === '--framework') opts.framework = argv[++i];
    else if (a === '--js') opts.typescript = false;
    else if (a === '--styling') opts.styling = argv[++i];
    else if (a === '--structure') opts.structure = argv[++i];
    else if (a === '--dir') dir = argv[++i];
    else if (a === '--dry-run') dry = true;
    else if (a.startsWith('--')) throw new Error(\`Unknown option: \${a}\`);
    else name = a;
  }
  if (!name) {
    process.stdout.write(HELP);
    process.exit(2);
  }
  const files = createStarter(name, opts);
  const target = path.resolve(dir || name);
  // Never write into a folder that already has files in it.
  if (existsSync(target) && readdirSync(target).length && !dry) throw new Error(\`\${target} isn't empty\`);
  for (const [rel, content] of Object.entries(files)) {
    const file = path.join(target, rel);
    if (!dry) {
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, content);
    }
    console.log(\`\${dry ? 'would write' : 'wrote'} \${path.relative(process.cwd(), file)}\`);
  }
  if (!dry) console.log(\`\\nNext:\\n  cd \${path.relative(process.cwd(), target) || '.'}\\n  npm install\\n  npm run dev\`);
} catch (err) {
  console.error(\`prizm-init: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# Prizm Init CLI

Creates a ready-to-run Vite project.

\`\`\`sh
node bin/prizm-init.mjs my-app --framework react --styling tailwind --structure feature
cd my-app && npm install && npm run dev
\`\`\`

## Options
- \`--framework react|vue|svelte|vanilla\` (react)
- \`--js\`: JavaScript instead of TypeScript
- \`--styling css|tailwind|none\` (css)
- \`--structure flat|feature\`: \`src/components\`, or \`src/features/<name>\` folders
- \`--dir <folder>\`, \`--dry-run\`

It never writes into a folder that already has files. Dependency versions are pinned in \`src/createStarter.js\` (\`VERSIONS\`): Vite 8, React 19, Vue 3.5, Svelte 5, Tailwind CSS 4.`,
    },
  },
  {
    id: "theme-generator-cli",
    title: "Theme Generator CLI",
    label: "Theme Generator - Prizm",
    category: 'cli',
    description: "Generates complete light, dark, and custom themes from a base palette with configurable semantic color roles.",
    tagline: "Light, dark and custom themes from one color, with contrast checked.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI", "OKLCH", "WCAG 2.2"],
    tags: ["cli", "themes", "dark-mode", "tokens"],
    previewColors: ["#181A20", "#7761B3", "#F6F7F9"],
    installCommand: "node bin/prizm-theme.mjs --primary \"#8b75c9\" --out theme.css",
    files: {
      "package.json": `{
  "name": "@prizm-color/theme-generator",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-theme": "./bin/prizm-theme.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ]
}`,
      "src/themeGenerator.js": `// Theme Generator - Prizm
// Builds light and dark themes with semantic roles from a few base colors. Colors are worked in OKLCH,
// and every text role is checked against its background for WCAG contrast.

// --- Color math (sRGB <-> OKLCH) ---

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) throw new Error(\`Not a hex color: \${hex}\`);
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

function rgbToOklch([r, g, b]) {
  [r, g, b] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const H = (Math.atan2(bb, a) * 180) / Math.PI;
  return { L, C: Math.hypot(a, bb), H: H < 0 ? H + 360 : H };
}

function oklchToRgb({ L, C, H }) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(gam);
}

const inGamut = (rgb) => rgb.every((c) => c >= -1e-4 && c <= 1 + 1e-4);

// Lowers chroma until the color fits in sRGB, so hue and lightness stay as asked.
function toHex(lch) {
  let rgb = oklchToRgb(lch);
  if (!inGamut(rgb)) {
    let lo = 0;
    let hi = lch.C;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToRgb({ ...lch, C: mid }))) lo = mid;
      else hi = mid;
    }
    rgb = oklchToRgb({ ...lch, C: lo });
  }
  return '#' + rgb.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('');
}

export function contrastRatio(a, b) {
  const y = (hex) => {
    const [r, g, bl] = hexToRgb(hex).map(lin);
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [y(a), y(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}

// Moves a color's lightness toward black or white until it reaches the ratio against the background.
function ensureContrast(hex, bg, ratio) {
  if (contrastRatio(hex, bg) >= ratio) return hex;
  const base = rgbToOklch(hexToRgb(hex));
  const darker = rgbToOklch(hexToRgb(bg)).L > 0.6;
  for (let step = 1; step <= 100; step++) {
    const L = darker ? base.L - step * 0.01 : base.L + step * 0.01;
    if (L < 0 || L > 1) break;
    const candidate = toHex({ ...base, L });
    if (contrastRatio(candidate, bg) >= ratio) return candidate;
  }
  return darker ? '#000000' : '#ffffff';
}

const onColor = (bg) => (contrastRatio('#ffffff', bg) >= contrastRatio('#111111', bg) ? '#ffffff' : '#111111');

// --- Themes ---

export const ROLES = [
  'background', 'surface', 'surfaceRaised', 'border', 'text', 'textMuted', 'primary', 'primaryHover', 'onPrimary',
  'secondary', 'onSecondary', 'accent', 'success', 'warning', 'danger', 'info', 'focus',
];

const STATUS_HUES = { success: 150, warning: 75, danger: 27, info: 245 };

function buildTheme(mode, base) {
  const p = rgbToOklch(hexToRgb(base.primary));
  const n = base.neutral ? rgbToOklch(hexToRgb(base.neutral)) : { L: 0.5, C: Math.min(p.C, 0.02), H: p.H };
  const dark = mode === 'dark';
  const neutral = (L) => toHex({ L, C: Math.min(n.C, 0.03), H: n.H });

  const t = {};
  t.background = neutral(dark ? 0.17 : 0.985);
  t.surface = neutral(dark ? 0.21 : 0.96);
  t.surfaceRaised = neutral(dark ? 0.25 : 1);
  t.border = neutral(dark ? 0.34 : 0.87);
  t.text = ensureContrast(neutral(dark ? 0.95 : 0.2), t.background, 7);
  t.textMuted = ensureContrast(neutral(dark ? 0.75 : 0.45), t.background, 4.5);

  const accentText = (lch) => ensureContrast(toHex({ ...lch, L: dark ? Math.max(lch.L, 0.68) : Math.min(lch.L, 0.55) }), t.background, 3);
  t.primary = accentText(p);
  const pl = rgbToOklch(hexToRgb(t.primary));
  t.primaryHover = toHex({ ...pl, L: pl.L + (dark ? 0.06 : -0.06) });
  t.onPrimary = onColor(t.primary);
  const s = base.secondary ? rgbToOklch(hexToRgb(base.secondary)) : { ...p, H: (p.H + 30) % 360, C: p.C * 0.6 };
  t.secondary = accentText(s);
  t.onSecondary = onColor(t.secondary);
  const a = base.accent ? rgbToOklch(hexToRgb(base.accent)) : { ...p, H: (p.H + 180) % 360 };
  t.accent = accentText(a);
  for (const [role, H] of Object.entries(STATUS_HUES)) {
    t[role] = base[role] ? ensureContrast(base[role], t.background, 3) : accentText({ L: dark ? 0.72 : 0.55, C: 0.15, H });
  }
  t.focus = t.primary;
  return t;
}

/**
 * Generates themes. base: { primary (required), secondary?, accent?, neutral?, success?, warning?, danger?, info? }.
 * options.custom: { name: { role: hex } } extra themes layered on light.
 * Returns { light, dark, custom: { name: theme }, report: [{ theme, pair, ratio, pass }] }.
 */
export function generateThemes(base, options = {}) {
  if (!base?.primary) throw new Error('A primary color is required');
  const light = buildTheme('light', base);
  const dark = buildTheme('dark', base);
  const custom = {};
  for (const [name, overrides] of Object.entries(options.custom || {})) {
    if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Error(\`Theme names use lowercase letters, numbers and dashes: \${name}\`);
    for (const [role, hex] of Object.entries(overrides)) {
      if (!ROLES.includes(role)) throw new Error(\`Unknown role "\${role}". Roles: \${ROLES.join(', ')}\`);
      hexToRgb(hex);
    }
    custom[name] = { ...light, ...Object.fromEntries(Object.entries(overrides).map(([k, v]) => [k, v.toLowerCase()])) };
  }
  const report = [];
  const pairs = [['text', 'background', 4.5], ['textMuted', 'background', 4.5], ['text', 'surface', 4.5], ['onPrimary', 'primary', 4.5], ['primary', 'background', 3], ['danger', 'background', 3]];
  for (const [name, theme] of [['light', light], ['dark', dark], ...Object.entries(custom)]) {
    for (const [fg, bg, min] of pairs) {
      const ratio = Math.round(contrastRatio(theme[fg], theme[bg]) * 100) / 100;
      report.push({ theme: name, pair: \`\${fg} on \${bg}\`, ratio, pass: ratio >= min });
    }
  }
  return { light, dark, custom, report };
}

const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

/** Formats themes as css, scss or json. CSS: light on :root, dark on [data-theme="dark"] and the system setting. */
export function formatThemes(themes, format = 'css', prefix = 'color') {
  const vars = (t, indent) => ROLES.map((r) => \`\${indent}--\${prefix}-\${kebab(r)}: \${t[r]};\`).join('\\n');
  if (format === 'json') return JSON.stringify({ light: themes.light, dark: themes.dark, ...themes.custom }, null, 2) + '\\n';
  if (format === 'scss') {
    const map = (name, t) => \`$theme-\${name}: (\\n\${ROLES.map((r) => \`  "\${kebab(r)}": \${t[r]},\`).join('\\n')}\\n);\`;
    return [map('light', themes.light), map('dark', themes.dark), ...Object.entries(themes.custom).map(([n, t]) => map(n, t))].join('\\n\\n') + '\\n';
  }
  if (format !== 'css') throw new Error(\`Unknown format: \${format}\`);
  const blocks = [
    \`:root {\\n  color-scheme: light;\\n\${vars(themes.light, '  ')}\\n}\`,
    \`[data-theme="dark"] {\\n  color-scheme: dark;\\n\${vars(themes.dark, '  ')}\\n}\`,
    \`@media (prefers-color-scheme: dark) {\\n  :root:not([data-theme]) {\\n    color-scheme: dark;\\n\${vars(themes.dark, '    ')}\\n  }\\n}\`,
    ...Object.entries(themes.custom).map(([n, t]) => \`[data-theme="\${n}"] {\\n\${vars(t, '  ')}\\n}\`),
  ];
  return blocks.join('\\n\\n') + '\\n';
}`,
      "bin/prizm-theme.mjs": `#!/usr/bin/env node
// Theme Generator CLI - Prizm
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { formatThemes, generateThemes } from '../src/themeGenerator.js';

const HELP = \`Usage: prizm-theme --primary <hex> [options]

  --primary <hex>        Main brand color (required unless --config)
  --secondary <hex>      Secondary color (default: derived from primary)
  --accent <hex>         Accent color (default: opposite hue)
  --neutral <hex>        Tint for backgrounds and text (default: a hint of primary)
  --success|--warning|--danger|--info <hex>
  --custom <name>:<role>=<hex>[,<role>=<hex>]   Extra theme on top of light (repeatable)
  --config <file.json>   { "base": {...}, "custom": { "name": { "role": "#hex" } } }
  --format css|scss|json (default css)
  --prefix <name>        CSS variable prefix (default color)
  --out <file>           Write here instead of printing
  --report               Print the contrast report and exit 1 if any pair fails
\`;

// Reads "--name value" pairs; repeated --custom flags collect into a list.
function parseArgs(argv) {
  const args = { custom: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--report') args.report = true;
    else if (a.startsWith('--')) {
      const value = argv[++i];
      if (value === undefined) throw new Error(\`\${a} needs a value\`);
      if (a === '--custom') args.custom.push(value);
      else args[a.slice(2)] = value;
    } else throw new Error(\`Unexpected argument: \${a}\`);
  }
  return args;
}

try {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(HELP);
    process.exit(0);
  }
  let base = {};
  let custom = {};
  if (args.config) {
    const cfg = JSON.parse(readFileSync(args.config, 'utf8'));
    base = cfg.base || {};
    custom = cfg.custom || {};
  }
  for (const key of ['primary', 'secondary', 'accent', 'neutral', 'success', 'warning', 'danger', 'info']) if (args[key]) base[key] = args[key];
  for (const spec of args.custom) {
    const [name, roles = ''] = spec.split(':');
    custom[name] = Object.fromEntries(roles.split(',').filter(Boolean).map((pair) => pair.split('=')));
  }
  if (!base.primary) throw new Error('--primary is required (see --help)');

  const themes = generateThemes(base, { custom });
  if (args.report) {
    for (const r of themes.report) console.log(\`\${r.pass ? 'pass' : 'FAIL'}  \${r.theme.padEnd(10)} \${r.pair.padEnd(28)} \${r.ratio}:1\`);
    process.exit(themes.report.every((r) => r.pass) ? 0 : 1);
  }
  const output = formatThemes(themes, args.format || 'css', args.prefix || 'color');
  if (args.out) {
    mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
    writeFileSync(args.out, output);
    console.log(\`Wrote \${args.out}\`);
  } else process.stdout.write(output);
} catch (err) {
  console.error(\`prizm-theme: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# Theme Generator CLI

Builds light and dark themes with 17 semantic roles from a primary color: background, surface, surfaceRaised, border, text, textMuted, primary, primaryHover, onPrimary, secondary, onSecondary, accent, success, warning, danger, info and focus.

\`\`\`sh
node bin/prizm-theme.mjs --primary "#8b75c9" --out theme.css
node bin/prizm-theme.mjs --primary "#8b75c9" --neutral "#64748b" --format json
node bin/prizm-theme.mjs --primary "#8b75c9" --custom "brand:primary=#e5484d,accent=#0077bc"
node bin/prizm-theme.mjs --primary "#8b75c9" --report   # contrast table, exit 1 on a failure
\`\`\`

Colors are worked out in OKLCH, so lightness steps look even. Text roles are adjusted until they reach WCAG contrast against the background: 7:1 for body text, 4.5:1 for muted text, 3:1 for colored roles.

CSS output puts light on \`:root\`, dark on \`[data-theme="dark"]\` and on the system dark setting, and custom themes on \`[data-theme="<name>"]\`. Also \`--format scss|json\`, \`--prefix\`, and \`--config theme.json\` (\`{ "base": {...}, "custom": {...} }\`).

As a library: \`import { generateThemes, formatThemes } from './src/themeGenerator.js'\`.`,
    },
  },
  {
    id: "svg-optimizer-cli",
    title: "SVG Optimizer CLI",
    label: "SVG Optimizer CLI - Prizm",
    category: 'cli',
    description: "Batch-processes SVG files, removes redundant metadata, optimizes markup, and reduces file sizes.",
    tagline: "Clean whole folders of SVGs and see what each file saved.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI"],
    tags: ["cli", "svg", "optimize", "build-tool"],
    previewColors: ["#181A20", "#65BFA5", "#31394D"],
    installCommand: "node bin/prizm-svgo.mjs icons --out icons-min",
    files: {
      "package.json": `{
  "name": "@prizm-color/svg-optimizer-cli",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-svgo": "./bin/prizm-svgo.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ]
}`,
      "src/svgOptimize.js": `// SVG Optimization - Prizm
// Cleans SVG markup with plain string passes, so it runs in browsers, Node and workers alike.

const EDITOR_PREFIXES = ['sodipodi', 'inkscape', 'sketch', 'serif', 'figma'];
const EDITOR_NAMESPACES = /^xmlns:(sodipodi|inkscape|sketch|serif|figma|dc|cc|rdf)$/;
const DROP_ATTRS = new Set(['xml:space', 'enable-background', 'version', 'data-name', 'xmlns:xlink']);
const NUMERIC_ATTRS = new Set([
  'd', 'points', 'transform', 'viewBox', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
  'width', 'height', 'stroke-width', 'offset', 'opacity', 'fill-opacity', 'stroke-opacity', 'fx', 'fy',
]);

const byteLength = (s) => new TextEncoder().encode(s).length;

// Rounds every decimal in a value to the given precision and drops trailing zeros.
export function roundNumbers(value, precision = 3) {
  return value.replace(/-?\\d*\\.\\d+(?:e[-+]?\\d+)?/gi, (n) => {
    const r = Number(Number(n).toFixed(precision));
    return Object.is(r, -0) ? '0' : String(r);
  });
}

function cleanAttributes(attrs, keepIds, options) {
  let out = '';
  // SVG is XML, so every attribute has a quoted value.
  for (const m of attrs.matchAll(/([\\w:.-]+)\\s*=\\s*(?:"([^"]*)"|'([^']*)')/g)) {
    const name = m[1];
    let value = m[2] ?? m[3] ?? '';
    const prefix = name.split(':')[0];
    if (EDITOR_PREFIXES.includes(prefix) || EDITOR_NAMESPACES.test(name) || DROP_ATTRS.has(name)) continue;
    // xlink:href is only needed when something still uses the xlink prefix; keep it but note it.
    if (name === 'id' && options.removeUnusedIds && !keepIds.has(value)) continue;
    if (name === 'style' && !value.trim()) continue;
    if (NUMERIC_ATTRS.has(name)) value = roundNumbers(value, options.precision);
    out += \` \${name}="\${value.replace(/"/g, '&quot;')}"\`;
  }
  return out;
}

/**
 * Optimizes SVG markup. Options:
 *  precision (3)          decimals kept in coordinates and numeric attributes
 *  removeTitle (false)    drop <title>; keep it when the SVG needs an accessible name
 *  removeUnusedIds (true) drop ids nothing refers to
 * Returns { svg, before, after, savedBytes, savedPercent }.
 */
export function optimizeSvg(input, options = {}) {
  const o = { precision: 3, removeTitle: false, removeUnusedIds: true, ...options };
  let s = String(input);
  const before = byteLength(s);

  // Prolog, comments and editor data
  s = s.replace(/<\\?xml[\\s\\S]*?\\?>/g, '').replace(/<!DOCTYPE[\\s\\S]*?>/gi, '').replace(/<!--[\\s\\S]*?-->/g, '');
  s = s.replace(/<metadata[\\s\\S]*?<\\/metadata>/gi, '').replace(/<metadata\\b[^>]*\\/>/gi, '');
  for (const p of EDITOR_PREFIXES) {
    s = s.replace(new RegExp(\`<\${p}:([\\\\w-]+)\\\\b[^>]*\\\\/>\`, 'g'), '');
    s = s.replace(new RegExp(\`<\${p}:([\\\\w-]+)\\\\b[^>]*>[\\\\s\\\\S]*?<\\\\/\${p}:\\\\1>\`, 'g'), '');
  }
  if (o.removeTitle) s = s.replace(/<title\\b[^>]*>[\\s\\S]*?<\\/title>/gi, '');

  // Any "#name" left in the document may be a reference (url(#a), href="#a", CSS #a), so those ids stay.
  const keepIds = new Set([...s.matchAll(/#([A-Za-z_][\\w.:-]*)/g)].map((m) => m[1]));

  // Attributes on every start tag
  s = s.replace(/<([A-Za-z][\\w:.-]*)((?:\\s+[\\w:.-]+\\s*=\\s*(?:"[^"]*"|'[^']*'))*)\\s*(\\/?)>/g, (_m, tag, attrs, self) => {
    return \`<\${tag}\${cleanAttributes(attrs, keepIds, o)}\${self ? '/' : ''}>\`;
  });

  // Empty groups and defs, repeated until nothing changes (nested empties)
  let prev;
  do {
    prev = s;
    s = s.replace(/<g\\b[^>]*\\/>/g, '').replace(/<g\\b[^>]*>\\s*<\\/g>/g, '').replace(/<defs\\b[^>]*\\/>/g, '').replace(/<defs\\b[^>]*>\\s*<\\/defs>/g, '');
  } while (s !== prev);

  // Indentation between tags; spaces inside a line are kept because <text> can need them
  s = s.replace(/>\\s*\\n\\s*</g, '><').trim();

  const after = byteLength(s);
  return { svg: s, before, after, savedBytes: before - after, savedPercent: before ? Math.round(((before - after) / before) * 1000) / 10 : 0 };
}`,
      "bin/prizm-svgo.mjs": `#!/usr/bin/env node
// SVG Optimizer CLI - Prizm
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { optimizeSvg } from '../src/svgOptimize.js';

const HELP = \`Usage: prizm-svgo <files or folders...> [options]

  --out <folder>      Write optimized copies here, keeping folder structure
  --write             Overwrite the original files instead
  --precision <n>     Decimals kept in coordinates (default 3)
  --remove-title      Drop <title> (only when the icon is decorative)
  --keep-ids          Keep every id, even unused ones
  --json              Print results as JSON
Without --out or --write it only reports what it would save.
\`;

function parseArgs(argv) {
  const args = { inputs: [], precision: 3 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--write') args.write = true;
    else if (a === '--remove-title') args.removeTitle = true;
    else if (a === '--keep-ids') args.keepIds = true;
    else if (a === '--json') args.json = true;
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--precision') args.precision = Number(argv[++i]);
    else if (a.startsWith('--')) throw new Error(\`Unknown option: \${a}\`);
    else args.inputs.push(a);
  }
  if (!Number.isInteger(args.precision) || args.precision < 0 || args.precision > 8) throw new Error('--precision must be 0 to 8');
  return args;
}

// Every .svg under the inputs, with the folder it was found in (for --out).
function collect(inputs) {
  const files = [];
  const walk = (file, root) => {
    const st = statSync(file);
    if (st.isDirectory()) {
      for (const name of readdirSync(file)) if (name !== 'node_modules' && !name.startsWith('.')) walk(path.join(file, name), root);
    } else if (file.toLowerCase().endsWith('.svg')) files.push({ file, root });
  };
  for (const input of inputs) walk(input, statSync(input).isDirectory() ? input : path.dirname(input));
  return files;
}

try {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.inputs.length) {
    process.stdout.write(HELP);
    process.exit(args.help ? 0 : 2);
  }
  const results = [];
  for (const { file, root } of collect(args.inputs)) {
    const res = optimizeSvg(readFileSync(file, 'utf8'), { precision: args.precision, removeTitle: args.removeTitle, removeUnusedIds: !args.keepIds });
    let written = null;
    if (args.out) {
      written = path.join(args.out, path.relative(root, file));
      mkdirSync(path.dirname(written), { recursive: true });
      writeFileSync(written, res.svg);
    } else if (args.write) {
      writeFileSync(file, res.svg);
      written = file;
    }
    results.push({ file, written, before: res.before, after: res.after, savedPercent: res.savedPercent });
  }
  const before = results.reduce((n, r) => n + r.before, 0);
  const after = results.reduce((n, r) => n + r.after, 0);
  if (args.json) console.log(JSON.stringify({ files: results, before, after }, null, 2));
  else {
    for (const r of results) console.log(\`\${String(r.savedPercent).padStart(5)}%  \${r.before} -> \${r.after} B  \${r.file}\`);
    console.log(\`\${results.length} file(s), \${before} -> \${after} bytes\${args.out || args.write ? '' : ' (report only; use --out or --write)'}\`);
  }
} catch (err) {
  console.error(\`prizm-svgo: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# SVG Optimizer CLI

Batch-cleans SVG files: editor metadata, comments, unused ids, empty groups and long decimals.

\`\`\`sh
node bin/prizm-svgo.mjs icons                    # report only
node bin/prizm-svgo.mjs icons --out icons-min    # write copies, same folder layout
node bin/prizm-svgo.mjs logo.svg --write         # overwrite in place
\`\`\`

Options: \`--precision <n>\` (3), \`--remove-title\` (only for decorative icons), \`--keep-ids\`, \`--json\`.

Ids still referenced anywhere (\`url(#id)\`, \`href="#id"\`, CSS) are always kept, and \`<title>\` stays unless you ask, so icons keep their accessible names. The same optimizer is in \`src/svgOptimize.js\` for use in build scripts.`,
    },
  },
  {
    id: "palette-extractor-cli",
    title: "Palette Extractor CLI",
    label: "Palette Extractor - Prizm",
    category: 'cli',
    description: "Extracts dominant colors from local images and generates corresponding palette files in HEX, RGB, and OKLCH formats.",
    tagline: "Dominant colors from images, as HEX, RGB and OKLCH palette files.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI", "k-means++", "OKLab"],
    tags: ["cli", "palette", "images", "color"],
    previewColors: ["#8B75C9", "#E89378", "#65BFA5"],
    installCommand: "node bin/prizm-palette.mjs photo.png --count 6 --format css",
    files: {
      "package.json": `{
  "name": "@prizm-color/palette-extractor",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-palette": "./bin/prizm-palette.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ],
  "optionalDependencies": {
    "sharp": "^0.35.6"
  }
}`,
      "src/paletteExtract.js": `// Palette Extractor - Prizm
// Decodes PNG files itself and finds dominant colors with k-means++ in OKLab, so the clusters match
// how different colors look. Other formats arrive as raw RGBA from the CLI (via sharp).

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

/**
 * Decodes a PNG to { width, height, data: RGBA Uint8Array }. inflate(bytes) undoes zlib compression:
 * pass zlib.inflateSync in Node, or a DecompressionStream-based function in browsers (may return a Promise).
 * Supports 8-bit grey, RGB, palette, grey+alpha and RGBA, non-interlaced; 16-bit is read as 8-bit.
 */
export async function decodePng(bytes, inflate) {
  if (!SIGNATURE.every((b, i) => bytes[i] === b)) throw new Error('Not a PNG file');
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 8;
  let width = 0, height = 0, depth = 0, type = 0, interlace = 0;
  let palette = null;
  let alpha = null;
  const idat = [];
  while (p + 8 <= bytes.length) {
    const len = v.getUint32(p);
    const kind = String.fromCharCode(...bytes.subarray(p + 4, p + 8));
    const data = bytes.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') {
      width = v.getUint32(p + 8);
      height = v.getUint32(p + 12);
      depth = bytes[p + 16];
      type = bytes[p + 17];
      interlace = bytes[p + 20];
    } else if (kind === 'PLTE') palette = data;
    else if (kind === 'tRNS') alpha = data;
    else if (kind === 'IDAT') idat.push(data);
    else if (kind === 'IEND') break;
    p += 12 + len;
  }
  if (!width || !height) throw new Error('PNG has no image header');
  if (width * height > 50_000_000) throw new Error('Image is too large');
  if (interlace) throw new Error('Interlaced PNGs are not supported; re-save without interlacing');
  if (!(type in CHANNELS) || (depth !== 8 && depth !== 16)) throw new Error(\`Unsupported PNG (color type \${type}, bit depth \${depth})\`);

  const joined = new Uint8Array(idat.reduce((n, d) => n + d.length, 0));
  let o = 0;
  for (const d of idat) {
    joined.set(d, o);
    o += d.length;
  }
  const raw = new Uint8Array(await inflate(joined));
  const bpp = CHANNELS[type] * (depth / 8);
  const stride = width * bpp;
  if (raw.length < (stride + 1) * height) throw new Error('PNG data is truncated');

  // Undo the per-row filters (PNG spec section 9)
  const px = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const row = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[row + x - bpp] : 0;
      const b = y ? px[row - stride + x] : 0;
      const c = x >= bpp && y ? px[row - stride + x - bpp] : 0;
      let val = raw[src + x];
      if (filter === 1) val += a;
      else if (filter === 2) val += b;
      else if (filter === 3) val += (a + b) >> 1;
      else if (filter === 4) {
        const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
        val += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[row + x] = val & 255;
    }
  }

  const out = new Uint8Array(width * height * 4);
  const step = depth / 8; // 16-bit samples: keep the high byte
  for (let i = 0, j = 0; i < width * height; i++, j += bpp) {
    const s = (k) => px[j + k * step];
    let r, g, b, al = 255;
    if (type === 0) r = g = b = s(0);
    else if (type === 4) { r = g = b = s(0); al = s(1); }
    else if (type === 2) { r = s(0); g = s(1); b = s(2); }
    else if (type === 6) { r = s(0); g = s(1); b = s(2); al = s(3); }
    else {
      const idx = px[j];
      r = palette?.[idx * 3] ?? 0; g = palette?.[idx * 3 + 1] ?? 0; b = palette?.[idx * 3 + 2] ?? 0;
      al = alpha && idx < alpha.length ? alpha[idx] : 255;
    }
    out.set([r, g, b, al], i * 4);
  }
  return { width, height, data: out };
}

// --- Color spaces ---
const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function rgbToOklab(r, g, b) {
  [r, g, b] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function oklabToRgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => Math.round(Math.min(1, Math.max(0, gam(c))) * 255));
}

// Small seeded random generator, so the same image always gives the same palette.
function rng(seed) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Finds the dominant colors in RGBA pixels. Options: count (6), sample (20000 pixels), seed (1), minAlpha (128).
 * Returns colors sorted by share: [{ hex, rgb: [r,g,b], oklch: { l, c, h }, share }].
 */
export function extractPalette({ data }, options = {}) {
  const o = { count: 6, sample: 20000, seed: 1, minAlpha: 128, iterations: 20, ...options };
  if (!Number.isInteger(o.count) || o.count < 1 || o.count > 32) throw new Error('count must be 1 to 32');
  const random = rng(o.seed);
  const total = data.length / 4;
  const stride = Math.max(1, Math.floor(total / o.sample));
  const points = [];
  for (let i = 0; i < total; i += stride) if (data[i * 4 + 3] >= o.minAlpha) points.push(rgbToOklab(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]));
  if (!points.length) return [];
  const dist = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;

  // k-means++ seeding: each new center is picked with odds proportional to its distance from the others
  const centers = [points[Math.floor(random() * points.length)]];
  const nearest = points.map((p) => dist(p, centers[0]));
  while (centers.length < Math.min(o.count, points.length)) {
    const sum = nearest.reduce((n, d) => n + d, 0);
    if (sum === 0) break; // fewer distinct colors than asked for
    let r = random() * sum;
    let idx = 0;
    while ((r -= nearest[idx]) > 0 && idx < points.length - 1) idx++;
    centers.push(points[idx]);
    points.forEach((p, i) => (nearest[i] = Math.min(nearest[i], dist(p, points[idx]))));
  }

  const assign = new Int32Array(points.length);
  for (let it = 0; it < o.iterations; it++) {
    let moved = false;
    points.forEach((p, i) => {
      let best = 0;
      let bestD = Infinity;
      centers.forEach((c, k) => {
        const d = dist(p, c);
        if (d < bestD) { bestD = d; best = k; }
      });
      if (assign[i] !== best) { assign[i] = best; moved = true; }
    });
    const sums = centers.map(() => [0, 0, 0, 0]);
    points.forEach((p, i) => {
      const s = sums[assign[i]];
      s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
    });
    sums.forEach((s, k) => { if (s[3]) centers[k] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    if (!moved && it) break;
  }

  const counts = centers.map(() => 0);
  assign.forEach((k) => counts[k]++);
  return centers
    .map((c, k) => {
      const rgb = oklabToRgb(c);
      const h = (Math.atan2(c[2], c[1]) * 180) / Math.PI;
      return {
        hex: '#' + rgb.map((x) => x.toString(16).padStart(2, '0')).join(''),
        rgb,
        oklch: { l: Math.round(c[0] * 1000) / 1000, c: Math.round(Math.hypot(c[1], c[2]) * 1000) / 1000, h: Math.round((h < 0 ? h + 360 : h) * 10) / 10 },
        share: Math.round((counts[k] / points.length) * 1000) / 10,
      };
    })
    .filter((c) => c.share > 0)
    .sort((a, b) => b.share - a.share);
}

/** Formats a palette as json, css, scss, txt or gpl. */
export function formatPalette(colors, format = 'json', name = 'palette') {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'palette';
  if (format === 'json') return JSON.stringify(colors, null, 2) + '\\n';
  if (format === 'css') return \`:root {\\n\${colors.map((c, i) => \`  --\${slug}-\${i + 1}: \${c.hex}; /* oklch(\${c.oklch.l} \${c.oklch.c} \${c.oklch.h}) \${c.share}% */\`).join('\\n')}\\n}\\n\`;
  if (format === 'scss') return colors.map((c, i) => \`$\${slug}-\${i + 1}: \${c.hex};\`).join('\\n') + '\\n';
  if (format === 'txt') return colors.map((c) => \`\${c.hex}  rgb(\${c.rgb.join(', ')})  oklch(\${c.oklch.l} \${c.oklch.c} \${c.oklch.h})  \${c.share}%\`).join('\\n') + '\\n';
  if (format === 'gpl') return \`GIMP Palette\\nName: \${name}\\n#\\n\${colors.map((c) => \`\${c.rgb.map((x) => String(x).padStart(3)).join(' ')}\\t\${c.hex}\`).join('\\n')}\\n\`;
  throw new Error(\`Unknown format "\${format}". Use json, css, scss, txt or gpl\`);
}`,
      "bin/prizm-palette.mjs": `#!/usr/bin/env node
// Palette Extractor CLI - Prizm
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import { decodePng, extractPalette, formatPalette } from '../src/paletteExtract.js';

const HELP = \`Usage: prizm-palette <images...> [options]

  --count <n>      Colors per image (default 6, max 32)
  --format json|css|scss|txt|gpl   (default txt)
  --out <folder>   Write <image>.<ext> files here instead of printing
PNG works on its own. JPEG, WebP, AVIF, GIF and TIFF use the optional sharp package (npm install sharp).
\`;

const EXT = { json: 'palette.json', css: 'palette.css', scss: 'palette.scss', txt: 'palette.txt', gpl: 'gpl' };

// PNG is decoded here; anything else goes through sharp when it is installed.
async function loadPixels(file) {
  const bytes = new Uint8Array(readFileSync(file));
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return decodePng(bytes, inflateSync);
  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch {
    throw new Error(\`\${path.basename(file)} isn't a PNG. Install sharp to read other formats: npm install sharp\`);
  }
  const { data, info } = await sharp(bytes).ensureAlpha().resize({ width: 400, height: 400, fit: 'inside', withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8Array(data) };
}

try {
  const argv = process.argv.slice(2);
  const args = { files: [], count: 6, format: 'txt' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      process.stdout.write(HELP);
      process.exit(0);
    } else if (a === '--count') args.count = Number(argv[++i]);
    else if (a === '--format') args.format = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (a.startsWith('--')) throw new Error(\`Unknown option: \${a}\`);
    else args.files.push(a);
  }
  if (!EXT[args.format]) throw new Error('--format is json, css, scss, txt or gpl');
  if (!args.files.length) {
    process.stdout.write(HELP);
    process.exit(2);
  }
  for (const file of args.files) {
    const name = path.basename(file, path.extname(file));
    const colors = extractPalette(await loadPixels(file), { count: args.count });
    const text = formatPalette(colors, args.format, name);
    if (args.out) {
      mkdirSync(args.out, { recursive: true });
      const target = path.join(args.out, \`\${name}.\${EXT[args.format]}\`);
      writeFileSync(target, text);
      console.log(\`Wrote \${target}\`);
    } else {
      if (args.files.length > 1) console.log(\`# \${file}\`);
      process.stdout.write(text);
    }
  }
} catch (err) {
  console.error(\`prizm-palette: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# Palette Extractor CLI

Finds the dominant colors in images with k-means++ clustering in OKLab, so the colors are grouped the way they look.

\`\`\`sh
node bin/prizm-palette.mjs photo.png
node bin/prizm-palette.mjs photos/*.jpg --count 8 --format css --out palettes
\`\`\`

Output: \`txt\` (default), \`json\`, \`css\`, \`scss\` or \`gpl\` (GIMP, Inkscape, Krita). Each color comes with HEX, RGB, OKLCH and its share of the image.

## Formats
- PNG is decoded by this package, with no dependencies (8 and 16-bit, any color type, non-interlaced).
- JPEG, WebP, AVIF, GIF and TIFF go through \`sharp\`, an optional dependency that \`npm install\` adds where its prebuilt binaries exist.

Transparent pixels are ignored. The same image always gives the same palette.`,
    },
  },
  {
    id: "design-token-validator-cli",
    title: "Design Token Validator CLI",
    label: "Token Validator - Prizm",
    category: 'cli',
    description: "Validates token files against naming conventions, data types, required properties, and supported design-token specifications.",
    tagline: "Catch bad values, broken aliases and naming slips in DTCG token files.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI", "W3C DTCG"],
    tags: ["cli", "tokens", "validation", "ci"],
    previewColors: ["#181A20", "#8B75C9", "#E5484D"],
    installCommand: "node bin/prizm-tokens-check.mjs tokens.json --naming kebab",
    files: {
      "package.json": `{
  "name": "@prizm-color/token-validator",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-tokens-check": "./bin/prizm-tokens-check.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ]
}`,
      "src/validateTokens.js": `// Design Token Validator - Prizm
// Checks W3C DTCG token files: structure, names, types, values and aliases.

export const TOKEN_TYPES = [
  'color', 'dimension', 'fontFamily', 'fontWeight', 'duration', 'cubicBezier', 'number',
  'strokeStyle', 'border', 'transition', 'shadow', 'gradient', 'typography',
];

const NAMING = {
  kebab: /^[a-z0-9]+(-[a-z0-9]+)*$/,
  camel: /^[a-z][a-zA-Z0-9]*$/,
  any: /^[^.{}$][^.{}]*$/,
};
const ALIAS = /^\\{([^{}]+)\\}$/;
const COLOR = /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\\(.+\\))$/i;
const FONT_WEIGHTS = ['thin', 'hairline', 'extra-light', 'ultra-light', 'light', 'normal', 'regular', 'book', 'medium', 'semi-bold', 'demi-bold', 'bold', 'extra-bold', 'ultra-bold', 'black', 'heavy', 'extra-black', 'ultra-black'];

// Value checks per type. Each returns an error message or null.
const CHECKS = {
  color: (v) => (typeof v === 'string' ? (COLOR.test(v.trim()) ? null : 'is not a color') : v && typeof v === 'object' && typeof v.colorSpace === 'string' && Array.isArray(v.components) ? null : 'is not a color'),
  dimension: (v) => (typeof v === 'string' ? (/^-?\\d*\\.?\\d+(px|rem)$/.test(v) || v === '0' ? null : 'must be a number with px or rem') : v && typeof v.value === 'number' && ['px', 'rem'].includes(v.unit) ? null : 'must be { value, unit: px|rem }'),
  duration: (v) => (typeof v === 'string' ? (/^\\d*\\.?\\d+(ms|s)$/.test(v) ? null : 'must be a number with ms or s') : v && typeof v.value === 'number' && ['ms', 's'].includes(v.unit) ? null : 'must be { value, unit: ms|s }'),
  fontFamily: (v) => (typeof v === 'string' && v.trim() ? null : Array.isArray(v) && v.length && v.every((f) => typeof f === 'string') ? null : 'must be a font name or a list of them'),
  fontWeight: (v) => (typeof v === 'number' ? (v >= 1 && v <= 1000 ? null : 'must be 1 to 1000') : FONT_WEIGHTS.includes(v) ? null : 'is not a font weight'),
  cubicBezier: (v) => (Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === 'number') && v[0] >= 0 && v[0] <= 1 && v[2] >= 0 && v[2] <= 1 ? null : 'must be four numbers with x values from 0 to 1'),
  number: (v) => (typeof v === 'number' && Number.isFinite(v) ? null : 'must be a number'),
  strokeStyle: (v) => (typeof v === 'string' ? (['solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'outset', 'inset'].includes(v) ? null : 'is not a stroke style') : v && Array.isArray(v.dashArray) ? null : 'is not a stroke style'),
  border: (v) => (v && typeof v === 'object' && 'color' in v && 'width' in v && 'style' in v ? null : 'needs color, width and style'),
  transition: (v) => (v && typeof v === 'object' && 'duration' in v && 'timingFunction' in v ? null : 'needs duration and timingFunction'),
  shadow: (v) => {
    const one = (s) => s && typeof s === 'object' && ['color', 'offsetX', 'offsetY', 'blur'].every((k) => k in s);
    return (Array.isArray(v) ? v.length && v.every(one) : one(v)) ? null : 'needs color, offsetX, offsetY and blur';
  },
  gradient: (v) => (Array.isArray(v) && v.length >= 2 && v.every((s) => s && 'color' in s && typeof s.position === 'number') ? null : 'must be a list of { color, position } stops'),
  typography: (v) => (v && typeof v === 'object' && 'fontFamily' in v && 'fontSize' in v ? null : 'needs at least fontFamily and fontSize'),
};

/**
 * Validates a parsed DTCG document. Options:
 *  naming: 'kebab' | 'camel' | 'any' (default 'any')
 *  requireType: every token needs a $type, own or inherited (default true)
 *  requireDescription: every token needs a $description (default false)
 * Returns { valid, tokens, errors: [...], warnings: [...] }, each issue { path, code, message }.
 */
export function validateTokens(doc, options = {}) {
  const o = { naming: 'any', requireType: true, requireDescription: false, ...options };
  const errors = [];
  const warnings = [];
  const tokens = new Map();
  const issue = (list, path, code, message) => list.push({ path: path || '(root)', code, message });
  if (!NAMING[o.naming]) throw new Error(\`Unknown naming rule: \${o.naming}\`);

  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    issue(errors, '', 'not-an-object', 'The file must contain a JSON object');
    return { valid: false, tokens: 0, errors, warnings };
  }

  // Walk groups; a node with $value is a token, anything else with children is a group.
  const walk = (node, path, inheritedType) => {
    const type = node.$type ?? inheritedType;
    if (node.$type !== undefined && !TOKEN_TYPES.includes(node.$type)) issue(errors, path, 'unknown-type', \`Unknown $type "\${node.$type}"\`);
    if ('$value' in node) {
      tokens.set(path, { value: node.$value, type, node });
      for (const key of Object.keys(node)) if (!key.startsWith('$')) issue(errors, path, 'token-has-children', \`A token can't contain "\${key}"\`);
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) continue;
      const childPath = path ? \`\${path}.\${key}\` : key;
      if (!NAMING[o.naming].test(key)) issue(errors, childPath, 'naming', \`"\${key}" doesn't follow \${o.naming} naming\`);
      if (!child || typeof child !== 'object' || Array.isArray(child)) issue(errors, childPath, 'not-a-token-or-group', 'Expected a token ({ "$value": ... }) or a group');
      else walk(child, childPath, type);
    }
  };
  walk(doc, '', undefined);

  // Follows an alias chain to its final value, reporting missing targets and loops.
  const resolve = (path, seen = []) => {
    const t = tokens.get(path);
    if (!t) return { missing: path };
    const m = typeof t.value === 'string' ? ALIAS.exec(t.value) : null;
    if (!m) return { token: t };
    if (seen.includes(m[1]) || m[1] === path) return { loop: [...seen, path, m[1]] };
    return resolve(m[1], [...seen, path]);
  };

  for (const [path, t] of tokens) {
    if (o.requireDescription && typeof t.node.$description !== 'string') issue(warnings, path, 'missing-description', 'No $description');
    const aliasMatch = typeof t.value === 'string' ? ALIAS.exec(t.value) : null;
    if (aliasMatch) {
      const r = resolve(path);
      if (r.missing) issue(errors, path, 'broken-alias', \`Refers to "\${r.missing}", which doesn't exist\`);
      else if (r.loop) issue(errors, path, 'circular-alias', \`Circular reference: \${r.loop.join(' -> ')}\`);
      else if (t.type && r.token.type && t.type !== r.token.type) issue(errors, path, 'alias-type-mismatch', \`Is \${t.type} but refers to a \${r.token.type} token\`);
      continue;
    }
    if (!t.type) {
      if (o.requireType) issue(errors, path, 'missing-type', 'No $type on the token or any parent group');
      continue;
    }
    const check = CHECKS[t.type];
    // Composite values may hold aliases in their parts; those parts are skipped here.
    const problem = check && !(typeof t.value === 'object' && JSON.stringify(t.value).includes('{')) ? check(t.value) : null;
    if (problem) issue(errors, path, 'invalid-value', \`\${t.type} value \${JSON.stringify(t.value)} \${problem}\`);
  }

  return { valid: errors.length === 0, tokens: tokens.size, errors, warnings };
}

/** Parses JSON text and validates it; JSON syntax errors come back as an issue. */
export function validateTokenText(text, options) {
  let doc;
  try {
    doc = JSON.parse(text);
  } catch (err) {
    return { valid: false, tokens: 0, errors: [{ path: '(file)', code: 'invalid-json', message: err.message }], warnings: [] };
  }
  return validateTokens(doc, options);
}`,
      "bin/prizm-tokens-check.mjs": `#!/usr/bin/env node
// Design Token Validator CLI - Prizm
import { readFileSync } from 'node:fs';
import { validateTokenText } from '../src/validateTokens.js';

const HELP = \`Usage: prizm-tokens-check <tokens.json...> [options]

  --naming kebab|camel|any   Rule for token and group names (default any)
  --no-require-type          Allow tokens without a $type
  --require-description      Warn about tokens without a $description
  --strict                   Treat warnings as errors
  --json                     Print results as JSON
Exits 1 when any file has errors, 2 on bad usage.
\`;

const args = { files: [], naming: 'any', requireType: true };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--help' || a === '-h') args.help = true;
  else if (a === '--naming') args.naming = argv[++i];
  else if (a === '--no-require-type') args.requireType = false;
  else if (a === '--require-description') args.requireDescription = true;
  else if (a === '--strict') args.strict = true;
  else if (a === '--json') args.json = true;
  else if (a.startsWith('--')) {
    console.error(\`prizm-tokens-check: unknown option \${a}\`);
    process.exit(2);
  } else args.files.push(a);
}
if (args.help || !args.files.length) {
  process.stdout.write(HELP);
  process.exit(args.help ? 0 : 2);
}

let failed = false;
const all = [];
for (const file of args.files) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    console.error(\`prizm-tokens-check: can't read \${file}\`);
    process.exit(2);
  }
  let result;
  try {
    result = validateTokenText(text, { naming: args.naming, requireType: args.requireType, requireDescription: args.requireDescription });
  } catch (err) {
    console.error(\`prizm-tokens-check: \${err.message}\`);
    process.exit(2);
  }
  const bad = result.errors.length > 0 || (args.strict && result.warnings.length > 0);
  failed ||= bad;
  all.push({ file, ...result });
  if (!args.json) {
    console.log(\`\${bad ? 'FAIL' : 'ok  '}  \${file}  (\${result.tokens} tokens, \${result.errors.length} errors, \${result.warnings.length} warnings)\`);
    for (const e of result.errors) console.log(\`  error    \${e.path}: \${e.message} [\${e.code}]\`);
    for (const w of result.warnings) console.log(\`  warning  \${w.path}: \${w.message} [\${w.code}]\`);
  }
}
if (args.json) console.log(JSON.stringify(all, null, 2));
process.exit(failed ? 1 : 0);`,
      "README.md": `# Design Token Validator CLI

Validates W3C Design Tokens (DTCG) JSON files. Use it in CI: it exits 1 when a file has errors.

\`\`\`sh
node bin/prizm-tokens-check.mjs tokens.json --naming kebab
node bin/prizm-tokens-check.mjs tokens/*.json --require-description --strict --json
\`\`\`

## Checks
- JSON syntax, and tokens (\`$value\`) that also contain groups
- \`$type\` is a DTCG type, set on the token or inherited from a group
- Values match their type: color, dimension (px/rem), duration (ms/s), fontFamily, fontWeight, cubicBezier, number, strokeStyle, border, transition, shadow, gradient, typography
- Aliases (\`{color.brand}\`) point to tokens that exist, don't loop, and have the same type
- Names follow \`kebab\`, \`camel\` or \`any\` (no \`.\`, \`{\`, \`}\` or leading \`$\`)
- Optional: every token has a \`$description\`

Issues have a path, a code and a message. Library: \`validateTokens(doc, options)\`.`,
    },
  },
  {
    id: "css-analyzer-cli",
    title: "CSS Analyzer CLI",
    label: "CSS Analyzer - Prizm",
    category: 'cli',
    description: "Scans stylesheets for unused declarations, duplicate rules, oversized selectors, and potential maintainability problems.",
    tagline: "Duplicates, overrides, heavy selectors and unused CSS, by line.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI", "Selectors Level 4"],
    tags: ["cli", "css", "lint", "maintenance"],
    previewColors: ["#181A20", "#5B9BF8", "#E89378"],
    installCommand: "node bin/prizm-css-analyze.mjs src/styles --markup src",
    files: {
      "package.json": `{
  "name": "@prizm-color/css-analyzer",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-css-analyze": "./bin/prizm-css-analyze.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ]
}`,
      "src/analyzeCss.js": `// CSS Analyzer - Prizm
// Finds duplicate rules, repeated and overridden declarations, heavy selectors, unused custom
// properties and (given markup) classes nothing uses. Specificity follows Selectors Level 4.

// Splits CSS into rules with their @-block context. Comments and strings are respected.
export function parseRules(css) {
  const src = css.replace(/\\/\\*[\\s\\S]*?\\*\\//g, (m) => m.replace(/[^\\n]/g, ' '));
  const rules = [];
  const stack = [];
  let start = 0;
  let quote = null;
  let parens = 0;
  const lineAt = (i) => src.slice(0, i).split('\\n').length;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (ch === '\\\\') i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') parens++;
    else if (ch === ')') parens = Math.max(0, parens - 1);
    else if (ch === '{' && !parens) {
      const prelude = src.slice(start, i).trim();
      stack.push({ prelude, open: i, line: lineAt(start + (src.slice(start, i).length - src.slice(start, i).trimStart().length)) });
      start = i + 1;
    } else if (ch === '}' && !parens) {
      const block = stack.pop();
      if (block && !block.prelude.startsWith('@')) {
        const body = src.slice(block.open + 1, i);
        rules.push({
          selector: block.prelude.replace(/\\s+/g, ' '),
          context: stack.filter((b) => b.prelude.startsWith('@')).map((b) => b.prelude.replace(/\\s+/g, ' ')).join(' / '),
          // Nested rules (CSS nesting) are counted on their own, so their text is cut from the parent.
          declarations: parseDeclarations(body.replace(/[^;{}]*\\{[^{}]*\\}/g, '')),
          line: block.line,
        });
      }
      start = i + 1;
    } else if (ch === ';' && !parens && stack.length === 0) start = i + 1; // @import and similar
  }
  return rules;
}

function parseDeclarations(body) {
  const out = [];
  let depth = 0;
  let quote = null;
  let cur = '';
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quote) {
      cur += ch;
      if (ch === '\\\\') cur += body[++i] ?? '';
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ';' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out
    .map((d) => d.trim())
    .filter((d) => d.includes(':'))
    .map((d) => {
      const at = d.indexOf(':');
      const value = d.slice(at + 1).trim();
      return { property: d.slice(0, at).trim().toLowerCase().replace(/^--/, '--'), value: value.replace(/\\s*!important$/i, ''), important: /!important$/i.test(value) };
    });
}

const valueKind = (v) => (/^-\\w+-/.exec(v) || /^([\\w-]+)\\(/.exec(v) || [''])[0];
// Deliberate fallbacks: a vendor-prefixed value next to the standard one, or a plain value followed by a
// newer function (width: 100px; width: calc(...)). Anything else means the first value never applies.
function isFallback(first, second) {
  const a = valueKind(first);
  const b = valueKind(second);
  return a !== b && (a.startsWith('-') || b.startsWith('-') || b !== '');
}

/** Specificity of one selector as [ids, classes, elements]. */
export function specificity(selector) {
  let s = selector;
  let extra = [0, 0, 0];
  // :is(), :not() and :has() count as their most specific argument; :where() counts as zero.
  s = s.replace(/:where\\((?:[^()]|\\([^()]*\\))*\\)/g, '');
  s = s.replace(/:(is|not|has|matches)\\(((?:[^()]|\\([^()]*\\))*)\\)/g, (_m, _n, inner) => {
    const best = inner.split(',').map((x) => specificity(x.trim())).sort(compareSpecificity).pop() || [0, 0, 0];
    extra = extra.map((v, i) => v + best[i]);
    return '';
  });
  s = s.replace(/"[^"]*"|'[^']*'/g, '');
  const ids = (s.match(/#[\\w-]+/g) || []).length;
  const classes = (s.match(/\\.[\\w-]+|\\[[^\\]]*\\]|(?<!:):(?!:)[\\w-]+(\\([^)]*\\))?/g) || []).length;
  const elements = (s.replace(/\\[[^\\]]*\\]|\\([^)]*\\)/g, '').match(/(^|[\\s>+~])[a-zA-Z][\\w-]*|::[\\w-]+/g) || []).length;
  return [ids + extra[0], classes + extra[1], elements + extra[2]];
}

export function compareSpecificity(a, b) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** Collects class names and ids used in HTML, JSX, Vue or Svelte markup. */
export function collectMarkupNames(markup) {
  const classes = new Set();
  const ids = new Set();
  for (const m of markup.matchAll(/\\b(?:class|className)\\s*=\\s*(?:"([^"]*)"|'([^']*)'|\\{\`([^\`]*)\`\\})/g)) {
    for (const c of (m[1] ?? m[2] ?? m[3] ?? '').split(/\\s+/)) if (/^[\\w-]+$/.test(c)) classes.add(c);
  }
  for (const m of markup.matchAll(/\\bclassList\\.(?:add|toggle)\\(\\s*['"]([\\w-]+)['"]/g)) classes.add(m[1]);
  for (const m of markup.matchAll(/\\bid\\s*=\\s*["']([\\w-]+)["']/g)) ids.add(m[1]);
  return { classes, ids };
}

/**
 * Analyzes CSS. Options: maxSpecificity ([1, 3, 3]), maxCompound (4 parts), markup (strings to check class use).
 * Returns { stats, issues: [{ type, severity, line, selector, message }] }.
 */
export function analyzeCss(css, options = {}) {
  const o = { maxSpecificity: [1, 3, 3], maxCompound: 4, markup: null, ...options };
  const rules = parseRules(css);
  const issues = [];
  const add = (type, severity, rule, message) => issues.push({ type, severity, line: rule?.line ?? null, selector: rule?.selector ?? null, message });

  const seen = new Map();
  let importants = 0;
  for (const rule of rules) {
    if (!rule.declarations.length) add('empty-rule', 'warning', rule, 'Rule has no declarations');

    const key = \`\${rule.context}|\${rule.selector}\`;
    if (seen.has(key)) add('duplicate-selector', 'warning', rule, \`Same selector also on line \${seen.get(key).line}; merge them\`);
    else seen.set(key, rule);

    const props = new Map();
    for (const d of rule.declarations) {
      if (d.important) importants++;
      const prev = props.get(d.property);
      if (prev) {
        if (prev.value === d.value) add('duplicate-declaration', 'error', rule, \`"\${d.property}: \${d.value}" appears twice\`);
        else if (!isFallback(prev.value, d.value)) add('overridden-declaration', 'warning', rule, \`"\${d.property}" is set twice; the first value never applies\`);
      }
      props.set(d.property, d);
    }

    for (const sel of rule.selector.split(',').map((x) => x.trim())) {
      const spec = specificity(sel);
      if (compareSpecificity(spec, o.maxSpecificity) > 0) add('high-specificity', 'warning', rule, \`"\${sel}" has specificity \${spec.join(',')}, above \${o.maxSpecificity.join(',')}\`);
      const parts = sel.split(/\\s*[\\s>+~]\\s*/).filter(Boolean).length;
      if (parts > o.maxCompound) add('long-selector', 'warning', rule, \`"\${sel}" chains \${parts} parts; tie it to a class instead\`);
      if (/#[\\w-]+/.test(sel)) add('id-selector', 'info', rule, \`"\${sel}" styles by id, which is hard to override\`);
    }
  }

  // Custom properties defined but never read
  const defined = new Map();
  for (const rule of rules) for (const d of rule.declarations) if (d.property.startsWith('--') && !defined.has(d.property)) defined.set(d.property, rule);
  const used = new Set([...css.matchAll(/var\\(\\s*(--[\\w-]+)/g)].map((m) => m[1]));
  for (const [prop, rule] of defined) if (!used.has(prop)) add('unused-custom-property', 'info', rule, \`\${prop} is defined but never used with var()\`);

  // Classes and ids missing from the markup (only when markup is given)
  if (o.markup) {
    const names = { classes: new Set(), ids: new Set() };
    for (const text of [].concat(o.markup)) {
      const found = collectMarkupNames(text);
      found.classes.forEach((c) => names.classes.add(c));
      found.ids.forEach((c) => names.ids.add(c));
    }
    for (const rule of rules) {
      const alive = rule.selector.split(',').some((sel) => {
        const cls = [...sel.matchAll(/\\.([\\w-]+)/g)].map((m) => m[1]);
        const ids = [...sel.matchAll(/#([\\w-]+)/g)].map((m) => m[1]);
        return cls.every((c) => names.classes.has(c)) && ids.every((i) => names.ids.has(i));
      });
      if (!alive) add('unused-selector', 'warning', rule, 'No element in the markup matches this selector');
    }
  }

  const declarations = rules.reduce((n, r) => n + r.declarations.length, 0);
  const maxSpec = rules.flatMap((r) => r.selector.split(',').map((s) => specificity(s.trim()))).sort(compareSpecificity).pop() || [0, 0, 0];
  return {
    stats: { rules: rules.length, declarations, importants, customProperties: defined.size, maxSpecificity: maxSpec, bytes: new TextEncoder().encode(css).length },
    issues,
  };
}`,
      "bin/prizm-css-analyze.mjs": `#!/usr/bin/env node
// CSS Analyzer CLI - Prizm
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { analyzeCss } from '../src/analyzeCss.js';

const HELP = \`Usage: prizm-css-analyze <css files or folders...> [options]

  --markup <files or folders>  HTML/JSX/Vue/Svelte to check class use against (repeatable)
  --max-specificity <a,b,c>    Flag selectors above this (default 1,3,3)
  --max-parts <n>              Flag selectors chaining more parts (default 4)
  --fail-on error|warning      Exit 1 when issues of this level exist (default error)
  --json                       Print results as JSON
\`;

const MARKUP = /\\.(html?|jsx|tsx|vue|svelte|astro)$/i;

function files(inputs, test) {
  const out = [];
  const walk = (p) => {
    if (statSync(p).isDirectory()) {
      for (const n of readdirSync(p)) if (n !== 'node_modules' && !n.startsWith('.') && n !== 'dist') walk(path.join(p, n));
    } else if (test(p)) out.push(p);
  };
  inputs.forEach(walk);
  return out;
}

const args = { css: [], markup: [], failOn: 'error', maxSpecificity: [1, 3, 3], maxParts: 4 };
try {
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--json') args.json = true;
    else if (a === '--markup') args.markup.push(argv[++i]);
    else if (a === '--fail-on') args.failOn = argv[++i];
    else if (a === '--max-parts') args.maxParts = Number(argv[++i]);
    else if (a === '--max-specificity') {
      args.maxSpecificity = String(argv[++i]).split(',').map(Number);
      if (args.maxSpecificity.length !== 3 || args.maxSpecificity.some((n) => !Number.isInteger(n))) throw new Error('--max-specificity looks like 1,3,3');
    } else if (a.startsWith('--')) throw new Error(\`Unknown option: \${a}\`);
    else args.css.push(a);
  }
  if (!['error', 'warning'].includes(args.failOn)) throw new Error('--fail-on is error or warning');
  if (args.help || !args.css.length) {
    process.stdout.write(HELP);
    process.exit(args.help ? 0 : 2);
  }

  const markup = args.markup.length ? files(args.markup, (p) => MARKUP.test(p)).map((f) => readFileSync(f, 'utf8')) : null;
  const report = [];
  let fail = false;
  for (const file of files(args.css, (p) => p.toLowerCase().endsWith('.css'))) {
    const res = analyzeCss(readFileSync(file, 'utf8'), { maxSpecificity: args.maxSpecificity, maxCompound: args.maxParts, markup });
    report.push({ file, ...res });
    if (res.issues.some((x) => x.severity === 'error' || (args.failOn === 'warning' && x.severity === 'warning'))) fail = true;
  }
  if (args.json) console.log(JSON.stringify(report, null, 2));
  else
    for (const r of report) {
      const s = r.stats;
      console.log(\`\${r.file}: \${s.rules} rules, \${s.declarations} declarations, \${s.importants} !important, max specificity \${s.maxSpecificity.join(',')}\`);
      for (const x of r.issues) console.log(\`  \${x.severity.padEnd(7)} line \${String(x.line ?? '-').padEnd(5)} \${x.message} [\${x.type}]\`);
    }
  process.exit(fail ? 1 : 0);
} catch (err) {
  console.error(\`prizm-css-analyze: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# CSS Analyzer CLI

Reports maintainability problems in stylesheets, with line numbers.

\`\`\`sh
node bin/prizm-css-analyze.mjs src/styles
node bin/prizm-css-analyze.mjs dist/app.css --markup src --fail-on warning
\`\`\`

## Finds
- Rules repeated with the same selector in the same \`@media\` or other context
- A declaration repeated exactly (error), or set twice so the first never applies (warning). Deliberate fallbacks such as \`display: -webkit-box; display: flex\` or \`width: 100px; width: calc(...)\` are not flagged
- Selectors above a specificity limit (\`--max-specificity 1,3,3\`) or chaining too many parts (\`--max-parts 4\`)
- Id selectors, empty rules and \`!important\` counts
- Custom properties defined but never used with \`var()\`
- With \`--markup\`: selectors whose classes or ids appear nowhere in your HTML, JSX, Vue, Svelte or Astro files

Markup checks look at class names written in the files, so classes built at runtime from strings may show up as unused. Review those before deleting.`,
    },
  },
  {
    id: "design-token-diff-cli",
    title: "Design Token Diff CLI",
    label: "Token Diff - Prizm",
    category: 'cli',
    description: "Compares two design-token files and reports added, removed, and modified tokens with optional machine-readable output.",
    tagline: "Added, removed, changed and renamed tokens between two files.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI", "W3C DTCG"],
    tags: ["cli", "tokens", "diff", "release-notes"],
    previewColors: ["#181A20", "#65BFA5", "#E5484D"],
    installCommand: "node bin/prizm-tokens-diff.mjs old.json new.json --format markdown",
    files: {
      "package.json": `{
  "name": "@prizm-color/token-diff",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-tokens-diff": "./bin/prizm-tokens-diff.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ]
}`,
      "src/diffTokens.js": `// Design Token Diff - Prizm
// Compares two token files (W3C DTCG, or plain nested JSON) and reports what was added, removed and changed.

/** Flattens a token tree to { "path.to.token": { value, type } }. Group $type values are inherited. */
export function flattenTokens(doc) {
  const out = {};
  const walk = (node, path, type) => {
    if (node === null || typeof node !== 'object' || Array.isArray(node)) {
      out[path] = { value: node, type: type ?? null }; // plain JSON leaf
      return;
    }
    const t = node.$type ?? type;
    if ('$value' in node) {
      out[path] = { value: node.$value, type: t ?? null };
      return;
    }
    for (const [key, child] of Object.entries(node)) if (!key.startsWith('$')) walk(child, path ? \`\${path}.\${key}\` : key, t);
  };
  walk(doc, '', undefined);
  return out;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Diffs two token documents. Returns { added, removed, changed, renamed, unchanged } where
 * renamed pairs a removed and an added token with the same type and value.
 */
export function diffTokens(before, after) {
  const a = flattenTokens(before);
  const b = flattenTokens(after);
  let added = Object.keys(b).filter((k) => !(k in a)).map((path) => ({ path, ...b[path] }));
  let removed = Object.keys(a).filter((k) => !(k in b)).map((path) => ({ path, ...a[path] }));
  const changed = [];
  let unchanged = 0;
  for (const path of Object.keys(a)) {
    if (!(path in b)) continue;
    if (same(a[path], b[path])) unchanged++;
    else changed.push({ path, before: a[path].value, after: b[path].value, typeBefore: a[path].type, typeAfter: b[path].type });
  }
  // A token whose value moved to a new name, one-to-one, is most likely a rename.
  const renamed = [];
  for (const r of [...removed]) {
    const matches = added.filter((x) => same(x.value, r.value) && x.type === r.type);
    const sources = removed.filter((x) => same(x.value, r.value) && x.type === r.type);
    if (matches.length === 1 && sources.length === 1) {
      renamed.push({ from: r.path, to: matches[0].path, value: r.value });
      added = added.filter((x) => x !== matches[0]);
      removed = removed.filter((x) => x !== r);
    }
  }
  return { added, removed, changed, renamed, unchanged };
}

const show = (v) => (typeof v === 'string' ? v : JSON.stringify(v));

/** Formats a diff as text, markdown or json. */
export function formatDiff(diff, format = 'text') {
  if (format === 'json') return JSON.stringify(diff, null, 2) + '\\n';
  const lines = [];
  const md = format === 'markdown';
  if (format !== 'text' && !md) throw new Error(\`Unknown format: \${format}\`);
  const section = (title, items, line) => {
    if (!items.length) return;
    lines.push(md ? \`\\n### \${title} (\${items.length})\\n\` : \`\\n\${title} (\${items.length})\`);
    for (const x of items) lines.push(md ? \`- \${line(x).replace(/^(\\S+)/, '\`$1\`')}\` : \`  \${line(x)}\`);
  };
  lines.push(\`\${diff.added.length} added, \${diff.removed.length} removed, \${diff.changed.length} changed, \${diff.renamed.length} renamed, \${diff.unchanged} unchanged\`);
  section('Added', diff.added, (x) => \`\${x.path} = \${show(x.value)}\`);
  section('Removed', diff.removed, (x) => \`\${x.path} (was \${show(x.value)})\`);
  section('Changed', diff.changed, (x) => \`\${x.path}: \${show(x.before)} -> \${show(x.after)}\${x.typeBefore !== x.typeAfter ? \` (type \${x.typeBefore} -> \${x.typeAfter})\` : ''}\`);
  section('Renamed', diff.renamed, (x) => \`\${x.from} -> \${x.to}\`);
  return lines.join('\\n').trim() + '\\n';
}`,
      "bin/prizm-tokens-diff.mjs": `#!/usr/bin/env node
// Design Token Diff CLI - Prizm
import { readFileSync, writeFileSync } from 'node:fs';
import { diffTokens, formatDiff } from '../src/diffTokens.js';

const HELP = \`Usage: prizm-tokens-diff <before.json> <after.json> [options]

  --format text|markdown|json   Output format (default text)
  --out <file>                  Write the report to a file
  --fail-on-removed             Exit 1 when tokens were removed or renamed (breaking changes)
  --fail-on-change              Exit 1 on any difference
\`;

const args = { files: [], format: 'text' };
try {
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--format') args.format = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--fail-on-removed') args.failRemoved = true;
    else if (a === '--fail-on-change') args.failChange = true;
    else if (a.startsWith('--')) throw new Error(\`Unknown option: \${a}\`);
    else args.files.push(a);
  }
  if (args.help || args.files.length !== 2) {
    process.stdout.write(HELP);
    process.exit(args.help ? 0 : 2);
  }
  const [before, after] = args.files.map((f) => {
    try {
      return JSON.parse(readFileSync(f, 'utf8'));
    } catch (err) {
      throw new Error(\`\${f}: \${err.message}\`);
    }
  });
  const diff = diffTokens(before, after);
  const report = formatDiff(diff, args.format);
  if (args.out) writeFileSync(args.out, report);
  else process.stdout.write(report);
  const breaking = diff.removed.length + diff.renamed.length > 0;
  const anyChange = breaking || diff.added.length + diff.changed.length > 0;
  process.exit((args.failRemoved && breaking) || (args.failChange && anyChange) ? 1 : 0);
} catch (err) {
  console.error(\`prizm-tokens-diff: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# Design Token Diff CLI

Compares two token files and lists what changed: handy for release notes and for catching breaking changes in review.

\`\`\`sh
node bin/prizm-tokens-diff.mjs tokens.v1.json tokens.v2.json
node bin/prizm-tokens-diff.mjs main.json branch.json --format markdown --out TOKENS-CHANGES.md
node bin/prizm-tokens-diff.mjs old.json new.json --fail-on-removed   # exit 1 on breaking changes
\`\`\`

Reads W3C DTCG files (group \`$type\` is inherited) and plain nested JSON. A token removed and another added with the same value and type is reported as a rename. Values are compared as written, so aliases count as their reference text.

Formats: \`text\`, \`markdown\`, \`json\`. Library: \`diffTokens(before, after)\`, \`formatDiff(diff, format)\`.`,
    },
  },
  {
    id: "prizm-export-cli",
    title: "Prizm Export CLI",
    label: "Prizm Export - Prizm",
    category: 'cli',
    description: "Converts .prizm project files into standalone CSS, SCSS, JSON, SVG, and other supported export formats.",
    tagline: "Turn .prizm projects into CSS, SCSS, tokens, SVG and palette files.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI", ".prizm"],
    tags: ["cli", "export", "prizm", "palette"],
    previewColors: ["#8B75C9", "#181A20", "#F6F7F9"],
    installCommand: "node bin/prizm-export.mjs project.prizm --format css,svg --out exports",
    files: {
      "package.json": `{
  "name": "@prizm-color/prizm-export",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-export": "./bin/prizm-export.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ]
}`,
      "src/prizmExport.js": `// Prizm Export - Prizm
// Reads .prizm project files (a ZIP with manifest.json and project.json) and turns the palette into
// CSS, SCSS, DTCG JSON, an SVG swatch sheet, a GIMP palette or a plain list.

export const SUPPORTED_VERSION = 1;
export const FORMATS = { css: 'css', scss: 'scss', json: 'tokens.json', svg: 'svg', gpl: 'gpl', txt: 'txt' };
const HEX = /^#[0-9a-f]{6}$/i;
const MAX_ENTRY = 2 * 1024 * 1024;

/**
 * Reads one entry from a ZIP. inflateRaw(bytes) is needed for compressed entries:
 * pass zlib.inflateRawSync in Node. Files saved by Prizm itself are stored uncompressed.
 */
export function readZipEntry(bytes, wanted, inflateRaw) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (v.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error('Not a .prizm file (no ZIP directory)');
  let p = v.getUint32(end + 16, true);
  const count = v.getUint16(end + 10, true);
  for (let n = 0; n < count; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('Damaged .prizm file');
    const method = v.getUint16(p + 10, true);
    const size = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true);
    const local = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    if (name !== wanted) continue;
    if (size > MAX_ENTRY) throw new Error(\`\${name} is too large\`);
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const raw = bytes.subarray(start, start + size);
    if (method === 0) return raw;
    if (method === 8 && inflateRaw) return new Uint8Array(inflateRaw(raw));
    throw new Error(\`Can't read \${name}: unsupported compression\`);
  }
  return null;
}

/** Parses and validates a .prizm file. Returns { manifest, project }. */
export function readPrizm(bytes, inflateRaw) {
  const json = (name) => {
    const entry = readZipEntry(bytes, name, inflateRaw);
    if (!entry) throw new Error(\`Not a .prizm file (no \${name})\`);
    return JSON.parse(new TextDecoder().decode(entry));
  };
  const manifest = json('manifest.json');
  if (manifest.format !== 'prizm-project') throw new Error('Not a .prizm project file');
  if (manifest.version > SUPPORTED_VERSION) throw new Error(\`Saved by a newer Prizm (format \${manifest.version}); update prizm-export\`);
  const project = json('project.json');
  const palette = Array.isArray(project.palette) ? project.palette : [];
  if (!HEX.test(project.activeColor || '') || !palette.every((c) => HEX.test(c))) throw new Error('The project has invalid colors');
  return { manifest, project: { activeColor: project.activeColor.toLowerCase(), palette: palette.map((c) => c.toLowerCase()), paletteNames: Array.isArray(project.paletteNames) ? project.paletteNames.map(String) : [] } };
}

const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^\\w\\s-]/g, '').trim().replace(/[\\s_]+/g, '-').replace(/-+/g, '-');

/** Palette colors with unique, CSS-safe names (from the project's names, else color-1, color-2...). */
export function namedColors(project) {
  const used = new Set();
  return project.palette.map((hex, i) => {
    let name = slug(project.paletteNames[i] || '') || \`color-\${i + 1}\`;
    if (/^\\d/.test(name)) name = \`color-\${name}\`;
    let unique = name;
    for (let n = 2; used.has(unique); n++) unique = \`\${name}-\${n}\`;
    used.add(unique);
    return { name: unique, label: project.paletteNames[i] || \`Color \${i + 1}\`, hex };
  });
}

const escapeXml = (s) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);

/** Exports a project in one format: css, scss, json, svg, gpl or txt. */
export function exportProject(project, format, { prefix = 'prizm', title = 'Prizm palette' } = {}) {
  const colors = namedColors(project);
  switch (format) {
    case 'css':
      return \`:root {\\n  --\${prefix}-active: \${project.activeColor};\\n\${colors.map((c) => \`  --\${prefix}-\${c.name}: \${c.hex};\`).join('\\n')}\\n}\\n\`;
    case 'scss':
      return \`$\${prefix}-active: \${project.activeColor};\\n\${colors.map((c) => \`$\${prefix}-\${c.name}: \${c.hex};\`).join('\\n')}\\n\\n$\${prefix}-palette: (\\n\${colors.map((c) => \`  "\${c.name}": \${c.hex},\`).join('\\n')}\\n);\\n\`;
    case 'json':
      return JSON.stringify({ [prefix]: { $type: 'color', active: { $value: project.activeColor }, ...Object.fromEntries(colors.map((c) => [c.name, { $value: c.hex, $description: c.label }])) } }, null, 2) + '\\n';
    case 'txt':
      return colors.map((c) => \`\${c.hex}  \${c.label}\`).join('\\n') + '\\n';
    case 'gpl':
      return \`GIMP Palette\\nName: \${title}\\nColumns: \${Math.min(colors.length, 8)}\\n#\\n\${colors.map((c) => {
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.hex.slice(i, i + 2), 16));
        return \`\${String(r).padStart(3)} \${String(g).padStart(3)} \${String(b).padStart(3)}\\t\${c.label}\`;
      }).join('\\n')}\\n\`;
    case 'svg': {
      const w = 120;
      const h = 150;
      const items = colors.map((c, i) => \`  <g transform="translate(\${i * (w + 16)} 0)">\\n    <rect width="\${w}" height="\${w}" rx="8" fill="\${c.hex}"/>\\n    <text x="0" y="\${w + 20}" font-family="system-ui, sans-serif" font-size="13" fill="#1d1d1f">\${escapeXml(c.label)}</text>\\n    <text x="0" y="\${w + 38}" font-family="ui-monospace, monospace" font-size="12" fill="#5f5f66">\${c.hex}</text>\\n  </g>\`);
      const width = Math.max(1, colors.length * (w + 16) - 16);
      return \`<svg xmlns="http://www.w3.org/2000/svg" width="\${width}" height="\${h + 10}" viewBox="0 0 \${width} \${h + 10}" role="img" aria-label="\${escapeXml(title)}">\\n  <title>\${escapeXml(title)}</title>\\n\${items.join('\\n')}\\n</svg>\\n\`;
    }
    default:
      throw new Error(\`Unknown format "\${format}". Formats: \${Object.keys(FORMATS).join(', ')}\`);
  }
}`,
      "bin/prizm-export.mjs": `#!/usr/bin/env node
// Prizm Export CLI - Prizm
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { exportProject, FORMATS, readPrizm } from '../src/prizmExport.js';

const HELP = \`Usage: prizm-export <project.prizm> [options]

  --format <list>   Comma-separated: \${Object.keys(FORMATS).join(', ')} (default css)
  --out <folder>    Write files here (default: print a single format)
  --prefix <name>   Variable prefix (default prizm)
  --name <name>     Output file name without extension (default: the project file's name)
\`;

try {
  const argv = process.argv.slice(2);
  const args = { formats: ['css'], prefix: 'prizm' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--format') args.formats = String(argv[++i]).split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--prefix') args.prefix = argv[++i];
    else if (a === '--name') args.name = argv[++i];
    else if (a.startsWith('--')) throw new Error(\`Unknown option: \${a}\`);
    else args.file = a;
  }
  if (args.help || !args.file) {
    process.stdout.write(HELP);
    process.exit(args.help ? 0 : 2);
  }
  if (!/^[a-z][\\w-]*$/i.test(args.prefix)) throw new Error('--prefix may use letters, numbers, - and _');
  for (const f of args.formats) if (!FORMATS[f]) throw new Error(\`Unknown format "\${f}"\`);
  if (statSync(args.file).size > 50 * 1024 * 1024) throw new Error('File is too large to be a .prizm project');

  const { project } = readPrizm(new Uint8Array(readFileSync(args.file)), inflateRawSync);
  const base = args.name || path.basename(args.file, path.extname(args.file));
  if (!args.out) {
    if (args.formats.length > 1) throw new Error('Use --out to write more than one format');
    process.stdout.write(exportProject(project, args.formats[0], { prefix: args.prefix, title: base }));
  } else {
    mkdirSync(args.out, { recursive: true });
    for (const f of args.formats) {
      const file = path.join(args.out, \`\${base}.\${FORMATS[f]}\`);
      writeFileSync(file, exportProject(project, f, { prefix: args.prefix, title: base }));
      console.log(\`Wrote \${file}\`);
    }
  }
} catch (err) {
  console.error(\`prizm-export: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# Prizm Export CLI

Converts \`.prizm\` project files (saved from the Prizm desktop app) into files your code and tools can use.

\`\`\`sh
node bin/prizm-export.mjs brand.prizm                           # CSS to the terminal
node bin/prizm-export.mjs brand.prizm --format css,scss,json,svg,gpl,txt --out exports
\`\`\`

## Formats
- \`css\`: custom properties on \`:root\`, named after your palette names
- \`scss\`: variables plus a map
- \`json\`: W3C DTCG tokens (\`brand.tokens.json\`)
- \`svg\`: a labelled swatch sheet
- \`gpl\`: GIMP/Inkscape/Krita palette
- \`txt\`: hex list

Options: \`--prefix\` (prizm), \`--name\`. Files from a newer Prizm format are refused with a clear message, and every color is checked before anything is written.`,
    },
  },
  {
    id: "dependency-audit-cli",
    title: "Dependency Audit CLI",
    label: "Dependency Audit - Prizm",
    category: 'cli',
    description: "Inspects project dependencies, identifies outdated packages, detects known vulnerabilities through supported audit sources, and generates reports.",
    tagline: "Outdated packages and known vulnerabilities from your lockfile.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI", "npm registry", "OSV"],
    tags: ["cli", "security", "dependencies", "ci"],
    previewColors: ["#181A20", "#E5484D", "#65BFA5"],
    installCommand: "node bin/prizm-deps.mjs . --fail-on high",
    files: {
      "package.json": `{
  "name": "@prizm-color/dependency-audit",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-deps": "./bin/prizm-deps.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ]
}`,
      "src/dependencyAudit.js": `// Dependency Audit - Prizm
// Reads package.json and package-lock.json, then checks versions against the npm registry and known
// vulnerabilities against OSV (osv.dev). Network calls go through a fetch you pass in.

const REGISTRY = 'https://registry.npmjs.org';
const OSV_BATCH = 'https://api.osv.dev/v1/querybatch';
const OSV_VULN = 'https://api.osv.dev/v1/vulns';

/** Parses "1.2.3", "v1.2.3-beta.1" into { major, minor, patch, pre } or null. */
export function parseVersion(v) {
  const m = /^v?(\\d+)\\.(\\d+)\\.(\\d+)(?:-([\\w.-]+))?/.exec(String(v).trim());
  return m ? { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] || null } : null;
}

/** How far behind \`current\` is: 'major', 'minor', 'patch', 'prerelease' or null when up to date. */
export function versionGap(current, latest) {
  const a = parseVersion(current);
  const b = parseVersion(latest);
  if (!a || !b) return null;
  if (b.major !== a.major) return b.major > a.major ? 'major' : null;
  if (b.minor !== a.minor) return b.minor > a.minor ? 'minor' : null;
  if (b.patch !== a.patch) return b.patch > a.patch ? 'patch' : null;
  if (a.pre && !b.pre) return 'prerelease';
  return null;
}

/**
 * Lists installed packages from a lockfile (v2/v3 "packages", or v1 "dependencies").
 * Returns [{ name, version, direct, dev }].
 */
export function readLockfile(lock, pkg = {}) {
  const direct = new Set([...Object.keys(pkg.dependencies || {}), ...Object.keys(pkg.optionalDependencies || {})]);
  const directDev = new Set(Object.keys(pkg.devDependencies || {}));
  const seen = new Map();
  // Only the top-level copy of a package is the one package.json asked for; nested copies belong to other packages.
  const add = (name, version, dev, topLevel) => {
    if (!name || !version || !parseVersion(version)) return;
    const key = \`\${name}@\${version}\`;
    const isDirect = topLevel && (direct.has(name) || directDev.has(name));
    const prev = seen.get(key);
    if (!prev) seen.set(key, { name, version, direct: isDirect, dev: Boolean(dev) || (isDirect && directDev.has(name)) });
    else if (isDirect) prev.direct = true;
  };
  if (lock.packages) {
    for (const [p, info] of Object.entries(lock.packages)) {
      if (!p || info.link) continue; // the root project, or a workspace link
      const name = info.name || p.slice(p.lastIndexOf('node_modules/') + 'node_modules/'.length);
      add(name, info.version, info.dev, p.lastIndexOf('node_modules/') === 0);
    }
  } else if (lock.dependencies) {
    const walk = (deps, topLevel) => {
      for (const [name, info] of Object.entries(deps)) {
        add(name, info.version, info.dev, topLevel);
        if (info.dependencies) walk(info.dependencies, false);
      }
    };
    walk(lock.dependencies, true);
  } else throw new Error('Unrecognised lockfile: expected "packages" or "dependencies"');
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
}

const SEVERITY_ORDER = ['unknown', 'low', 'moderate', 'high', 'critical'];

// OSV records give severity as a CVSS vector or a database-specific label; the label is used when present.
function severityOf(vuln) {
  const label = String(vuln?.database_specific?.severity || '').toLowerCase();
  if (SEVERITY_ORDER.includes(label)) return label;
  if (label === 'medium') return 'moderate';
  return 'unknown';
}

/**
 * Runs the audit. options: { fetch, outdated (true), vulnerabilities (true), includeDev (true), concurrency (8) }.
 * Returns { packages, outdated: [...], vulnerabilities: [...], errors: [...] }.
 */
export async function auditDependencies(pkg, lock, options = {}) {
  const o = { outdated: true, vulnerabilities: true, includeDev: true, concurrency: 8, ...options };
  if (typeof o.fetch !== 'function') throw new Error('Pass a fetch function (for example globalThis.fetch)');
  const all = readLockfile(lock, pkg).filter((p) => o.includeDev || !p.dev);
  const errors = [];
  const outdated = [];
  const vulnerabilities = [];

  if (o.outdated) {
    const directs = all.filter((p) => p.direct);
    let i = 0;
    const worker = async () => {
      while (i < directs.length) {
        const p = directs[i++];
        try {
          const res = await o.fetch(\`\${REGISTRY}/\${p.name.replace('/', '%2f')}/latest\`, { headers: { accept: 'application/json' } });
          if (!res.ok) throw new Error(\`registry answered \${res.status}\`);
          const latest = (await res.json()).version;
          const gap = versionGap(p.version, latest);
          if (gap) outdated.push({ name: p.name, current: p.version, latest, gap, dev: p.dev });
        } catch (err) {
          errors.push(\`\${p.name}: \${err.message}\`);
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(o.concurrency, directs.length) }, worker));
    outdated.sort((a, b) => ['major', 'minor', 'patch', 'prerelease'].indexOf(a.gap) - ['major', 'minor', 'patch', 'prerelease'].indexOf(b.gap) || a.name.localeCompare(b.name));
  }

  if (o.vulnerabilities && all.length) {
    const ids = new Map();
    for (let start = 0; start < all.length; start += 500) {
      const chunk = all.slice(start, start + 500);
      try {
        const res = await o.fetch(OSV_BATCH, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ queries: chunk.map((p) => ({ package: { name: p.name, ecosystem: 'npm' }, version: p.version })) }),
        });
        if (!res.ok) throw new Error(\`OSV answered \${res.status}\`);
        const data = await res.json();
        data.results.forEach((r, k) => {
          for (const v of r.vulns || []) ids.set(\`\${v.id}|\${chunk[k].name}@\${chunk[k].version}\`, { id: v.id, pkg: chunk[k] });
        });
      } catch (err) {
        errors.push(\`vulnerability lookup: \${err.message}\`);
      }
    }
    // The batch answer has ids only; details (summary, severity, fixed version) come one by one.
    const details = new Map();
    for (const { id } of ids.values()) {
      if (details.has(id)) continue;
      try {
        const res = await o.fetch(\`\${OSV_VULN}/\${encodeURIComponent(id)}\`);
        details.set(id, res.ok ? await res.json() : null);
      } catch {
        details.set(id, null);
      }
    }
    for (const { id, pkg: p } of ids.values()) {
      const d = details.get(id);
      // An advisory can list several ranges (for example 0.x and 1.x); the fix is the lowest fixed version above ours.
      const fixes = (d?.affected || [])
        .filter((a) => a.package?.name === p.name)
        .flatMap((a) => (a.ranges || []).flatMap((r) => r.events || []))
        .map((e) => e.fixed)
        .filter((f) => f && versionGap(p.version, f));
      const fixed = fixes.sort((x, y) => (versionGap(y, x) ? 1 : versionGap(x, y) ? -1 : 0))[0] || null;
      vulnerabilities.push({ id, name: p.name, version: p.version, severity: severityOf(d), summary: d?.summary || '', fixedIn: fixed, aliases: d?.aliases || [], direct: p.direct, dev: p.dev });
    }
    vulnerabilities.sort((a, b) => SEVERITY_ORDER.indexOf(b.severity) - SEVERITY_ORDER.indexOf(a.severity) || a.name.localeCompare(b.name));
  }

  return { packages: all.length, outdated, vulnerabilities, errors };
}

/** True when a vulnerability at or above \`level\` was found. */
export function failsAt(report, level) {
  const min = SEVERITY_ORDER.indexOf(level);
  return report.vulnerabilities.some((v) => SEVERITY_ORDER.indexOf(v.severity) >= min && v.severity !== 'unknown') || (level === 'unknown' && report.vulnerabilities.length > 0);
}

export function formatReport(report, format = 'text') {
  if (format === 'json') return JSON.stringify(report, null, 2) + '\\n';
  const md = format === 'markdown';
  const out = [\`\${report.packages} packages checked: \${report.outdated.length} outdated, \${report.vulnerabilities.length} known vulnerabilities\`];
  if (report.vulnerabilities.length) {
    out.push(md ? '\\n### Vulnerabilities\\n\\n| Severity | Package | Advisory | Fixed in |\\n|---|---|---|---|' : '\\nVulnerabilities');
    for (const v of report.vulnerabilities) out.push(md ? \`| \${v.severity} | \${v.name}@\${v.version} | \${v.id} \${v.summary} | \${v.fixedIn || 'no fix yet'} |\` : \`  \${v.severity.padEnd(9)} \${v.name}@\${v.version}  \${v.id}  \${v.summary}\${v.fixedIn ? \`  (fixed in \${v.fixedIn})\` : ''}\`);
  }
  if (report.outdated.length) {
    out.push(md ? '\\n### Outdated\\n\\n| Package | Current | Latest | Update |\\n|---|---|---|---|' : '\\nOutdated');
    for (const p of report.outdated) out.push(md ? \`| \${p.name} | \${p.current} | \${p.latest} | \${p.gap} |\` : \`  \${p.gap.padEnd(10)} \${p.name}  \${p.current} -> \${p.latest}\${p.dev ? '  (dev)' : ''}\`);
  }
  if (report.errors.length) out.push('\\nCould not check:', ...report.errors.map((e) => \`  \${e}\`));
  return out.join('\\n') + '\\n';
}`,
      "bin/prizm-deps.mjs": `#!/usr/bin/env node
// Dependency Audit CLI - Prizm
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { auditDependencies, failsAt, formatReport } from '../src/dependencyAudit.js';

const HELP = \`Usage: prizm-deps [project folder] [options]

  --no-outdated            Skip the npm registry version check
  --no-vulns               Skip the OSV vulnerability check
  --prod                   Leave out devDependencies
  --fail-on <level>        Exit 1 at low|moderate|high|critical (default high)
  --format text|markdown|json
  --out <file>             Write the report to a file
Needs package.json and package-lock.json. Sends package names and versions to registry.npmjs.org and api.osv.dev.
\`;

try {
  const argv = process.argv.slice(2);
  const args = { dir: '.', outdated: true, vulns: true, includeDev: true, failOn: 'high', format: 'text' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      process.stdout.write(HELP);
      process.exit(0);
    } else if (a === '--no-outdated') args.outdated = false;
    else if (a === '--no-vulns') args.vulns = false;
    else if (a === '--prod') args.includeDev = false;
    else if (a === '--fail-on') args.failOn = argv[++i];
    else if (a === '--format') args.format = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (a.startsWith('--')) throw new Error(\`Unknown option: \${a}\`);
    else args.dir = a;
  }
  if (!['low', 'moderate', 'high', 'critical'].includes(args.failOn)) throw new Error('--fail-on is low, moderate, high or critical');
  const read = (name) => {
    try {
      return JSON.parse(readFileSync(path.join(args.dir, name), 'utf8'));
    } catch {
      throw new Error(\`Can't read \${path.join(args.dir, name)}\`);
    }
  };
  const report = await auditDependencies(read('package.json'), read('package-lock.json'), {
    fetch: globalThis.fetch,
    outdated: args.outdated,
    vulnerabilities: args.vulns,
    includeDev: args.includeDev,
  });
  const text = formatReport(report, args.format);
  if (args.out) writeFileSync(args.out, text);
  else process.stdout.write(text);
  process.exit(failsAt(report, args.failOn) ? 1 : 0);
} catch (err) {
  console.error(\`prizm-deps: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# Dependency Audit CLI

Reads \`package.json\` and \`package-lock.json\`, then:
- checks each direct dependency against the npm registry and reports major, minor and patch updates;
- checks every installed package version against OSV (osv.dev), which includes the GitHub Advisory Database, and reports advisories with severity and the version that fixes them.

\`\`\`sh
node bin/prizm-deps.mjs                      # this folder
node bin/prizm-deps.mjs ../api --prod --format markdown --out audit.md
node bin/prizm-deps.mjs --fail-on moderate   # CI: exit 1 at moderate or worse
\`\`\`

Options: \`--no-outdated\`, \`--no-vulns\`, \`--prod\`, \`--fail-on low|moderate|high|critical\` (high), \`--format text|markdown|json\`.

Package names and versions are sent to registry.npmjs.org and api.osv.dev, and nothing else. Lockfile versions 1, 2 and 3 are supported.`,
    },
  },
  {
    id: "image-batch-converter-cli",
    title: "Image Batch Converter CLI",
    label: "Image Converter - Prizm",
    category: 'cli',
    description: "Converts images between supported formats, resizes dimensions, optimizes output, and processes entire directories.",
    tagline: "Convert and resize whole folders of images to WebP, AVIF, PNG or JPEG.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI", "sharp"],
    tags: ["cli", "images", "webp", "avif"],
    previewColors: ["#181A20", "#5B9BF8", "#E89378"],
    installCommand: "npm install && node bin/prizm-images.mjs photos --to webp --resize 1600x",
    files: {
      "package.json": `{
  "name": "@prizm-color/image-converter",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-images": "./bin/prizm-images.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ],
  "dependencies": {
    "sharp": "^0.35.6"
  }
}`,
      "src/planConversions.js": `// Image Batch Converter - Prizm
// Works out what to do with each image (output path, size, format, quality). The CLI hands the
// plan to sharp, which does the actual decoding and encoding.

export const OUTPUT_FORMATS = { webp: 'webp', avif: 'avif', png: 'png', jpeg: 'jpg', jpg: 'jpg', gif: 'gif', tiff: 'tiff' };
export const INPUT_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.tif', '.tiff', '.heic', '.heif', '.svg'];
export const FITS = ['inside', 'cover', 'contain', 'fill', 'outside'];
const DEFAULT_QUALITY = { webp: 80, avif: 55, jpeg: 82, jpg: 82, png: null, gif: null, tiff: 85 };

/**
 * Reads a resize spec: "800x" (width), "x600" (height), "800x600" (box), "50%" (scale).
 * Returns { width?, height?, scale? } or null for no resize.
 */
export function parseResize(spec) {
  if (spec === undefined || spec === null || spec === '') return null;
  const s = String(spec).trim().toLowerCase();
  let m = /^(\\d+(?:\\.\\d+)?)%$/.exec(s);
  if (m) {
    const scale = Number(m[1]) / 100;
    if (scale <= 0 || scale > 4) throw new Error('Scale must be above 0% and at most 400%');
    return { scale };
  }
  m = /^(\\d+)?x(\\d+)?$/.exec(s);
  if (!m || (!m[1] && !m[2])) throw new Error(\`Can't read size "\${spec}". Use 800x, x600, 800x600 or 50%\`);
  const out = {};
  if (m[1]) out.width = Number(m[1]);
  if (m[2]) out.height = Number(m[2]);
  if ((out.width ?? 1) < 1 || (out.height ?? 1) < 1 || (out.width ?? 0) > 16384 || (out.height ?? 0) > 16384) throw new Error('Sizes must be 1 to 16384 pixels');
  return out;
}

/** Final pixel size for an image, given its size and the resize spec (never enlarges unless allowed). */
export function targetSize(width, height, resize, { fit = 'inside', enlarge = false } = {}) {
  if (!resize) return { width, height };
  if (resize.scale) {
    const s = enlarge ? resize.scale : Math.min(1, resize.scale);
    return { width: Math.max(1, Math.round(width * s)), height: Math.max(1, Math.round(height * s)) };
  }
  let w = resize.width;
  let h = resize.height;
  if (w && !h) h = Math.round((height * w) / width);
  else if (h && !w) w = Math.round((width * h) / height);
  else if (fit === 'inside' || fit === 'contain') {
    const s = Math.min(w / width, h / height);
    if (fit === 'inside') [w, h] = [Math.round(width * s), Math.round(height * s)];
  }
  if (!enlarge && (w > width || h > height) && fit !== 'cover' && fit !== 'fill') {
    const s = Math.min(width / w, height / h, 1);
    [w, h] = [Math.round(w * s), Math.round(h * s)];
  }
  return { width: Math.max(1, w), height: Math.max(1, h) };
}

const posix = (p) => p.replace(/\\\\/g, '/');

/**
 * Plans conversions. files: paths relative to \`root\` (forward or back slashes). Options:
 *  to (webp), quality, resize ("800x"), fit (inside), enlarge (false), outDir ("converted"),
 *  suffix (""), stripMetadata (true), flatten (false: keep folders).
 * Returns [{ input, output, format, quality, resize, fit, enlarge, stripMetadata }].
 * Throws when two inputs would write the same output file.
 */
export function planConversions(files, options = {}) {
  const o = { to: 'webp', resize: null, fit: 'inside', enlarge: false, outDir: 'converted', suffix: '', stripMetadata: true, flatten: false, ...options };
  const format = String(o.to).toLowerCase();
  if (!OUTPUT_FORMATS[format]) throw new Error(\`Can't convert to "\${o.to}". Use \${Object.keys(OUTPUT_FORMATS).join(', ')}\`);
  if (!FITS.includes(o.fit)) throw new Error(\`fit must be \${FITS.join(', ')}\`);
  const quality = o.quality ?? DEFAULT_QUALITY[format];
  if (quality !== null && (!Number.isInteger(quality) || quality < 1 || quality > 100)) throw new Error('quality must be 1 to 100');
  if (/[\\\\/]/.test(o.suffix)) throw new Error('suffix cannot contain slashes');
  const resize = typeof o.resize === 'string' ? parseResize(o.resize) : o.resize;

  const jobs = [];
  const outputs = new Map();
  for (const file of files) {
    const rel = posix(file);
    const dot = rel.lastIndexOf('.');
    const ext = dot > rel.lastIndexOf('/') ? rel.slice(dot).toLowerCase() : '';
    if (!INPUT_EXTENSIONS.includes(ext)) continue;
    if (rel.split('/').includes('..')) throw new Error(\`Input outside the folder: \${file}\`);
    const stem = rel.slice(0, dot);
    const name = o.flatten ? stem.slice(stem.lastIndexOf('/') + 1) : stem;
    const output = \`\${posix(o.outDir).replace(/\\/$/, '')}/\${name}\${o.suffix}.\${OUTPUT_FORMATS[format]}\`;
    if (outputs.has(output.toLowerCase())) throw new Error(\`\${file} and \${outputs.get(output.toLowerCase())} would both write \${output}; use --suffix or keep folders\`);
    outputs.set(output.toLowerCase(), file);
    jobs.push({ input: rel, output, format: format === 'jpg' ? 'jpeg' : format, quality, resize, fit: o.fit, enlarge: o.enlarge, stripMetadata: o.stripMetadata });
  }
  return jobs;
}`,
      "bin/prizm-images.mjs": `#!/usr/bin/env node
// Image Batch Converter CLI - Prizm
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { INPUT_EXTENSIONS, planConversions, targetSize } from '../src/planConversions.js';

const HELP = \`Usage: prizm-images <folder or files...> [options]

  --to webp|avif|png|jpeg|gif|tiff   Output format (default webp)
  --resize <spec>     800x (width), x600 (height), 800x600 (box), 50% (scale)
  --fit inside|cover|contain|fill|outside   How 800x600 boxes are filled (default inside)
  --enlarge           Allow making images bigger
  --quality <1-100>   Default: webp 80, avif 55, jpeg 82
  --out <folder>      Output folder (default ./converted)
  --suffix <text>     Added to file names, e.g. -800
  --flatten           Put every output in one folder
  --keep-metadata     Keep EXIF/ICC data (stripped by default; it can hold GPS positions)
  --force             Overwrite existing outputs
  --dry-run           Show the plan without converting
\`;

function collect(inputs) {
  const files = [];
  for (const input of inputs) {
    if (statSync(input).isDirectory()) {
      const walk = (dir) => {
        for (const n of readdirSync(dir)) {
          const full = path.join(dir, n);
          if (statSync(full).isDirectory()) {
            if (n !== 'node_modules' && !n.startsWith('.')) walk(full);
          } else if (INPUT_EXTENSIONS.includes(path.extname(n).toLowerCase())) files.push({ root: input, rel: path.relative(input, full) });
        }
      };
      walk(input);
    } else files.push({ root: path.dirname(input), rel: path.basename(input) });
  }
  return files;
}

try {
  const argv = process.argv.slice(2);
  const args = { inputs: [], opts: { outDir: 'converted' } };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      process.stdout.write(HELP);
      process.exit(0);
    } else if (a === '--to') args.opts.to = argv[++i];
    else if (a === '--resize') args.opts.resize = argv[++i];
    else if (a === '--fit') args.opts.fit = argv[++i];
    else if (a === '--enlarge') args.opts.enlarge = true;
    else if (a === '--quality') args.opts.quality = Number(argv[++i]);
    else if (a === '--out') args.opts.outDir = argv[++i];
    else if (a === '--suffix') args.opts.suffix = argv[++i];
    else if (a === '--flatten') args.opts.flatten = true;
    else if (a === '--keep-metadata') args.opts.stripMetadata = false;
    else if (a === '--force') args.force = true;
    else if (a === '--dry-run') args.dry = true;
    else if (a.startsWith('--')) throw new Error(\`Unknown option: \${a}\`);
    else args.inputs.push(a);
  }
  if (!args.inputs.length) {
    process.stdout.write(HELP);
    process.exit(2);
  }
  const found = collect(args.inputs);
  const roots = new Map(found.map((f) => [f.rel.replace(/\\\\/g, '/'), f.root]));
  const jobs = planConversions(found.map((f) => f.rel), args.opts);
  if (!jobs.length) throw new Error('No images found');
  if (args.dry) {
    for (const j of jobs) console.log(\`\${j.input} -> \${j.output}\`);
    process.exit(0);
  }

  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch {
    throw new Error('sharp is missing. Run npm install in this package (or npm install sharp)');
  }

  let done = 0, skipped = 0, failed = 0, before = 0, after = 0;
  const queue = [...jobs];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const input = path.join(roots.get(job.input), job.input);
      if (existsSync(job.output) && !args.force) {
        skipped++;
        continue;
      }
      try {
        let img = sharp(input, { animated: job.format === 'webp' || job.format === 'gif' }).rotate(); // apply EXIF orientation
        if (job.resize) {
          const meta = await sharp(input).metadata();
          const size = targetSize(meta.width, meta.height, job.resize, { fit: job.fit, enlarge: job.enlarge });
          img = img.resize({ width: size.width, height: size.height, fit: job.fit, withoutEnlargement: !job.enlarge });
        }
        if (!job.stripMetadata) img = img.keepMetadata();
        img = img.toFormat(job.format, job.quality ? { quality: job.quality } : {});
        mkdirSync(path.dirname(job.output), { recursive: true });
        const info = await img.toFile(job.output);
        before += statSync(input).size;
        after += info.size;
        done++;
        console.log(\`\${job.input} -> \${job.output} (\${info.width}x\${info.height}, \${Math.round(info.size / 1024)} KB)\`);
      } catch (err) {
        failed++;
        console.error(\`failed: \${job.input}: \${err.message}\`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), 4) }, worker));
  console.log(\`\${done} converted, \${skipped} skipped (exists; use --force), \${failed} failed. \${Math.round(before / 1024)} KB -> \${Math.round(after / 1024)} KB\`);
  process.exit(failed ? 1 : 0);
} catch (err) {
  console.error(\`prizm-images: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# Image Batch Converter CLI

Converts and resizes images in bulk, keeping your folder structure. Encoding is done by \`sharp\` (libvips), installed with \`npm install\`.

\`\`\`sh
npm install
node bin/prizm-images.mjs photos --to webp --resize 1600x
node bin/prizm-images.mjs assets --to avif --resize 800x600 --fit cover --suffix -800 --out dist/img
node bin/prizm-images.mjs photos --dry-run
\`\`\`

## Options
- \`--to webp|avif|png|jpeg|gif|tiff\` (webp)
- \`--resize 800x | x600 | 800x600 | 50%\` and \`--fit inside|cover|contain|fill|outside\`. Images are never enlarged unless you pass \`--enlarge\`
- \`--quality 1-100\` (webp 80, avif 55, jpeg 82)
- \`--out\`, \`--suffix\`, \`--flatten\`, \`--force\`

Photos are rotated to match their EXIF orientation. Metadata (EXIF, including GPS location) is removed unless you pass \`--keep-metadata\`. Two inputs that would write the same file stop the run before anything is written.

Inputs: PNG, JPEG, WebP, AVIF, GIF, TIFF, HEIC/HEIF (where your sharp build supports it) and SVG.`,
    },
  },
  {
    id: "css-prefix-compatibility-cli",
    title: "CSS Prefix & Compatibility CLI",
    label: "CSS Compatibility - Prizm",
    category: 'cli',
    description: "Processes stylesheets for configured browser compatibility targets and generates appropriately transformed CSS.",
    tagline: "Prefixes and fallbacks for the browsers you support, and warnings for the rest.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI"],
    tags: ["cli", "css", "prefixes", "browser-support"],
    previewColors: ["#181A20", "#8B75C9", "#65BFA5"],
    installCommand: "node bin/prizm-css-compat.mjs src/app.css --targets \"safari 15, chrome 100\" --out dist/app.css",
    files: {
      "package.json": `{
  "name": "@prizm-color/css-compat",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-css-compat": "./bin/prizm-css-compat.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ]
}`,
      "src/cssCompat.js": `// CSS Prefix & Compatibility - Prizm
// Adds vendor prefixes and fallbacks for the browsers you target, removes prefixes none of them need,
// and warns about features that can't be fixed with a prefix. Uses a curated feature table (below),
// not the full Can I Use dataset: check FEATURES when you need a property it doesn't list.

const ALWAYS = Infinity; // the browser still needs the prefix in every version
const ENGINES = { chrome: 'chrome', edge: 'chrome', opera: 'chrome', samsung: 'chrome', firefox: 'firefox', safari: 'safari', ios_saf: 'safari', ios: 'safari' };

// Version from which each engine supports the unprefixed form. Where data was uncertain the prefix is kept (harmless).
export const PREFIXED = {
  'user-select': { webkit: { safari: ALWAYS, chrome: 54 }, moz: { firefox: 69 } },
  'backdrop-filter': { webkit: { safari: 18 } },
  appearance: { webkit: { safari: 15.4, chrome: 84 }, moz: { firefox: 80 } },
  'text-size-adjust': { webkit: { safari: ALWAYS, chrome: 54 }, moz: { firefox: ALWAYS } },
  'mask-image': { webkit: { safari: 15.4, chrome: 120 } },
  'mask-size': { webkit: { safari: 15.4, chrome: 120 } },
  'mask-position': { webkit: { safari: 15.4, chrome: 120 } },
  'mask-repeat': { webkit: { safari: 15.4, chrome: 120 } },
  mask: { webkit: { safari: 15.4, chrome: 120 } },
  hyphens: { webkit: { safari: 17, chrome: 88 } },
  'box-decoration-break': { webkit: { safari: ALWAYS, chrome: ALWAYS } },
  'print-color-adjust': { webkit: { safari: 15.4, chrome: 136 } },
  'tab-size': { moz: { firefox: 91 } },
  'text-decoration-skip-ink': {},
};
// Values that need a prefixed form of the value itself.
const PREFIXED_VALUES = [
  { property: 'position', value: 'sticky', prefixed: '-webkit-sticky', engines: { safari: 13 } },
  { property: 'background-clip', value: 'text', prefixed: 'text', prefixedProperty: '-webkit-background-clip', engines: { safari: ALWAYS, chrome: 120 } },
];
// Features with a fallback the tool can write, and features it can only warn about.
const SUPPORT = {
  oklch: { chrome: 111, safari: 15.4, firefox: 113 },
  inset: { chrome: 87, safari: 14.1, firefox: 66 },
  dvh: { chrome: 108, safari: 15.4, firefox: 101 },
  has: { chrome: 105, safari: 15.4, firefox: 121 },
  container: { chrome: 105, safari: 16, firefox: 110 },
  nesting: { chrome: 120, safari: 17.2, firefox: 117 },
  colorMix: { chrome: 111, safari: 16.2, firefox: 113 },
  subgrid: { chrome: 117, safari: 16, firefox: 71 },
};

export const DEFAULT_TARGETS = 'chrome 111, edge 111, firefox 115, safari 15.4, ios_saf 15.4';

/** Parses "chrome 100, safari 15.4" into { chrome: 100, safari: 15.4, firefox: null } (oldest version per engine). */
export function parseTargets(spec = DEFAULT_TARGETS) {
  const out = { chrome: null, firefox: null, safari: null };
  for (const part of String(spec === 'defaults' ? DEFAULT_TARGETS : spec).split(',')) {
    const m = /^\\s*([a-z_]+)\\s+(\\d+(?:\\.\\d+)?)\\s*$/i.exec(part);
    if (!m) {
      if (part.trim()) throw new Error(\`Can't read target "\${part.trim()}"; write it like "safari 15.4"\`);
      continue;
    }
    const engine = ENGINES[m[1].toLowerCase()];
    if (!engine) throw new Error(\`Unknown browser "\${m[1]}". Known: \${Object.keys(ENGINES).join(', ')}\`);
    const v = parseFloat(m[2]);
    out[engine] = out[engine] === null ? v : Math.min(out[engine], v);
  }
  return out;
}

// True when some targeted engine is older than the version listed.
const needs = (targets, engines) => Object.entries(engines).some(([engine, since]) => targets[engine] !== null && targets[engine] < since);

// --- OKLCH / OKLab to hex, for color fallbacks ---
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function oklabToHex(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return '#' + rgb.map((c) => Math.round(Math.min(1, Math.max(0, gam(c))) * 255).toString(16).padStart(2, '0')).join('');
}
const num = (v, pct = 1) => (String(v).endsWith('%') ? (parseFloat(v) / 100) * pct : parseFloat(v));

/** Replaces oklch()/oklab() literals with sRGB hex (alpha forms are left alone). Returns null when nothing changed. */
export function oklchFallback(value) {
  let changed = false;
  const out = value.replace(/\\bokl(ch|ab)\\(\\s*([-\\d.]+%?)\\s+([-\\d.]+%?)\\s+([-\\d.]+)(?:deg)?\\s*\\)/gi, (_m, kind, a, b, c) => {
    changed = true;
    const L = num(a);
    if (kind.toLowerCase() === 'ch') {
      const C = num(b, 0.4);
      const h = (parseFloat(c) * Math.PI) / 180;
      return oklabToHex(L, C * Math.cos(h), C * Math.sin(h));
    }
    return oklabToHex(L, num(b, 0.4), num(c, 0.4));
  });
  return changed ? out : null;
}

// Splits a declaration block on ';' outside strings and parentheses, keeping the original text.
function splitDeclarations(body) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quote) {
      if (ch === '\\\\') i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ';' && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(body.slice(start));
  return parts;
}

/**
 * Transforms CSS for the targets. Options: { targets (string), removeUnneeded (true) }.
 * Returns { css, changes: [{ type, detail }], warnings: [string] }.
 */
export function transformCss(css, options = {}) {
  const targets = parseTargets(options.targets ?? DEFAULT_TARGETS);
  const removeUnneeded = options.removeUnneeded ?? true;
  const changes = [];
  const warnings = new Set();
  const note = (type, detail) => changes.push({ type, detail });

  // Feature warnings that no rewrite can fix
  if (needs(targets, SUPPORT.has) && /:has\\(/.test(css)) warnings.add(':has() is not supported by every target; give those browsers a layout that works without it');
  if (needs(targets, SUPPORT.container) && /@container\\b/.test(css)) warnings.add('@container queries are not supported by every target');
  if (needs(targets, SUPPORT.subgrid) && /\\bsubgrid\\b/.test(css)) warnings.add('subgrid is not supported by every target');
  if (needs(targets, SUPPORT.colorMix) && /color-mix\\(/.test(css)) warnings.add('color-mix() is not supported by every target; add a plain color before it');
  if (needs(targets, SUPPORT.nesting) && /\\{[^{}]*;[^{}]*[&.#\\w\\]:][^{};]*\\{/.test(css.replace(/@[^{]+\\{/g, ''))) warnings.add('Nested CSS rules may not work in every target; flatten them');

  // Only innermost blocks hold declarations, so one pass over them covers every rule.
  const out = css.replace(/\\{([^{}]*)\\}/g, (_m, body) => {
    const parts = splitDeclarations(body);
    const present = new Set(parts.map((p) => (/^\\s*([-\\w]+)\\s*:/.exec(p)?.[1] || '').toLowerCase()));
    const result = [];
    for (const part of parts) {
      const m = /^(\\s*)([-\\w]+)(\\s*:\\s*)([\\s\\S]*?)(\\s*)$/.exec(part);
      if (!m) {
        result.push(part);
        continue;
      }
      const [, lead, rawProp, colon, value] = m;
      const prop = rawProp.toLowerCase();
      const extra = [];

      // Drop prefixes nobody in the target list needs (only for properties in the table).
      const pm = /^-(webkit|moz|ms)-(.+)$/.exec(prop);
      if (pm && removeUnneeded && PREFIXED[pm[2]] && present.has(pm[2])) {
        const engines = PREFIXED[pm[2]][pm[1]];
        if (!engines || !needs(targets, engines)) {
          note('removed-prefix', \`\${prop}\`);
          continue;
        }
      }

      const table = PREFIXED[prop];
      if (table) {
        for (const [vendor, engines] of Object.entries(table)) {
          const name = \`-\${vendor}-\${prop}\`;
          if (needs(targets, engines) && !present.has(name)) {
            extra.push(\`\${lead}\${name}\${colon}\${value}\`);
            note('prefix', name);
          }
        }
      }
      for (const pv of PREFIXED_VALUES) {
        if (prop === pv.property && value.trim().toLowerCase() === pv.value && needs(targets, pv.engines)) {
          const name = pv.prefixedProperty || prop;
          if (!present.has(name) || !pv.prefixedProperty) {
            extra.push(\`\${lead}\${name}\${colon}\${pv.prefixed}\`);
            note('prefix', \`\${name}: \${pv.prefixed}\`);
          }
        }
      }
      if (prop === 'inset' && needs(targets, SUPPORT.inset)) {
        const v = value.trim().split(/\\s+/);
        if (v.length <= 4 && !/var\\(|!important/.test(value)) {
          const [t, r = t, b = t, l = r] = v;
          extra.push(\`\${lead}top\${colon}\${t}\`, \`\${lead}right\${colon}\${r}\`, \`\${lead}bottom\${colon}\${b}\`, \`\${lead}left\${colon}\${l}\`);
          note('fallback', \`inset -> top/right/bottom/left\`);
        }
      }
      if (/\\d(dvh|svh|lvh)\\b/.test(value) && needs(targets, SUPPORT.dvh)) {
        extra.push(\`\${lead}\${rawProp}\${colon}\${value.replace(/(\\d)(dvh|svh|lvh)\\b/g, '$1vh')}\`);
        note('fallback', \`\${prop}: vh before dynamic viewport units\`);
      }
      if (/\\bokl(ch|ab)\\(/i.test(value) && needs(targets, SUPPORT.oklch)) {
        const fb = oklchFallback(value);
        if (fb) {
          extra.push(\`\${lead}\${rawProp}\${colon}\${fb}\`);
          note('fallback', \`\${prop}: sRGB color before oklch()/oklab()\`);
        } else warnings.add(\`\${prop}: \${value.trim()} has no automatic fallback; add one by hand\`);
      }
      result.push(...extra, part);
    }
    return \`{\${result.join(';')}}\`;
  });
  return { css: out, changes, warnings: [...warnings] };
}`,
      "bin/prizm-css-compat.mjs": `#!/usr/bin/env node
// CSS Prefix & Compatibility CLI - Prizm
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DEFAULT_TARGETS, transformCss } from '../src/cssCompat.js';

const HELP = \`Usage: prizm-css-compat <input.css...> [options]

  --targets "<list>"   Browsers, e.g. "chrome 100, safari 15, firefox 115" (default: \${DEFAULT_TARGETS})
                       Or put "prizmTargets" in package.json.
  --out <file|folder>  Output file (one input) or folder (several). Default: print
  --keep-prefixes      Don't remove prefixes the targets no longer need
  --check              Report only; exit 1 if changes would be made
\`;

try {
  const argv = process.argv.slice(2);
  const args = { inputs: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      process.stdout.write(HELP);
      process.exit(0);
    } else if (a === '--targets') args.targets = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--keep-prefixes') args.keep = true;
    else if (a === '--check') args.check = true;
    else if (a.startsWith('--')) throw new Error(\`Unknown option: \${a}\`);
    else args.inputs.push(a);
  }
  if (!args.inputs.length) {
    process.stdout.write(HELP);
    process.exit(2);
  }
  if (!args.targets) {
    try {
      args.targets = JSON.parse(readFileSync('package.json', 'utf8')).prizmTargets;
    } catch {}
  }
  let pending = false;
  for (const file of args.inputs) {
    const res = transformCss(readFileSync(file, 'utf8'), { targets: args.targets, removeUnneeded: !args.keep });
    for (const w of res.warnings) console.error(\`warning: \${file}: \${w}\`);
    if (args.check) {
      if (res.changes.length) pending = true;
      console.log(\`\${res.changes.length ? 'changes' : 'ok     '}  \${file}\${res.changes.length ? \`: \${res.changes.map((c) => c.detail).join(', ')}\` : ''}\`);
      continue;
    }
    if (!args.out) process.stdout.write(res.css);
    else {
      const target = args.inputs.length > 1 ? path.join(args.out, path.basename(file)) : args.out;
      mkdirSync(path.dirname(path.resolve(target)), { recursive: true });
      writeFileSync(target, res.css);
      console.error(\`Wrote \${target} (\${res.changes.length} changes)\`);
    }
  }
  process.exit(pending ? 1 : 0);
} catch (err) {
  console.error(\`prizm-css-compat: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# CSS Prefix & Compatibility CLI

Rewrites stylesheets for your browser targets.

\`\`\`sh
node bin/prizm-css-compat.mjs app.css --targets "chrome 100, safari 15, firefox 115" --out dist/app.css
node bin/prizm-css-compat.mjs app.css --check   # CI: exit 1 when changes are needed
\`\`\`

Targets: chrome, edge, opera, samsung, firefox, safari, ios_saf, with a version each. Defaults to \`chrome 111, edge 111, firefox 115, safari 15.4, ios_saf 15.4\`, or \`"prizmTargets"\` in package.json.

## What it does
- Adds \`-webkit-\` / \`-moz-\` prefixes for user-select, backdrop-filter, appearance, text-size-adjust, mask properties, hyphens, box-decoration-break, print-color-adjust, tab-size, \`position: sticky\` and \`background-clip: text\`
- Removes those prefixes when no target needs them (\`--keep-prefixes\` to stop it)
- Writes an sRGB hex color before \`oklch()\` and \`oklab()\` colors
- Writes \`vh\` before \`dvh\`, \`svh\` and \`lvh\`, and spells out \`inset\` as top, right, bottom and left
- Warns about \`:has()\`, \`@container\`, subgrid, \`color-mix()\` and nested rules when a target lacks them

The feature table is curated, not the full Can I Use dataset; \`PREFIXED\` in \`src/cssCompat.js\` lists exactly what it covers. Where support data was uncertain it keeps the prefix, which is harmless.`,
    },
  },
  {
    id: "component-generator-cli",
    title: "Component Generator CLI",
    label: "Component Generator - Prizm",
    category: 'cli',
    description: "Creates reusable frontend components with configurable naming conventions, file structures, stylesheets, and framework targets.",
    tagline: "React, Vue, Svelte and web components with styles and tests, named your way.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI"],
    tags: ["cli", "components", "scaffold", "react"],
    previewColors: ["#181A20", "#5B9BF8", "#8B75C9"],
    installCommand: "node bin/prizm-component.mjs \"user card\" --test",
    files: {
      "package.json": `{
  "name": "@prizm-color/component-generator",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-component": "./bin/prizm-component.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ]
}`,
      "src/generateComponent.js": `// Component Generator - Prizm
// Returns the files for a new component as { path: content }. Writing them is the CLI's job.

export const FRAMEWORKS = ['react', 'vue', 'svelte', 'web-component'];
export const STYLES = ['css', 'module', 'none'];

/** Splits "user card", "UserCard" or "user-card" into words. */
function words(name) {
  return String(name)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}
export const pascal = (name) => words(name).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
export const kebab = (name) => words(name).join('-');

/**
 * Options:
 *  framework   react | vue | svelte | web-component (default react)
 *  typescript  true by default
 *  style       css | module | none (default css; module is CSS Modules, React only)
 *  test        add a test file (Vitest + Testing Library)
 *  fileCase    pascal | kebab (default pascal for react, vue, svelte; kebab for web components)
 *  folder      put the files in their own folder (default true)
 */
export function generateComponent(name, options = {}) {
  const o = { framework: 'react', typescript: true, style: 'css', test: false, folder: true, ...options };
  if (!FRAMEWORKS.includes(o.framework)) throw new Error(\`Unknown framework "\${o.framework}". Use \${FRAMEWORKS.join(', ')}\`);
  if (!STYLES.includes(o.style)) throw new Error(\`Unknown style "\${o.style}". Use \${STYLES.join(', ')}\`);
  if (o.style === 'module' && o.framework !== 'react') throw new Error('CSS Modules are only set up for React here; use --style css');
  const Name = pascal(name);
  const tag = kebab(name);
  if (!/^[A-Z][A-Za-z0-9]*$/.test(Name)) throw new Error(\`"\${name}" can't be turned into a component name\`);
  if (o.framework === 'web-component' && !tag.includes('-')) throw new Error('Custom element names need two words, for example "user-card"');

  const fileCase = o.fileCase || (o.framework === 'web-component' ? 'kebab' : 'pascal');
  const base = fileCase === 'kebab' ? tag : Name;
  const dir = o.folder ? \`\${base}/\` : '';
  const ts = o.typescript;
  const files = {};
  const css = \`/* \${Name} */\\n.\${tag} {\\n  display: block;\\n}\\n\`;

  if (o.framework === 'react') {
    const ext = ts ? 'tsx' : 'jsx';
    const styleImport = o.style === 'css' ? \`import './\${base}.css';\\n\` : o.style === 'module' ? \`import styles from './\${base}.module.css';\\n\` : '';
    const cls = o.style === 'module' ? \`{styles.root}\` : \`"\${tag}"\`;
    files[\`\${dir}\${base}.\${ext}\`] =
      \`\${styleImport}\${ts ? \`import type { ReactNode } from 'react';\\n\\nexport interface \${Name}Props {\\n  children?: ReactNode;\\n}\\n\\n\` : '\\n'}\` +
      \`export function \${Name}({ children }\${ts ? \`: \${Name}Props\` : ''}) {\\n  return <div className=\${cls}>{children}</div>;\\n}\\n\\nexport default \${Name};\\n\`;
    if (o.style === 'css') files[\`\${dir}\${base}.css\`] = css;
    if (o.style === 'module') files[\`\${dir}\${base}.module.css\`] = \`/* \${Name} */\\n.root {\\n  display: block;\\n}\\n\`;
    files[\`\${dir}index.\${ts ? 'ts' : 'js'}\`] = \`export { \${Name}, default } from './\${base}';\\n\${ts ? \`export type { \${Name}Props } from './\${base}';\\n\` : ''}\`;
    if (o.test) files[\`\${dir}\${base}.test.\${ext}\`] = \`import { render, screen } from '@testing-library/react';\\nimport { describe, expect, it } from 'vitest';\\nimport { \${Name} } from './\${base}';\\n\\ndescribe('\${Name}', () => {\\n  it('renders its children', () => {\\n    render(<\${Name}>Hello</\${Name}>);\\n    expect(screen.getByText('Hello')).toBeTruthy();\\n  });\\n});\\n\`;
  }

  if (o.framework === 'vue') {
    files[\`\${dir}\${base}.vue\`] =
      \`<script setup\${ts ? ' lang="ts"' : ''}>\\n\${ts ? \`defineProps<{ title?: string }>();\` : \`defineProps({ title: String });\`}\\n</script>\\n\\n\` +
      \`<template>\\n  <div class="\${tag}">\\n    <slot />\\n  </div>\\n</template>\\n\` +
      (o.style === 'css' ? \`\\n<style scoped>\\n.\${tag} {\\n  display: block;\\n}\\n</style>\\n\` : '');
    if (o.test) files[\`\${dir}\${base}.test.\${ts ? 'ts' : 'js'}\`] = \`import { render, screen } from '@testing-library/vue';\\nimport { describe, expect, it } from 'vitest';\\nimport \${Name} from './\${base}.vue';\\n\\ndescribe('\${Name}', () => {\\n  it('renders slot content', () => {\\n    render(\${Name}, { slots: { default: 'Hello' } });\\n    expect(screen.getByText('Hello')).toBeTruthy();\\n  });\\n});\\n\`;
  }

  if (o.framework === 'svelte') {
    files[\`\${dir}\${base}.svelte\`] =
      \`<script\${ts ? ' lang="ts"' : ''}>\\n  \${ts ? \`import type { Snippet } from 'svelte';\\n\\n  let { children }: { children?: Snippet } = $props();\` : \`let { children } = $props();\`}\\n</script>\\n\\n\` +
      \`<div class="\${tag}">\\n  {@render children?.()}\\n</div>\\n\` +
      (o.style === 'css' ? \`\\n<style>\\n  .\${tag} {\\n    display: block;\\n  }\\n</style>\\n\` : '');
    if (o.test) files[\`\${dir}\${base}.test.\${ts ? 'ts' : 'js'}\`] = \`import { render } from '@testing-library/svelte';\\nimport { describe, expect, it } from 'vitest';\\nimport \${Name} from './\${base}.svelte';\\n\\ndescribe('\${Name}', () => {\\n  it('renders', () => {\\n    const { container } = render(\${Name});\\n    expect(container.querySelector('.\${tag}')).toBeTruthy();\\n  });\\n});\\n\`;
  }

  if (o.framework === 'web-component') {
    const ext = ts ? 'ts' : 'js';
    const styles = o.style === 'none' ? '' : \`\\nconst styles = new CSSStyleSheet();\\nstyles.replaceSync(':host { display: block; }');\\n\`;
    files[\`\${dir}\${base}.\${ext}\`] =
      \`// \${Name} custom element: <\${tag}>\\n\${styles}\\nexport class \${Name} extends HTMLElement {\\n  connectedCallback()\${ts ? ': void' : ''} {\\n    if (this.shadowRoot) return;\\n    const root = this.attachShadow({ mode: 'open' });\\n\${o.style === 'none' ? '' : '    root.adoptedStyleSheets = [styles];\\n'}    root.innerHTML = '<slot></slot>';\\n  }\\n}\\n\\nif (!customElements.get('\${tag}')) customElements.define('\${tag}', \${Name});\\n\` +
      (ts ? \`\\ndeclare global {\\n  interface HTMLElementTagNameMap {\\n    '\${tag}': \${Name};\\n  }\\n}\\n\` : '');
    if (o.test) files[\`\${dir}\${base}.test.\${ext}\`] = \`import { describe, expect, it } from 'vitest';\\nimport './\${base}';\\n\\ndescribe('<\${tag}>', () => {\\n  it('upgrades and renders a slot', () => {\\n    const el = document.createElement('\${tag}');\\n    document.body.append(el);\\n    expect(el.shadowRoot?.querySelector('slot')).toBeTruthy();\\n  });\\n});\\n\`;
  }
  return files;
}`,
      "bin/prizm-component.mjs": `#!/usr/bin/env node
// Component Generator CLI - Prizm
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FRAMEWORKS, generateComponent } from '../src/generateComponent.js';

const HELP = \`Usage: prizm-component <name...> [options]

  --framework \${FRAMEWORKS.join('|')}   (default react, or "framework" in prizm-component.json)
  --js                 JavaScript instead of TypeScript
  --style css|module|none
  --test               Add a Vitest test file
  --case pascal|kebab  File name case
  --flat               No folder per component
  --out <folder>       Where to write (default src/components)
  --force              Overwrite existing files
  --dry-run            List the files without writing
Defaults can live in prizm-component.json in the current folder.
\`;

try {
  const argv = process.argv.slice(2);
  const config = existsSync('prizm-component.json') ? JSON.parse(readFileSync('prizm-component.json', 'utf8')) : {};
  const args = { names: [], out: config.out || 'src/components' };
  const opts = { ...config };
  delete opts.out;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--framework') opts.framework = argv[++i];
    else if (a === '--js') opts.typescript = false;
    else if (a === '--style') opts.style = argv[++i];
    else if (a === '--test') opts.test = true;
    else if (a === '--case') opts.fileCase = argv[++i];
    else if (a === '--flat') opts.folder = false;
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--force') args.force = true;
    else if (a === '--dry-run') args.dry = true;
    else if (a.startsWith('--')) throw new Error(\`Unknown option: \${a}\`);
    else args.names.push(a);
  }
  if (args.help || !args.names.length) {
    process.stdout.write(HELP);
    process.exit(args.help ? 0 : 2);
  }

  // Build everything first, so a clash leaves nothing half-written.
  const plan = [];
  for (const name of args.names) for (const [rel, content] of Object.entries(generateComponent(name, opts))) plan.push({ file: path.join(args.out, rel), content });
  const clashes = plan.filter((p) => existsSync(p.file));
  if (clashes.length && !args.force && !args.dry) throw new Error(\`Already exists (use --force to overwrite):\\n  \${clashes.map((c) => c.file).join('\\n  ')}\`);
  for (const p of plan) {
    if (!args.dry) {
      mkdirSync(path.dirname(p.file), { recursive: true });
      writeFileSync(p.file, p.content);
    }
    console.log(\`\${args.dry ? 'would write' : 'wrote'} \${p.file}\`);
  }
} catch (err) {
  console.error(\`prizm-component: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# Component Generator CLI

Creates component files with consistent names and structure.

\`\`\`sh
node bin/prizm-component.mjs "user card" --test
# src/components/UserCard/UserCard.tsx, UserCard.css, index.ts, UserCard.test.tsx
node bin/prizm-component.mjs price-tag --framework vue --out src/ui
node bin/prizm-component.mjs color-chip --framework web-component --js
\`\`\`

## Options
- \`--framework react|vue|svelte|web-component\` (react)
- \`--js\` (TypeScript by default), \`--style css|module|none\`, \`--test\` (Vitest + Testing Library)
- \`--case pascal|kebab\`, \`--flat\` (no folder), \`--out\` (src/components)
- \`--dry-run\`, and \`--force\` to overwrite

Save your defaults in \`prizm-component.json\`, for example \`{ "framework": "svelte", "style": "css", "test": true, "out": "src/lib" }\`. If any file already exists, nothing is written.`,
    },
  },
  {
    id: "accessibility-audit-cli",
    title: "Accessibility Audit CLI",
    label: "Accessibility Audit - Prizm",
    category: 'cli',
    description: "Scans supported HTML and frontend project files for accessibility issues involving contrast, semantic markup, labels, and ARIA usage.",
    tagline: "Static accessibility checks for HTML: names, labels, headings, ARIA and contrast.",
    badge: "CLI · Node ESM",
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Node ESM CLI", "WCAG 2.2", "WAI-ARIA"],
    tags: ["cli", "accessibility", "a11y", "ci"],
    previewColors: ["#181A20", "#65BFA5", "#E5484D"],
    installCommand: "node bin/prizm-a11y-scan.mjs dist",
    files: {
      "package.json": `{
  "name": "@prizm-color/a11y-scan",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "prizm-a11y-scan": "./bin/prizm-a11y-scan.mjs"
  },
  "engines": {
    "node": ">=20"
  },
  "files": [
    "bin",
    "src"
  ]
}`,
      "src/a11yAudit.js": `// Accessibility Audit - Prizm
// Static checks on HTML: names for images, controls and links, labels, headings, landmarks, ids,
// ARIA use, tab order, and contrast where an element's own inline style sets both colors.
// It reads markup only; it can't see styles from stylesheets or anything a script adds later.

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title']);
const ROLES = new Set(('alert alertdialog application article banner blockquote button caption cell checkbox code columnheader combobox complementary ' +
  'contentinfo definition deletion dialog directory document emphasis feed figure form generic grid gridcell group heading img insertion link list ' +
  'listbox listitem log main mark marquee math menu menubar menuitem menuitemcheckbox menuitemradio meter navigation none note option paragraph ' +
  'presentation progressbar radio radiogroup region row rowgroup rowheader scrollbar search searchbox separator slider spinbutton status strong ' +
  'subscript superscript switch tab table tablist tabpanel term textbox time timer toolbar tooltip tree treegrid treeitem').split(' '));
const ARIA_ATTRS = new Set(('activedescendant atomic autocomplete braillelabel brailleroledescription busy checked colcount colindex colindextext colspan controls current ' +
  'describedby description details disabled dropeffect errormessage expanded flowto grabbed haspopup hidden invalid keyshortcuts label labelledby level live ' +
  'modal multiline multiselectable orientation owns placeholder posinset pressed readonly relevant required roledescription rowcount rowindex rowindextext ' +
  'rowspan selected setsize sort valuemax valuemin valuenow valuetext').split(' '));

/** Parses HTML into a light tree: { tag, attrs, children, parent, line } and text nodes { text }. */
export function parseHtml(html) {
  const root = { tag: '#root', attrs: {}, children: [], parent: null, line: 1 };
  let node = root;
  let i = 0;
  let line = 1;
  const advance = (to) => {
    for (let k = i; k < to; k++) if (html.charCodeAt(k) === 10) line++;
    i = to;
  };
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt < 0) {
      node.children.push({ text: html.slice(i) });
      break;
    }
    if (lt > i) node.children.push({ text: html.slice(i, lt) });
    advance(lt);
    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i);
      advance(end < 0 ? html.length : end + 3);
      continue;
    }
    if (html[i + 1] === '!' || html[i + 1] === '?') {
      const end = html.indexOf('>', i);
      advance(end < 0 ? html.length : end + 1);
      continue;
    }
    const close = /^<\\/([a-zA-Z][\\w:-]*)\\s*>/.exec(html.slice(i, i + 200));
    if (close) {
      const tag = close[1].toLowerCase();
      // Close back to the matching open tag; stray close tags are ignored.
      let n = node;
      while (n && n.tag !== tag) n = n.parent;
      if (n && n.parent) node = n.parent;
      advance(i + close[0].length);
      continue;
    }
    const open = /^<([a-zA-Z][\\w:-]*)((?:\\s+[^\\s"'>\\/=]+(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'=<>\`]+))?)*)\\s*(\\/?)>/.exec(html.slice(i));
    if (!open) {
      node.children.push({ text: '<' });
      advance(i + 1);
      continue;
    }
    const tag = open[1].toLowerCase();
    const attrs = {};
    for (const a of open[2].matchAll(/([^\\s"'>\\/=]+)(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>\`]+)))?/g)) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
    const el = { tag, attrs, children: [], parent: node, line };
    node.children.push(el);
    advance(i + open[0].length);
    if (RAW_TEXT.has(tag)) {
      const end = html.toLowerCase().indexOf(\`</\${tag}\`, i);
      const stop = end < 0 ? html.length : end;
      el.children.push({ text: html.slice(i, stop) });
      advance(stop);
      const gt = html.indexOf('>', i);
      advance(gt < 0 ? html.length : gt + 1);
    } else if (!VOID.has(tag) && !open[3]) node = el;
  }
  return root;
}

const elements = (n, out = []) => {
  for (const c of n.children || []) if (c.tag) {
    out.push(c);
    elements(c, out);
  }
  return out;
};
const textOf = (n) => (n.text !== undefined ? n.text : n.tag === 'script' || n.tag === 'style' ? '' : (n.children || []).map(textOf).join(''));
const clean = (s) => s.replace(/\\s+/g, ' ').trim();
const hidden = (el) => {
  for (let n = el; n && n.tag !== '#root'; n = n.parent) if (n.attrs['aria-hidden'] === 'true' || 'hidden' in n.attrs) return true;
  return false;
};

// Accessible name, simplified: aria-labelledby, aria-label, then content (with img alt), then title.
function accessibleName(el, byId) {
  if (el.attrs['aria-labelledby']) {
    const name = el.attrs['aria-labelledby'].split(/\\s+/).map((id) => (byId.get(id) ? clean(textOf(byId.get(id))) : '')).join(' ');
    if (clean(name)) return clean(name);
  }
  if (clean(el.attrs['aria-label'] || '')) return clean(el.attrs['aria-label']);
  const inner = (n) => (n.text !== undefined ? n.text : n.tag === 'img' ? \` \${n.attrs.alt || ''} \` : n.tag === 'svg' ? \` \${n.attrs['aria-label'] || clean(textOf(n.children.find((c) => c.tag === 'title') || { children: [] }))} \` : hidden(n) ? '' : (n.children || []).map(inner).join(''));
  const content = clean(inner(el));
  if (content) return content;
  return clean(el.attrs.title || '');
}

// --- Contrast for inline styles ---
function parseColor(v) {
  v = String(v || '').trim().toLowerCase();
  if (v === 'white') return [255, 255, 255];
  if (v === 'black') return [0, 0, 0];
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(v);
  if (m) {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
    return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
  }
  m = /^rgba?\\(\\s*(\\d+)[\\s,]+(\\d+)[\\s,]+(\\d+)\\s*(?:[,/]\\s*([\\d.]+%?))?\\s*\\)$/.exec(v);
  if (m && (m[4] === undefined || parseFloat(m[4]) >= (m[4].endsWith('%') ? 100 : 1))) return [+m[1], +m[2], +m[3]];
  return null; // named colors, transparency and other forms aren't judged
}
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((c) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
const styleProps = (style) => Object.fromEntries(String(style || '').split(';').map((d) => d.split(':').map((s) => s.trim().toLowerCase())).filter((p) => p.length === 2 && p[0]));

/**
 * Audits one HTML document. Returns { issues: [{ rule, severity, line, element, message }] }.
 * Options: fragment (true for partial markup such as components: skips document-level checks).
 */
export function auditHtml(html, options = {}) {
  const root = parseHtml(html);
  const all = elements(root);
  const issues = [];
  const byId = new Map();
  const add = (rule, severity, el, message) => issues.push({ rule, severity, line: el?.line ?? null, element: el ? \`<\${el.tag}\${el.attrs.id ? \`#\${el.attrs.id}\` : ''}\${el.attrs.class ? \`.\${el.attrs.class.trim().split(/\\s+/)[0]}\` : ''}>\` : null, message });

  for (const el of all) {
    if (el.attrs.id === undefined) continue;
    if (byId.has(el.attrs.id)) add('duplicate-id', 'error', el, \`id "\${el.attrs.id}" is used more than once\`);
    else byId.set(el.attrs.id, el);
  }

  if (!options.fragment) {
    const htmlEl = all.find((e) => e.tag === 'html');
    if (!htmlEl || !clean(htmlEl.attrs.lang || '')) add('html-lang', 'error', htmlEl, 'The <html> element needs a lang attribute');
    const title = all.find((e) => e.tag === 'title');
    if (!title || !clean(textOf(title))) add('document-title', 'error', title, 'The page needs a non-empty <title>');
    if (!all.some((e) => e.tag === 'main' || e.attrs.role === 'main')) add('landmark-main', 'warning', null, 'No <main> landmark');
    if (!all.some((e) => /^h1$/.test(e.tag) || (e.attrs.role === 'heading' && e.attrs['aria-level'] === '1'))) add('page-heading', 'warning', null, 'No <h1> on the page');
    const viewport = all.find((e) => e.tag === 'meta' && e.attrs.name === 'viewport');
    if (viewport && /user-scalable\\s*=\\s*(no|0)|maximum-scale\\s*=\\s*1(\\.0)?\\b/.test(viewport.attrs.content || '')) add('meta-viewport', 'error', viewport, 'The viewport blocks zooming');
  }

  let lastLevel = 0;
  const labelled = new Set(all.filter((e) => e.tag === 'label' && e.attrs.for).map((e) => e.attrs.for));
  for (const el of all) {
    const a = el.attrs;
    const name = () => accessibleName(el, byId);
    if (hidden(el) && el.tag !== 'input') continue;

    if (el.tag === 'img' && a.alt === undefined && a.role !== 'presentation' && a.role !== 'none' && !a['aria-label'] && !a['aria-labelledby']) add('img-alt', 'error', el, 'Image has no alt text (use alt="" if it is decorative)');
    if (el.tag === 'svg' && a.role === 'img' && !name()) add('svg-name', 'error', el, 'SVG with role="img" needs a <title> or aria-label');
    if (el.tag === 'area' && a.href !== undefined && !clean(a.alt || '') && !a['aria-label']) add('area-alt', 'error', el, 'Image map area needs alt text');
    if (el.tag === 'input' && a.type === 'image' && !clean(a.alt || '') && !a['aria-label']) add('input-image-alt', 'error', el, 'Image button needs alt text');

    if ((el.tag === 'button' || a.role === 'button') && !name() && !(el.tag === 'input')) add('button-name', 'error', el, 'Button has no accessible name');
    if (el.tag === 'a' && a.href !== undefined) {
      const n = name();
      if (!n) add('link-name', 'error', el, 'Link has no accessible name');
      else if (/^(click here|here|read more|more|link)$/i.test(n)) add('link-purpose', 'warning', el, \`Link text "\${n}" doesn't say where it goes\`);
    }
    if (el.tag === 'a' && a.href === undefined && (a.onclick !== undefined || a.tabindex !== undefined) && !a.role) add('link-href', 'warning', el, 'Clickable <a> without href; use a <button>');

    const isField = (el.tag === 'input' && !['hidden', 'submit', 'button', 'reset', 'image'].includes((a.type || 'text').toLowerCase())) || el.tag === 'select' || el.tag === 'textarea';
    if (isField) {
      let wrapped = false;
      for (let p = el.parent; p; p = p.parent) if (p.tag === 'label') wrapped = true;
      if (!wrapped && !(a.id && labelled.has(a.id)) && !clean(a['aria-label'] || '') && !a['aria-labelledby'] && !clean(a.title || '')) add('form-label', 'error', el, \`Form field has no label\${a.placeholder ? ' (a placeholder is not a label)' : ''}\`);
    }
    if ((el.tag === 'input' && ['submit', 'button', 'reset'].includes((a.type || '').toLowerCase())) && !clean(a.value || '') && !a['aria-label']) add('button-name', 'error', el, 'Button input has no value or aria-label');

    const h = /^h([1-6])$/.exec(el.tag);
    if (h) {
      const level = Number(h[1]);
      if (!clean(name())) add('heading-empty', 'error', el, 'Heading is empty');
      if (lastLevel && level > lastLevel + 1) add('heading-order', 'warning', el, \`Heading jumps from h\${lastLevel} to h\${level}\`);
      lastLevel = level;
    }

    if (a.role !== undefined && a.role.split(/\\s+/).every((r) => !ROLES.has(r))) add('aria-role', 'error', el, \`"\${a.role}" is not an ARIA role\`);
    for (const key of Object.keys(a)) if (key.startsWith('aria-') && !ARIA_ATTRS.has(key.slice(5))) add('aria-attr', 'error', el, \`\${key} is not an ARIA attribute\`);
    for (const ref of ['aria-labelledby', 'aria-describedby', 'aria-controls']) if (a[ref]) for (const id of a[ref].split(/\\s+/)) if (!byId.has(id)) add('aria-reference', 'error', el, \`\${ref} points to missing id "\${id}"\`);
    if (a.tabindex !== undefined && Number(a.tabindex) > 0) add('tabindex', 'warning', el, \`tabindex="\${a.tabindex}" changes the natural tab order\`);
    if (el.tag === 'iframe' && !clean(a.title || '') && !a['aria-label']) add('frame-title', 'error', el, 'Frame needs a title');
    if ((el.tag === 'video' || el.tag === 'audio') && a.autoplay !== undefined && a.muted === undefined) add('autoplay', 'warning', el, 'Media plays sound automatically');
    if (el.tag === 'marquee' || el.tag === 'blink') add('obsolete', 'error', el, \`<\${el.tag}> moves text that people can't stop\`);

    const s = styleProps(a.style);
    const fg = parseColor(s.color);
    const bg = parseColor(s['background-color'] || s.background);
    if (fg && bg && clean(textOf(el))) {
      const ratio = contrast(fg, bg);
      const size = parseFloat(s['font-size']) || 16;
      const bold = /^(bold|[6-9]00)$/.test(s['font-weight'] || '');
      const large = size >= 24 || (bold && size >= 18.66);
      const min = large ? 3 : 4.5;
      if (ratio < min) add('color-contrast', 'error', el, \`Contrast \${Math.floor(ratio * 100) / 100}:1 is below \${min}:1\`);
    }
  }
  return { issues };
}`,
      "bin/prizm-a11y-scan.mjs": `#!/usr/bin/env node
// Accessibility Audit CLI - Prizm
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { auditHtml } from '../src/a11yAudit.js';

const HELP = \`Usage: prizm-a11y-scan <html files or folders...> [options]

  --fragment          Treat files as partial markup (skip <html>, <title>, landmark checks)
  --ignore <rules>    Comma-separated rule names to skip
  --fail-on error|warning   (default error)
  --json              Print results as JSON
Scans .html and .htm files. Checks markup only, not stylesheets or script output.
\`;

try {
  const argv = process.argv.slice(2);
  const args = { inputs: [], ignore: new Set(), failOn: 'error' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      process.stdout.write(HELP);
      process.exit(0);
    } else if (a === '--fragment') args.fragment = true;
    else if (a === '--json') args.json = true;
    else if (a === '--ignore') String(argv[++i]).split(',').forEach((r) => args.ignore.add(r.trim()));
    else if (a === '--fail-on') args.failOn = argv[++i];
    else if (a.startsWith('--')) throw new Error(\`Unknown option: \${a}\`);
    else args.inputs.push(a);
  }
  if (!args.inputs.length) {
    process.stdout.write(HELP);
    process.exit(2);
  }
  const files = [];
  const walk = (p) => {
    if (statSync(p).isDirectory()) {
      for (const n of readdirSync(p)) if (n !== 'node_modules' && !n.startsWith('.')) walk(path.join(p, n));
    } else if (/\\.html?$/i.test(p)) files.push(p);
  };
  args.inputs.forEach(walk);

  const results = files.map((file) => ({ file, issues: auditHtml(readFileSync(file, 'utf8'), { fragment: args.fragment }).issues.filter((x) => !args.ignore.has(x.rule)) }));
  if (args.json) console.log(JSON.stringify(results, null, 2));
  else {
    for (const r of results) {
      const errors = r.issues.filter((x) => x.severity === 'error').length;
      console.log(\`\${errors ? 'FAIL' : 'ok  '}  \${r.file}  (\${errors} errors, \${r.issues.length - errors} warnings)\`);
      for (const x of r.issues) console.log(\`  \${x.severity.padEnd(7)} line \${String(x.line ?? '-').padEnd(5)} \${x.element || ''} \${x.message} [\${x.rule}]\`);
    }
    console.log(\`\${files.length} file(s) scanned\`);
  }
  const fail = results.some((r) => r.issues.some((x) => x.severity === 'error' || (args.failOn === 'warning' && x.severity === 'warning')));
  process.exit(fail ? 1 : 0);
} catch (err) {
  console.error(\`prizm-a11y-scan: \${err.message}\`);
  process.exit(2);
}`,
      "README.md": `# Accessibility Audit CLI

Scans HTML files for common accessibility problems. Exits 1 on errors, so it fits in CI after a build.

\`\`\`sh
node bin/prizm-a11y-scan.mjs dist
node bin/prizm-a11y-scan.mjs components --fragment --ignore landmark-main
\`\`\`

## Checks
- Images, SVGs with \`role="img"\`, image buttons and map areas have text alternatives
- Buttons and links have accessible names; vague link text like "click here" is flagged
- Form fields have labels (\`<label>\`, \`for\`, \`aria-label\`, \`aria-labelledby\`); a placeholder doesn't count
- \`<html lang>\`, \`<title>\`, a \`<main>\` landmark, an \`<h1>\`, heading levels without skips, empty headings
- Duplicate ids; ARIA roles and attributes that don't exist; \`aria-labelledby\`/\`describedby\`/\`controls\` pointing to missing ids
- Positive \`tabindex\`, frames without titles, autoplaying sound, zoom blocked by the viewport
- Contrast, where an element's inline style sets both text and background color

It reads markup only. It can't see colors from stylesheets or content added by scripts, so pair it with a browser-based checker (such as axe) for the rendered page.`,
    },
  },
];
