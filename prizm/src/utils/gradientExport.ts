import {
  computeLinearGradientCoords,
  computeRadialGradientParams,
  normalizeGradientSpace,
  normalizeGradientStops,
  sampleGradientStops,
} from './colorMath.ts';
import type { GradientStop } from '../types/prizm.ts';
import { labelColors } from './paletteImages.ts';

const LUT_SIZE = 1024;
const LUT_MAX_INDEX = LUT_SIZE - 1;

function resolveStops(config: any): GradientStop[] {
  const normalized = normalizeGradientStops(config?.stops);
  if (normalized.length > 0) return normalized;
  return [
    { color: '#8B75C9', position: 0 },
    { color: '#65BFA5', position: 100 },
  ];
}

function buildGradientLut(stops: GradientStop[], space: string): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(LUT_SIZE * 3);
  for (let i = 0; i < LUT_SIZE; i++) {
    const rgb = sampleGradientStops(stops, i / LUT_MAX_INDEX, space);
    const offset = i * 3;
    lut[offset] = rgb.r;
    lut[offset + 1] = rgb.g;
    lut[offset + 2] = rgb.b;
  }
  return lut;
}

function writeGradientPixels(
  data: Uint8ClampedArray,
  config: any,
  width: number,
  height: number
): void {
  const space = normalizeGradientSpace(config?.space);
  const stops = resolveStops(config);
  const lut = buildGradientLut(stops, space);
  let offset = 0;

  if (config?.type === 'radial') {
    const params = computeRadialGradientParams(
      config.radialShape || 'ellipse',
      config.centerX ?? 50,
      config.centerY ?? 50,
      width,
      height,
      config.radialSize ?? 100
    );
    const invRx = 1 / Math.max(params.rx, 1e-6);
    const invRy = 1 / Math.max(params.ry, 1e-6);
    for (let y = 0; y < height; y++) {
      const dy = (y + 0.5 - params.cy) * invRy;
      for (let x = 0; x < width; x++) {
        const dx = (x + 0.5 - params.cx) * invRx;
        const t = Math.hypot(dx, dy);
        const lutIdx = (t >= 1 ? LUT_MAX_INDEX : Math.round(t * LUT_MAX_INDEX)) * 3;
        data[offset++] = lut[lutIdx];
        data[offset++] = lut[lutIdx + 1];
        data[offset++] = lut[lutIdx + 2];
        data[offset++] = 255;
      }
    }
    return;
  }

  const coords = computeLinearGradientCoords(config?.angle ?? 135, width, height);
  const dx = coords.x1 - coords.x0;
  const dy = coords.y1 - coords.y0;
  const lenSq = dx * dx + dy * dy;
  const invLenSq = lenSq > 1e-9 ? 1 / lenSq : 0;
  const stepX = dx * invLenSq;
  const stepY = dy * invLenSq;
  const baseOffset = (0.5 - coords.x0) * stepX + (0.5 - coords.y0) * stepY;

  for (let y = 0; y < height; y++) {
    let t = baseOffset + y * stepY;
    for (let x = 0; x < width; x++) {
      const lutIdx = (t <= 0 ? 0 : t >= 1 ? LUT_MAX_INDEX : Math.round(t * LUT_MAX_INDEX)) * 3;
      data[offset++] = lut[lutIdx];
      data[offset++] = lut[lutIdx + 1];
      data[offset++] = lut[lutIdx + 2];
      data[offset++] = 255;
      t += stepX;
    }
  }
}

