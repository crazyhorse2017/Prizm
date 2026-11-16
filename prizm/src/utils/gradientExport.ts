import {
  computeLinearGradientCoords,
  computeRadialGradientParams,
  normalizeGradientSpace,
  normalizeGradientStops,
  sampleGradientStops,
} from './colorMath.ts';
import type { GradientStop } from '../types/prizm.ts';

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

  const space = normalizeGradientSpace(config?.space);
  if (space === 'srgb') {
    renderSrgbCanvasGradient(ctx, config, resolveStops(config), w, h);
  } else {
    const imageData = ctx.createImageData(w, h);
    writeGradientPixels(imageData.data, config, w, h);
    ctx.putImageData(imageData, 0, 0);
  }

  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
