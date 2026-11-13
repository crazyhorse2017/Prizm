import {
  computeLinearGradientCoords,
  computeRadialGradientParams,
  normalizeHex,
} from './colorMath.js';

export function exportGradientToPng(config, filename = 'prizm-gradient.png', width = 1600, height = 900) {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const sorted = [...(config?.stops || [])].sort((a, b) => Number(a.position) - Number(b.position));
  let gradient;

  if (config?.type === 'radial') {
    const params = computeRadialGradientParams(
      config.radialShape || 'ellipse',
      config.centerX ?? 50,
      config.centerY ?? 50,
      width,
      height
    );
    ctx.save();
    if (params.rx !== params.ry) {
      const scaleY = params.ry / params.rx;
      ctx.translate(params.cx, params.cy);
      ctx.scale(1, scaleY);
      gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, params.rx);
      for (const s of sorted) {
        gradient.addColorStop(Math.min(1, Math.max(0, Number(s.position) / 100)), normalizeHex(s.color) || '#8B75C9');
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(-params.cx, -params.cy / scaleY, width, height / scaleY);
      ctx.restore();
    } else {
      gradient = ctx.createRadialGradient(params.cx, params.cy, 0, params.cx, params.cy, params.rx);
      for (const s of sorted) {
        gradient.addColorStop(Math.min(1, Math.max(0, Number(s.position) / 100)), normalizeHex(s.color) || '#8B75C9');
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    }
  } else {
    const coords = computeLinearGradientCoords(config?.angle ?? 135, width, height);
    gradient = ctx.createLinearGradient(coords.x0, coords.y0, coords.x1, coords.y1);
    for (const s of sorted) {
      gradient.addColorStop(Math.min(1, Math.max(0, Number(s.position) / 100)), normalizeHex(s.color) || '#8B75C9');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
