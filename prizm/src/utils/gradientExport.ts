import type { GradientStop, GradientType } from '../types/prizm';
import {
  buildGradientCss,
  clamp,
  computeLinearGradientCoords,
  computeRadialGradientCoords,
  getAllColorFormats,
  hexToRgb,
  normalizeHex,
  normalizeHue,
} from './colorMath';
import { renderMeshToCanvas } from './meshGradient';

export interface ExportGradientPngOptions {
  type: GradientType;
  angle: number;
  radialShape?: 'circle' | 'ellipse';
  radialPosition?: string;
  stops: GradientStop[];
  meshPoints?: Array<{ color: string; x: number; y: number }>;
  width?: number;
  height?: number;
  filename?: string;
}

export function renderGradientToCanvas(
  canvas: HTMLCanvasElement,
  options: ExportGradientPngOptions
): void {
  const width = options.width ?? 1600;
  const height = options.height ?? 900;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable');
  }

  const sorted = [...options.stops].sort((a, b) => a.position - b.position);

  if (options.type === 'mesh') {
    const points =
      options.meshPoints && options.meshPoints.length >= 2
        ? options.meshPoints
        : sorted.map((s, idx) => {
            const coords = [
              { x: 18, y: 22 },
              { x: 82, y: 20 },
              { x: 78, y: 80 },
              { x: 20, y: 78 },
              { x: 50, y: 50 },
            ];
            const c = coords[idx % coords.length];
            return { color: s.color, x: c.x, y: c.y };
          });

    renderMeshToCanvas(ctx, width, height, points);
    return;
  }

  if (options.type === 'conic') {
    const { cx, cy } = computeRadialGradientCoords(width, height, options.radialPosition ?? 'center');
    const startRad = ((normalizeHue(options.angle) - 90) * Math.PI) / 180;
    if (typeof ctx.createConicGradient === 'function') {
      const grad = ctx.createConicGradient(startRad, cx, cy);
      for (const stop of sorted) {
        grad.addColorStop(clamp(stop.position, 0, 100) / 100, normalizeHex(stop.color));
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      return;
    }
  }

  if (options.type === 'radial') {
    const { cx, cy, radiusCircle, rx, ry } = computeRadialGradientCoords(
      width,
      height,
      options.radialPosition ?? 'center'
    );

    if (options.radialShape === 'ellipse' && rx > 0 && ry > 0) {
      ctx.save();
      const scaleY = ry / rx;
      ctx.translate(cx, cy);
      ctx.scale(1, scaleY);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      for (const stop of sorted) {
        grad.addColorStop(clamp(stop.position, 0, 100) / 100, normalizeHex(stop.color));
      }
      ctx.fillStyle = grad;
      ctx.fillRect(-cx, -cy / scaleY, width, height / scaleY);
      ctx.restore();
      return;
    }

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, radiusCircle));
    for (const stop of sorted) {
      grad.addColorStop(clamp(stop.position, 0, 100) / 100, normalizeHex(stop.color));
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  const { x0, y0, x1, y1 } = computeLinearGradientCoords(width, height, options.angle);
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const stop of sorted) {
    grad.addColorStop(clamp(stop.position, 0, 100) / 100, normalizeHex(stop.color));
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

export function exportGradientToPng(options: ExportGradientPngOptions): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const canvas = document.createElement('canvas');
      renderGradientToCanvas(canvas, options);

      const triggerDownload = (url: string, revoke: boolean) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = options.filename ?? 'prizm-gradient.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (revoke) {
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        resolve();
      };

      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            triggerDownload(url, true);
          } else {
            triggerDownload(canvas.toDataURL('image/png'), false);
          }
        }, 'image/png');
      } else {
        triggerDownload(canvas.toDataURL('image/png'), false);
      }
    } catch (err) {
      reject(err);
    }
  });
}

export interface GradientPdfStopRow {
  index: number;
  position: number;
  hex: string;
  rgb: { r: number; g: number; b: number };
  rgbText: string;
  hslText: string;
  oklchText: string;
}

export interface GradientPdfSpec {
  title: string;
  gradientTypeLabel: string;
  settingsRows: Array<{ label: string; value: string }>;
  stops: GradientPdfStopRow[];
  gradientCssValue: string;
  cssSnippet: string;
}

