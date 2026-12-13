import { contrastRatio, generateTintsAndShades, getAllColorFormats, normalizeHex } from './colorMath.ts';
import { nearestCatalogName } from '../data/colorCatalog.ts';

/*
 * Image exports of a palette, drawn on a browser canvas. Every image shows each color's swatch, its
 * hex code and the name of the nearest catalog color; sheets and posts add the palette's name and a
 * small Prizm mark. The colors are never changed, only named.
 */

export type LabeledColor = { hex: string; name: string };

export function labelColors(colors: string[]): LabeledColor[] {
  return (Array.isArray(colors) ? colors : [])
    .map((c) => normalizeHex(c))
    .filter(Boolean)
    .map((hex) => ({ hex: hex as string, name: nearestCatalogName(hex as string) }));
}

const PAPER = '#F7F6F3';
const INK = '#14161A';
const MUTED = '#5B5F66';
const DISPLAY = "'Radio Canada Big', 'Radio Canada', system-ui, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";

/** Black or white text, whichever reads better on `hex`. */
export function inkOn(hex: string): string {
  return contrastRatio(INK, hex) >= contrastRatio('#FFFFFF', hex) ? INK : '#FFFFFF';
}

function canvasBytes(canvas: HTMLCanvasElement, type: string = 'image/png'): Uint8Array {
  const b64 = canvas.toDataURL(type, 0.92).split(',')[1] || '';
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

/** Sets a font, shrinking it until `text` fits `maxWidth`. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: string, size: number, family: string, maxWidth: number): number {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > 8 && ctx.measureText(text).width > maxWidth) {
    s -= 1;
    ctx.font = `${weight} ${s}px ${family}`;
  }
  return s;
}

/** The Prizm mark: the logo's three facets beside the word Prizm, `size` px tall. Returns its width. */
function drawMark(ctx: CanvasRenderingContext2D, right: number, middle: number, size: number, ink: string): number {
  ctx.font = `600 ${Math.round(size * 0.78)}px ${DISPLAY}`;
  const word = ctx.measureText('Prizm').width;
  const gap = size * 0.35;
  const total = size + gap + word;
  const x = right - total;
  const top = middle - size / 2;
  const p = (fx: number, fy: number): [number, number] => [x + (fx / 36) * size * 1.15 - size * 0.08, top + ((fy - 4) / 26) * size];
  const facet = (pts: Array<[number, number]>, fill: string) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  // Fixed logo colors, never the palette's.
  facet([p(18, 6), p(7, 28), p(18, 22)], '#8B75C9');
  facet([p(18, 6), p(29, 28), p(18, 22)], '#E0AF68');
  facet([p(7, 28), p(29, 28), p(18, 22)], '#65BFA5');
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Prizm', x + size + gap, middle);
  return total;
}

/** A swatch sheet: the palette's name, then a tile per color with its name and hex under it. */
export function buildSwatchImage(colors: string[], title: string = 'Prizm palette'): Uint8Array {
  const list = labelColors(colors);
  const tile = 220;
  const pad = 48;
  const head = 96;
  const label = 112;
  const width = pad * 2 + Math.max(1, list.length) * tile + Math.max(0, list.length - 1) * 16;
  const height = head + tile + label + pad;
  const [canvas, ctx] = makeCanvas(width, height);
  if (!ctx) return new Uint8Array(0);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = INK;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const markW = drawMark(ctx, width - pad, head / 2 + 8, 26, INK);
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  fitFont(ctx, title, '700', 34, DISPLAY, width - pad * 2 - markW - 32);
  ctx.fillText(title, pad, head / 2 + 8);
  list.forEach((c, i) => {
    const x = pad + i * (tile + 16);
    ctx.fillStyle = c.hex;
    ctx.fillRect(x, head, tile, tile);
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, head + 0.5, tile - 1, tile - 1);
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    fitFont(ctx, c.name, '600', 20, DISPLAY, tile);
    ctx.fillText(c.name, x, head + tile + 34);
    ctx.fillStyle = MUTED;
    ctx.font = `500 17px ${MONO}`;
    ctx.fillText(c.hex, x, head + tile + 62);
    ctx.fillText(rgbText(c.hex), x, head + tile + 88);
  });
  return canvasBytes(canvas);
}