function renderSrgbCanvasGradient(
  ctx: CanvasRenderingContext2D,
  config: any,
  stops: GradientStop[],
  width: number,
  height: number
): void {
  const applyStops = (grad: CanvasGradient) => {
    for (const s of stops) {
      grad.addColorStop(Math.min(1, Math.max(0, s.position / 100)), s.color);
    }
  };

  if (config?.type === 'radial') {
    const params = computeRadialGradientParams(
      config.radialShape || 'ellipse',
      config.centerX ?? 50,
      config.centerY ?? 50,
      width,
      height,
      config.radialSize ?? 100
    );
    ctx.save();
    if (params.rx !== params.ry) {
      const scaleY = params.ry / params.rx;
      ctx.translate(params.cx, params.cy);
      ctx.scale(1, scaleY);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, params.rx);
      applyStops(gradient);
      ctx.fillStyle = gradient;
      ctx.fillRect(-params.cx, -params.cy / scaleY, width, height / scaleY);
    } else {
      const gradient = ctx.createRadialGradient(params.cx, params.cy, 0, params.cx, params.cy, params.rx);
      applyStops(gradient);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
    return;
  }

  const coords = computeLinearGradientCoords(config?.angle ?? 135, width, height);
  const gradient = ctx.createLinearGradient(coords.x0, coords.y0, coords.x1, coords.y1);
  applyStops(gradient);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

/** Render a perceptual or sRGB gradient directly into an RGBA Uint8ClampedArray. */
export function renderGradientPixelData(
  config: any,
  width: number = 1600,
  height: number = 900
): Uint8ClampedArray {
  const w = Math.max(1, Math.round(Number(width) || 1600));
  const h = Math.max(1, Math.round(Number(height) || 900));
  const data = new Uint8ClampedArray(w * h * 4);
  writeGradientPixels(data, config, w, h);
  return data;
}

/** Export a linear or radial gradient canvas as a PNG download. */
export function exportGradientToPng(
  config: any,
  filename: string = 'prizm-gradient.png',
  width: number = 1600,
  height: number = 900
): boolean {
  if (typeof document === 'undefined') return false;
  const w = Math.max(1, Math.round(Number(width) || 1600));
  const h = Math.max(1, Math.round(Number(height) || 900));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  drawGradient(ctx, config, w, h);

  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}

/** Paints the gradient over the whole of `ctx`'s `w` x `h` area. */
function drawGradient(ctx: CanvasRenderingContext2D, config: any, w: number, h: number): void {
  const space = normalizeGradientSpace(config?.space);
  if (space === 'srgb') {
    renderSrgbCanvasGradient(ctx, config, resolveStops(config), w, h);
  } else {
    const imageData = ctx.createImageData(w, h);
    writeGradientPixels(imageData.data, config, w, h);
    ctx.putImageData(imageData, 0, 0);
  }
}

/**
 * The gradient as a card: the gradient on top, then each stop's swatch with the nearest catalog
 * name, hex code and position. The plain PNG stays label-free, since it's used as a background.
 */
/** The gradient over its stops in gradient order, with names, hex, position and settings, as PNG bytes. */
export function buildGradientCardImage(config: any, title: string = 'Prizm gradient'): Uint8Array {
  if (typeof document === 'undefined') return new Uint8Array(0);
  const w = 1600;
  const gh = 800;
  // Stops read left to right in the order they sit in the gradient, four to a row.
  const stops = [...resolveStops(config)].sort((a, b) => a.position - b.position);
  const named = labelColors(stops.map((st) => st.color));
  const pad = 56;
  const rowH = 76;
  const cols = Math.min(4, stops.length);
  const top = gh + 168;
  const h = top + Math.ceil(stops.length / cols) * rowH + pad;
  const art = document.createElement('canvas');
  art.width = w;
  art.height = gh;
  const actx = art.getContext('2d');
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx || !actx) return new Uint8Array(0);
  drawGradient(actx, config, w, gh);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(art, 0, 0);
  const display = "'Radio Canada Big', 'Radio Canada', system-ui, sans-serif";
  const mono = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
  ctx.fillStyle = '#14161A';
  ctx.textBaseline = 'middle';
  ctx.font = `700 40px ${display}`;
  ctx.fillText(title, pad, gh + 64);
  ctx.fillStyle = '#5B5F66';
  ctx.font = `500 21px ${mono}`;
  ctx.fillText(describeGradient(config, stops.length), pad, gh + 110);
  ctx.font = `500 20px ${mono}`;
  ctx.fillStyle = '#5B5F66';
  ctx.textAlign = 'right';
  ctx.fillText('Made with Prizm', w - pad, gh + 64);
  ctx.textAlign = 'left';
  const gap = 32;
  const colW = (w - pad * 2 - gap * (cols - 1)) / cols;
  stops.forEach((st, i) => {
    const x = pad + (i % cols) * (colW + gap);
    const y = top + Math.floor(i / cols) * rowH;
    ctx.fillStyle = named[i] ? named[i].hex : st.color;
    ctx.fillRect(x, y, 56, 56);
    ctx.strokeStyle = 'rgba(0,0,0,0.1)';
    ctx.strokeRect(x + 0.5, y + 0.5, 55, 55);
    ctx.fillStyle = '#14161A';
    const label = named[i] ? named[i].name : st.color;
    let size = 24;
    ctx.font = `600 ${size}px ${display}`;
    while (size > 14 && ctx.measureText(label).width > colW - 80) ctx.font = `600 ${--size}px ${display}`;
    ctx.fillText(label, x + 76, y + 16);
    ctx.fillStyle = '#5B5F66';
    ctx.font = `500 19px ${mono}`;
    ctx.fillText(`${named[i] ? named[i].hex : st.color}   ${Math.round(st.position)}%`, x + 76, y + 44);
  });
  return pngBytes(canvas);
}