export function buildGradientPdfSpec(options: ExportGradientPngOptions): GradientPdfSpec {
  const sorted = [...options.stops].sort((a, b) => a.position - b.position);
  const gradientCssValue = buildGradientCss({
    type: options.type,
    angle: options.angle,
    radialShape: options.radialShape,
    radialPosition: options.radialPosition,
    stops: sorted,
    meshPoints: options.meshPoints,
  });
  const baseHex = sorted[0] ? normalizeHex(sorted[0].color) : '#8B75C9';
  const cssSnippet = `.prizm-gradient {\n  background-color: ${baseHex};\n  background-image: ${gradientCssValue};\n}`;

  const settingsRows: Array<{ label: string; value: string }> = [
    {
      label: 'Gradient Type',
      value:
        options.type === 'radial'
          ? 'Radial'
          : options.type === 'conic'
            ? 'Conic'
            : options.type === 'mesh'
              ? 'Mesh'
              : 'Linear',
    },
    options.type === 'linear' || options.type === 'conic'
      ? { label: options.type === 'conic' ? 'Start Angle' : 'Angle', value: `${Math.round(normalizeHue(options.angle))}°` }
      : options.type === 'mesh'
        ? { label: 'Mesh Anchors', value: `${options.meshPoints?.length ?? sorted.length} points` }
        : {
            label: 'Radial Geometry',
            value: `${options.radialShape ?? 'circle'} at ${options.radialPosition ?? 'center'}`,
          },
    { label: 'Total Color Stops', value: `${sorted.length}` },
    { label: 'Primary Fallback', value: baseHex },
  ];

  const stops: GradientPdfStopRow[] = sorted.map((stop, idx) => {
    const pos = clamp(Math.round(stop.position), 0, 100);
    const all = getAllColorFormats(stop.color);
    return {
      index: idx + 1,
      position: pos,
      hex: all.hex,
      rgb: hexToRgb(all.hex),
      rgbText: all.formatted.rgb,
      hslText: all.formatted.hsl,
      oklchText: all.formatted.oklch,
    };
  });

  const typeLabelMap: Record<GradientType, string> = {
    linear: 'Linear Gradient',
    radial: 'Radial Gradient',
    conic: 'Conic Gradient',
    mesh: 'Mesh Gradient',
  };

  return {
    title: 'Prizm — Gradient Configuration Specification',
    gradientTypeLabel: typeLabelMap[options.type] ?? 'Linear Gradient',
    settingsRows,
    stops,
    gradientCssValue,
    cssSnippet,
  };
}

export async function exportGradientToPdf(options: ExportGradientPngOptions): Promise<void> {
  const [{ jsPDF }] = await Promise.all([import('jspdf')]);
  const spec = buildGradientPdfSpec(options);

  const canvas = document.createElement('canvas');
  renderGradientToCanvas(canvas, { ...options, width: 1200, height: 520 });
  const previewPng = canvas.toDataURL('image/png');

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;

  // Header
  doc.setFillColor(11, 15, 25);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('PRIZM', margin, 36);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('Gradient Configuration & Color Stop Specification', margin, 56);
  doc.text(new Date().toISOString().slice(0, 10), pageWidth - margin, 56, { align: 'right' });

  // Gradient Preview Artwork
  let y = 104;
  const previewHeight = 160;
  doc.addImage(previewPng, 'PNG', margin, y, contentWidth, previewHeight);
  doc.setDrawColor(40, 50, 68);
  doc.rect(margin, y, contentWidth, previewHeight, 'S');
  y += previewHeight + 24;

  // Settings Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Configuration Settings', margin, y);
  y += 14;

  const colW = (contentWidth - 12) / 2;
  spec.settingsRows.forEach((row, idx) => {
    const col = idx % 2;
    const rowIdx = Math.floor(idx / 2);
    const bx = margin + col * (colW + 12);
    const by = y + rowIdx * 42;
    doc.setFillColor(244, 246, 250);
    doc.setDrawColor(213, 220, 232);
    doc.roundedRect(bx, by, colW, 34, 4, 4, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(row.label.toUpperCase(), bx + 10, by + 13);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(row.value, bx + 10, by + 26);
  });

  y += Math.ceil(spec.settingsRows.length / 2) * 42 + 18;

  // Color Stops Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`Color Stops (${spec.stops.length})`, margin, y);
  y += 14;

  spec.stops.forEach((stop) => {
    if (y > 740) {
      doc.addPage();
      y = 48;
    }
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(213, 220, 232);
    doc.roundedRect(margin, y, contentWidth, 34, 4, 4, 'FD');

    // Live color swatch box
    doc.setFillColor(stop.rgb.r, stop.rgb.g, stop.rgb.b);
    doc.rect(margin + 8, y + 7, 20, 20, 'F');
    doc.setDrawColor(148, 163, 184);
    doc.rect(margin + 8, y + 7, 20, 20, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`#${stop.index} · ${stop.position}%`, margin + 36, y + 15);

    doc.setFont('courier', 'bold');
    doc.text(stop.hex, margin + 36, y + 27);

    doc.setFont('courier', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${stop.rgbText}   |   ${stop.hslText}   |   ${stop.oklchText}`, margin + 125, y + 21);

    y += 40;
  });

  y += 14;
  if (y > 710) {
    doc.addPage();
    y = 48;
  }

  // CSS Output Block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Generated CSS', margin, y);
  y += 12;

  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  const cssLines = doc.splitTextToSize(spec.cssSnippet, contentWidth - 20);
  const boxHeight = cssLines.length * 12 + 18;
  doc.setFillColor(18, 24, 38);
  doc.roundedRect(margin, y, contentWidth, boxHeight, 6, 6, 'F');
  doc.setTextColor(229, 231, 235);
  doc.text(cssLines, margin + 10, y + 16);

  doc.save(options.filename ?? 'prizm-gradient-spec.pdf');
}