function rgbText(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb ${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

type TextPair = { bg: LabeledColor; fg: LabeledColor; ratio: number };

/** The palette's strongest text pairings (at most `max`, each on a different background). */
export function bestTextPairs(list: LabeledColor[], max: number = 2): TextPair[] {
  const all: TextPair[] = [];
  list.forEach((bg) => list.forEach((fg) => {
    if (bg.hex !== fg.hex) all.push({ bg, fg, ratio: contrastRatio(fg.hex, bg.hex) });
  }));
  all.sort((a, b) => b.ratio - a.ratio);
  const out: TextPair[] = [];
  for (const pair of all) {
    if (out.length >= max) break;
    if (out.some((o) => o.bg.hex === pair.bg.hex || (o.bg.hex === pair.fg.hex && o.fg.hex === pair.bg.hex))) continue;
    out.push(pair);
  }
  return out;
}

function pairGrade(ratio: number): string {
  if (ratio >= 7) return 'passes AAA';
  if (ratio >= 4.5) return 'passes AA';
  if (ratio >= 3) return 'large text only';
  return 'decoration only';
}

/** Rows of the palette inside a card: each color's name, hex and (when there's room) RGB. */
function drawRows(ctx: CanvasRenderingContext2D, list: LabeledColor[], x: number, y: number, w: number, h: number): void {
  const rowH = h / list.length;
  const nameSize = Math.max(20, Math.min(40, Math.round(rowH * 0.3)));
  list.forEach((c, i) => {
    const top = y + Math.floor(i * rowH);
    ctx.fillStyle = c.hex;
    ctx.fillRect(x, top, w, Math.ceil(rowH) + 1);
    const ink = inkOn(c.hex);
    const mid = top + rowH / 2;
    const showRgb = rowH >= 120;
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    ctx.font = `500 ${Math.round(nameSize * 0.78)}px ${MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(c.hex, x + w - 32, showRgb ? mid - nameSize * 0.55 : mid);
    if (showRgb) {
      ctx.globalAlpha = 0.72;
      ctx.font = `500 ${Math.round(nameSize * 0.6)}px ${MONO}`;
      ctx.fillText(rgbText(c.hex), x + w - 32, mid + nameSize * 0.6);
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'left';
    fitFont(ctx, c.name, '600', nameSize, DISPLAY, w - 64 - 260);
    ctx.fillText(c.name, x + 32, mid);
  });
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

/**
 * A shareable palette card (Instagram story or feed post). Everything that matters sits inside
 * `safeTop`..`safeBottom`, clear of the app's own bars: the palette's name, its colors as named
 * rows, the pairings that read as text with their contrast, and where it was made.
 */
function buildCardImage(colors: string[], title: string, W: number, H: number, safeTop: number, safeBottom: number, stripes: boolean): Uint8Array {
  const list = labelColors(colors);
  const [canvas, ctx] = makeCanvas(W, H);
  if (!ctx || list.length === 0) return new Uint8Array(0);
  const pad = 72;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  if (stripes) {
    // The covered top and bottom carry the palette as stripes: harmless under the app's bars, a frame when saved.
    const sw = W / list.length;
    list.forEach((c, i) => {
      ctx.fillStyle = c.hex;
      ctx.fillRect(Math.floor(i * sw), 0, Math.ceil(sw) + 1, safeTop - 40);
      ctx.fillRect(Math.floor(i * sw), safeBottom + 60, Math.ceil(sw) + 1, H - safeBottom - 60);
    });
  }
  const y = safeTop + 40;
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  fitFont(ctx, title, '700', 72, DISPLAY, W - pad * 2);
  ctx.fillText(title, pad, y + 36);
  ctx.fillStyle = MUTED;
  ctx.font = `500 28px ${DISPLAY}`;
  ctx.fillText(`${list.length} color${list.length === 1 ? '' : 's'}`, pad, y + 96);

  const pairs = bestTextPairs(list);
  const footerMid = safeBottom - 50;
  const pairH = 120;
  const pairsH = pairs.length ? pairs.length * pairH + (pairs.length - 1) * 20 : 0;
  const pairsTop = footerMid - 60 - pairsH;
  const rowsTop = y + 140;
  const rowsBottom = pairs.length ? pairsTop - 40 : footerMid - 60;
  drawRows(ctx, list, pad, rowsTop, W - pad * 2, rowsBottom - rowsTop);

  pairs.forEach((pair, i) => {
    const top = pairsTop + i * (pairH + 20);
    ctx.fillStyle = pair.bg.hex;
    ctx.fillRect(pad, top, 160, pairH);
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad + 1, top + 1, 158, pairH - 2);
    ctx.fillStyle = pair.fg.hex;
    ctx.textAlign = 'center';
    ctx.font = `700 60px ${DISPLAY}`;
    ctx.fillText('Aa', pad + 80, top + pairH / 2 + 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    const line = `${pair.fg.name} on ${pair.bg.name}`;
    fitFont(ctx, line, '600', 30, DISPLAY, W - pad * 2 - 200);
    ctx.fillText(line, pad + 192, top + pairH / 2 - 20);
    ctx.fillStyle = MUTED;
    ctx.font = `500 23px ${MONO}`;
    ctx.fillText(`${pair.ratio.toFixed(1)}:1 contrast, ${pairGrade(pair.ratio)}`, pad + 192, top + pairH / 2 + 22);
  });

  ctx.fillStyle = MUTED;
  ctx.font = `500 24px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('prizmstudios.app', pad, footerMid);
  drawMark(ctx, W - pad, footerMid, 34, INK);
  return canvasBytes(canvas);
}

/** Instagram story, 1080x1920: content clear of the profile bar (top ~240px) and reply bar (bottom ~320px). */
export function buildStoryImage(colors: string[], title: string = 'Prizm palette'): Uint8Array {
  return buildCardImage(colors, title, 1080, 1920, 240, 1600, true);
}

/** Instagram feed post, 1080x1350 (4:5), safe inside the profile grid's 3:4 crop. */
export function buildPostImage(colors: string[], title: string = 'Prizm palette'): Uint8Array {
  return buildCardImage(colors, title, 1080, 1350, 40, 1310, false);
}

/**
 * Phone wallpaper, 1170x2532. The first color takes the top third, where the lock-screen clock
 * sits, with its label below the clock; the rest share the remainder, labelled at the top-left of
 * each band, away from the flashlight and camera buttons in the bottom corners.
 */
export function buildPhoneWallpaper(colors: string[]): Uint8Array {
  const list = labelColors(colors);
  const W = 1170;
  const H = 2532;
  const [canvas, ctx] = makeCanvas(W, H);
  if (!ctx || list.length === 0) return new Uint8Array(0);
  const pad = 64;
  const clockBlock = list.length > 1 ? 840 : H;
  const bandH = list.length > 1 ? (H - clockBlock) / (list.length - 1) : 0;
  list.forEach((c, i) => {
    const top = i === 0 ? 0 : clockBlock + Math.floor((i - 1) * bandH);
    const height = i === 0 ? clockBlock : Math.ceil(bandH) + 1;
    ctx.fillStyle = c.hex;
    ctx.fillRect(0, top, W, height);
    const ink = inkOn(c.hex);
    const labelY = i === 0 ? clockBlock - 110 : top + Math.min(72, bandH * 0.3);
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    fitFont(ctx, c.name, '600', 36, DISPLAY, W - pad * 2 - 200);
    ctx.fillText(c.name, pad, labelY);
    ctx.globalAlpha = 0.8;
    ctx.font = `500 28px ${MONO}`;
    ctx.fillText(c.hex, pad, labelY + 46);
    ctx.globalAlpha = 1;
    if (i === list.length - 1) drawMark(ctx, W - pad, labelY, 30, ink);
  });
  return canvasBytes(canvas);
}

/** Desktop wallpaper, 2560x1440: a column per color, labels kept above the Dock and taskbar. */
export function buildDesktopWallpaper(colors: string[]): Uint8Array {
  const list = labelColors(colors);
  const W = 2560;
  const H = 1440;
  const [canvas, ctx] = makeCanvas(W, H);
  if (!ctx || list.length === 0) return new Uint8Array(0);
  const colW = W / list.length;
  const pad = Math.min(64, colW * 0.12);
  list.forEach((c, i) => {
    const x = Math.floor(i * colW);
    ctx.fillStyle = c.hex;
    ctx.fillRect(x, 0, Math.ceil(colW) + 1, H);
    const ink = inkOn(c.hex);
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Narrow columns wrap a long name onto two lines rather than shrink it out of reach.
    const size = fitFont(ctx, c.name, '600', 44, DISPLAY, colW - pad * 2);
    const words = c.name.split(' ');
    if (size < 32 && words.length > 1) {
      const half = Math.ceil(words.length / 2);
      const lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')];
      const lineSize = Math.min(...lines.map((l) => fitFont(ctx, l, '600', 36, DISPLAY, colW - pad * 2)));
      ctx.font = `600 ${lineSize}px ${DISPLAY}`;
      ctx.fillText(lines[0], x + pad, H - 300 - lineSize * 1.15);
      ctx.fillText(lines[1], x + pad, H - 300);
    } else {
      ctx.fillText(c.name, x + pad, H - 300);
    }
    ctx.globalAlpha = 0.8;
    fitFont(ctx, c.hex, '500', 32, MONO, colW - pad * 2);
    ctx.fillText(c.hex, x + pad, H - 250);
    ctx.globalAlpha = 1;
    if (i === list.length - 1) drawMark(ctx, x + colW - pad, H - 190, 30, ink);
  });
  return canvasBytes(canvas);
}

// ---------------------------------------------------------------- one color

const NEAR_BLACK = '#0B0F19';

/** The seven value formats the color pages show, in their order. */
export function colorValueRows(hex: string): Array<[string, string]> {
  const f = getAllColorFormats(hex).strings;
  return [['HEX', f.hex], ['RGB', f.rgb], ['HSL', f.hsl], ['HSV', f.hsv], ['HWB', f.hwb], ['CMYK', f.cmyk], ['OKLCH', f.oklch]];
}

/** The color's text pairings: the better of white or near-black on it, and it on the better of the two. */
function colorPairs(c: LabeledColor): Array<{ bg: string; fg: string; line: string; ratio: number }> {
  const onWhite = contrastRatio(c.hex, '#FFFFFF');
  const onDark = contrastRatio(c.hex, NEAR_BLACK);
  const textOn = onWhite >= onDark ? { hex: '#FFFFFF', name: 'White' } : { hex: NEAR_BLACK, name: 'Near-black' };
  const ground = onWhite >= onDark ? { hex: '#FFFFFF', name: 'white' } : { hex: NEAR_BLACK, name: 'near-black' };
  const ratio = Math.max(onWhite, onDark);
  return [
    { bg: c.hex, fg: textOn.hex, line: `${textOn.name} text on ${c.name}`, ratio },
    { bg: ground.hex, fg: c.hex, line: `${c.name} text on ${ground.name}`, ratio },
  ];
}

function buildColorCard(hex: string, name: string, W: number, H: number, safeTop: number, safeBottom: number, frame: boolean): Uint8Array {
  const clean = normalizeHex(hex);
  const [canvas, ctx] = makeCanvas(W, H);
  if (!ctx || !clean) return new Uint8Array(0);
  const c: LabeledColor = { hex: clean, name: name || nearestCatalogName(clean) };
  const pad = 72;
  const inner = W - pad * 2;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  if (frame) {
    // Under the app's bars: the color itself, a frame when the image is saved.
    ctx.fillStyle = c.hex;
    ctx.fillRect(0, 0, W, safeTop - 40);
    ctx.fillRect(0, safeBottom + 60, W, H - safeBottom - 60);
  }
  let y = safeTop + 40;
  const swH = safeBottom - safeTop - 926;
  ctx.fillStyle = c.hex;
  ctx.fillRect(pad, y, inner, swH);
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad + 1, y + 1, inner - 2, swH - 2);
  const ink = inkOn(c.hex);
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  fitFont(ctx, c.name, '700', 64, DISPLAY, inner - 80);
  ctx.fillText(c.name, pad + 40, y + swH - 84);
  ctx.font = `500 34px ${MONO}`;
  ctx.fillText(c.hex, pad + 40, y + swH - 36);
  y += swH + 40;

  // Values, two columns.
  const rows = colorValueRows(c.hex);
  const colW = inner / 2;
  ctx.textBaseline = 'middle';
  rows.forEach(([label, value], i) => {
    const x = pad + (i % 2) * colW;
    const ry = y + Math.floor(i / 2) * 64;
    ctx.fillStyle = MUTED;
    ctx.font = `500 20px ${DISPLAY}`;
    ctx.fillText(label, x, ry + 14);
    ctx.fillStyle = INK;
    fitFont(ctx, value, '500', 25, MONO, colW - 24);
    ctx.fillText(value, x, ry + 42);
  });
  y += 256 + 40;

  // Tints and shades, the color itself outlined.
  const scale = generateTintsAndShades(c.hex);
  ctx.fillStyle = MUTED;
  ctx.font = `500 20px ${DISPLAY}`;
  ctx.fillText('Tints and shades', pad, y + 12);
  const cellW = inner / scale.length;
  const baseIndex = scale.findIndex((h) => normalizeHex(h) === c.hex);
  scale.forEach((h, i) => {
    ctx.fillStyle = h;
    ctx.fillRect(pad + Math.floor(i * cellW), y + 34, Math.ceil(cellW) + 1, 72);
  });
  if (baseIndex >= 0) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeRect(pad + baseIndex * cellW + 2, y + 36, cellW - 4, 68);
  }
  y += 110 + 40;

  colorPairs(c).forEach((pair, i) => {
    const top = y + i * 140;
    ctx.fillStyle = pair.bg;
    ctx.fillRect(pad, top, 160, 120);
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad + 1, top + 1, 158, 118);
    ctx.fillStyle = pair.fg;
    ctx.textAlign = 'center';
    ctx.font = `700 60px ${DISPLAY}`;
    ctx.fillText('Aa', pad + 80, top + 62);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    fitFont(ctx, pair.line, '600', 30, DISPLAY, inner - 200);
    ctx.fillText(pair.line, pad + 192, top + 40);
    ctx.fillStyle = MUTED;
    ctx.font = `500 23px ${MONO}`;
    ctx.fillText(`${pair.ratio.toFixed(1)}:1 contrast, ${pairGrade(pair.ratio)}`, pad + 192, top + 82);
  });

  const footerMid = safeBottom - 50;
  ctx.fillStyle = MUTED;
  ctx.font = `500 24px ${MONO}`;
  ctx.fillText('prizmstudios.app', pad, footerMid);
  drawMark(ctx, W - pad, footerMid, 34, INK);
  return canvasBytes(canvas);
}

/** One color as a 4:5 card (1080x1350). `name` defaults to the nearest catalog name. */
export function buildColorCardImage(hex: string, name: string = ''): Uint8Array {
  return buildColorCard(hex, name, 1080, 1350, 40, 1310, false);
}

/** One color as an Instagram story (1080x1920), clear of the app's top and bottom bars. */
export function buildColorStoryImage(hex: string, name: string = ''): Uint8Array {
  return buildColorCard(hex, name, 1080, 1920, 240, 1600, true);
}

/** A solid phone wallpaper (1170x2532), labelled just below the lock-screen clock. */
export function buildColorPhoneWallpaper(hex: string, name: string = ''): Uint8Array {
  const clean = normalizeHex(hex);
  const [canvas, ctx] = makeCanvas(1170, 2532);
  if (!ctx || !clean) return new Uint8Array(0);
  const label = name || nearestCatalogName(clean);
  const ink = inkOn(clean);
  ctx.fillStyle = clean;
  ctx.fillRect(0, 0, 1170, 2532);
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  fitFont(ctx, label, '600', 40, DISPLAY, 1170 - 128 - 200);
  ctx.fillText(label, 64, 760);
  ctx.globalAlpha = 0.8;
  ctx.font = `500 30px ${MONO}`;
  ctx.fillText(clean, 64, 810);
  ctx.globalAlpha = 1;
  drawMark(ctx, 1170 - 64, 760, 30, ink);
  return canvasBytes(canvas);
}

/** A solid desktop wallpaper (2560x1440), labelled above the Dock and taskbar. */
export function buildColorDesktopWallpaper(hex: string, name: string = ''): Uint8Array {
  const clean = normalizeHex(hex);
  const [canvas, ctx] = makeCanvas(2560, 1440);
  if (!ctx || !clean) return new Uint8Array(0);
  const label = name || nearestCatalogName(clean);
  const ink = inkOn(clean);
  ctx.fillStyle = clean;
  ctx.fillRect(0, 0, 2560, 1440);
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  fitFont(ctx, label, '600', 48, DISPLAY, 1600);
  ctx.fillText(label, 96, 1440 - 300);
  ctx.globalAlpha = 0.8;
  ctx.font = `500 34px ${MONO}`;
  ctx.fillText(clean, 96, 1440 - 248);
  ctx.globalAlpha = 1;
  drawMark(ctx, 2560 - 96, 1440 - 262, 32, ink);
  return canvasBytes(canvas);
}

/** The values as plain text, and a CSS custom property named after the color. */
export function formatColorValuesText(hex: string, name: string = ''): string {
  const clean = normalizeHex(hex) || hex;
  const label = name || nearestCatalogName(clean);
  const rows = colorValueRows(clean).map(([k, v]) => `${k.padEnd(6)}${v}`);
  return [label, '', ...rows, '', `Contrast with white ${contrastRatio(clean, '#FFFFFF').toFixed(2)}:1`, `Contrast with near-black ${contrastRatio(clean, NEAR_BLACK).toFixed(2)}:1`, ''].join('\n');
}

export function colorSlug(hex: string, name: string = ''): string {
  const label = name || nearestCatalogName(normalizeHex(hex) || hex);
  return label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'color';
}

export function formatColorCss(hex: string, name: string = ''): string {
  const clean = normalizeHex(hex) || hex;
  return `:root {\n  --color-${colorSlug(clean, name)}: ${clean};\n}\n`;
}