/** "Linear, 90°, OKLCH, 3 stops" or "Radial circle, 100% size, center 50% 50%, OKLCH, 3 stops". */
export function describeGradient(config: any, stopCount: number): string {
  const space = normalizeGradientSpace(config?.space);
  const spaceLabel = space === 'srgb' ? 'sRGB' : space === 'lab' ? 'CIE Lab' : 'OKLCH';
  const stopsLabel = `${stopCount} stop${stopCount === 1 ? '' : 's'}`;
  if (config?.type === 'radial') {
    const shape = config?.radialShape === 'circle' ? 'circle' : 'ellipse';
    return `Radial ${shape}, ${Math.round(Number(config?.radialSize ?? 100))}% size, center ${Math.round(Number(config?.centerX ?? 50))}% ${Math.round(Number(config?.centerY ?? 50))}%, ${spaceLabel}, ${stopsLabel}`;
  }
  return `Linear, ${Math.round(Number(config?.angle ?? 90))}°, ${spaceLabel}, ${stopsLabel}`;
}

/** The gradient alone as PNG bytes, `w` x `h`. */
export function renderGradientImage(config: any, w: number, h: number): Uint8Array {
  if (typeof document === 'undefined') return new Uint8Array(0);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new Uint8Array(0);
  drawGradient(ctx, config, w, h);
  return pngBytes(canvas);
}

function pngBytes(canvas: HTMLCanvasElement): Uint8Array {
  const raw = atob(canvas.toDataURL('image/png').split(',')[1] || '');
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

/** A palette as an OKLCH linear gradient, stops evenly spaced in palette order. */
export function paletteGradientConfig(colors: string[], angle: number): any {
  const list = (Array.isArray(colors) ? colors : []).filter(Boolean);
  const n = Math.max(1, list.length - 1);
  return { type: 'linear', angle, space: 'oklch', stops: list.map((color, i) => ({ color, position: list.length > 1 ? Math.round((i / n) * 100) : 0 })) };
}

/** Phone wallpaper (1170x2532): the palette as a top-to-bottom gradient (180°). */
export function buildPhoneWallpaper(colors: string[]): Uint8Array {
  return renderGradientImage(paletteGradientConfig(colors, 180), 1170, 2532);
}

/** Desktop wallpaper (2560x1440): the palette as a left-to-right gradient (90°). */
export function buildDesktopWallpaper(colors: string[]): Uint8Array {
  return renderGradientImage(paletteGradientConfig(colors, 90), 2560, 1440);
}
