import { assignPaletteRoles, hexToRgb, normalizeHex } from './colorMath.ts';
import { createZip } from './zipWriter.ts';

/*
 * Palette formats beyond CSS, SCSS, Tailwind v4 and W3C JSON (those stay in exportHelpers.ts).
 * Code formats return text; design-app swatch files (ASE, ACO, Procreate, PDF) return bytes.
 * Every function takes the palette as hex strings and a naming mode: 'semantic' maps colors to
 * roles (background, surface, primary...), 'numbered' names them color-1, color-2...
 */

export type NamedColor = { name: string; hex: string };

function cleanHexes(colors: string[]): string[] {
  return (Array.isArray(colors) ? colors : []).map((c) => normalizeHex(c)).filter(Boolean) as string[];
}

/** The palette as named colors, in the same names the CSS export uses. */
export function namedColors(colors: string[], mode: string = 'semantic'): NamedColor[] {
  const clean = cleanHexes(colors);
  if (mode === 'numbered' || clean.length === 0) return clean.map((hex, i) => ({ name: `color-${i + 1}`, hex }));
  const roles = assignPaletteRoles(clean);
  return ['background', 'surface', 'primary', 'secondary', 'accent', 'text'].map((name) => ({
    name,
    hex: String((roles as unknown as Record<string, string>)[name]),
  }));
}

const camel = (name: string) => name.replace(/-([a-z0-9])/g, (_m, c: string) => c.toUpperCase());

function rgb01(hex: string): [number, number, number] {
  const c = hexToRgb(hex) || { r: 0, g: 0, b: 0 };
  return [c.r / 255, c.g / 255, c.b / 255];
}

// ---------------------------------------------------------------- code formats

export function formatLessExport(colors: string[], mode: string = 'semantic'): string {
  return namedColors(colors, mode).map((c) => `@${c.name}: ${c.hex};`).join('\n');
}

export function formatStylusExport(colors: string[], mode: string = 'semantic'): string {
  return namedColors(colors, mode).map((c) => `${c.name} = ${c.hex}`).join('\n');
}

/** tailwind.config.js for Tailwind v3: the colors under theme.extend.colors.prizm. */
export function formatTailwindV3Config(colors: string[], mode: string = 'semantic'): string {
  const lines = namedColors(colors, mode).map((c) => `          '${c.name}': '${c.hex}',`);
  return [
    '/** @type {import(\'tailwindcss\').Config} */',
    'module.exports = {',
    '  theme: {',
    '    extend: {',
    '      colors: {',
    '        prizm: {',
    ...lines,
    '        },',
    '      },',
    '    },',
    '  },',
    '};',
  ].join('\n');
}

/** A plain object for Styled Components, Emotion or Vanilla Extract themes. */
export function formatCssInJsExport(colors: string[], mode: string = 'semantic'): string {
  const lines = namedColors(colors, mode).map((c) => `    ${camel(c.name)}: '${c.hex}',`);
  return ['export const theme = {', '  colors: {', ...lines, '  },', '};', '', 'export default theme;'].join('\n');
}

/** CSS Modules values (@value), importable with `@value primary from './colors.module.css';`. */
export function formatCssModulesExport(colors: string[], mode: string = 'semantic'): string {
  return namedColors(colors, mode).map((c) => `@value ${c.name}: ${c.hex};`).join('\n');
}

/** Style Dictionary source tokens (the `value` key, grouped under color). */
export function formatStyleDictionaryJson(colors: string[], mode: string = 'semantic'): string {
  const group: Record<string, { value: string }> = {};
  namedColors(colors, mode).forEach((c) => {
    group[c.name] = { value: c.hex };
  });
  return JSON.stringify({ color: { prizm: group } }, null, 2);
}

/** Tokens Studio for Figma: one token set, each token with value and type. */
export function formatTokensStudioJson(colors: string[], mode: string = 'semantic'): string {
  const set: Record<string, { value: string; type: string }> = {};
  namedColors(colors, mode).forEach((c) => {
    set[c.name] = { value: c.hex, type: 'color' };
  });
  return JSON.stringify({ prizm: set, $metadata: { tokenSetOrder: ['prizm'] } }, null, 2);
}

/** Sketch's .sketchpalette (the Sketch Palettes plugin format). */
export function formatSketchPalette(colors: string[]): string {
  const list = cleanHexes(colors).map((hex) => {
    const [r, g, b] = rgb01(hex);
    return { red: +r.toFixed(4), green: +g.toFixed(4), blue: +b.toFixed(4), alpha: 1 };
  });
  return JSON.stringify({ compatibleVersion: '2.0', pluginVersion: '2.22', colors: list }, null, 2);
}

/** A swatch sheet as SVG: one tile per color with its hex code under it. */
export function formatSvgSwatches(colors: string[]): string {
  const clean = cleanHexes(colors);
  const tile = 160;
  const gap = 16;
  const width = Math.max(1, clean.length) * (tile + gap) + gap;
  const tiles = clean
    .map((hex, i) => {
      const x = gap + i * (tile + gap);
      return (
        `  <rect x="${x}" y="${gap}" width="${tile}" height="${tile}" fill="${hex}" stroke="#00000018"/>\n` +
        `  <text x="${x}" y="${gap + tile + 26}" font-family="ui-monospace, Menlo, monospace" font-size="16" fill="#1B1E25">${hex}</text>`
      );
    })
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${tile + gap + 44}" width="${width}" height="${tile + gap + 44}">\n  <rect width="100%" height="100%" fill="#FFFFFF"/>\n${tiles}\n</svg>\n`;
}

// ---------------------------------------------------------------- binary formats

class ByteWriter {
  bytes: number[] = [];
  u8(n: number) {
    this.bytes.push(n & 0xff);
  }
  u16(n: number) {
    this.u8(n >>> 8);
    this.u8(n);
  }
  u32(n: number) {
    this.u16(n >>> 16);
    this.u16(n);
  }
  f32(n: number) {
    const view = new DataView(new ArrayBuffer(4));
    view.setFloat32(0, n, false);
    for (let i = 0; i < 4; i++) this.u8(view.getUint8(i));
  }
  ascii(s: string) {
    for (let i = 0; i < s.length; i++) this.u8(s.charCodeAt(i));
  }
  utf16(s: string) {
    for (let i = 0; i < s.length; i++) this.u16(s.charCodeAt(i));
  }
  get length() {
    return this.bytes.length;
  }
  done(): Uint8Array {
    return new Uint8Array(this.bytes);
  }
}

/** Adobe Swatch Exchange (.ase), read by Illustrator, Photoshop, InDesign and Affinity. */
export function buildAseFile(colors: string[], mode: string = 'semantic'): Uint8Array {
  const list = namedColors(colors, mode);
  const w = new ByteWriter();
  w.ascii('ASEF');
  w.u16(1);
  w.u16(0);
  w.u32(list.length);
  list.forEach((c) => {
    const name = `${c.name} ${c.hex}`;
    // Block body: name length (UTF-16 units incl. the null), name, model, 3 floats, color type.
    const bodyLength = 2 + (name.length + 1) * 2 + 4 + 12 + 2;
    w.u16(0x0001);
    w.u32(bodyLength);
    w.u16(name.length + 1);
    w.utf16(name);
    w.u16(0);
    w.ascii('RGB ');
    rgb01(c.hex).forEach((v) => w.f32(v));
    w.u16(2); // normal (not global or spot)
  });
  return w.done();
}

/** Photoshop color swatches (.aco): version 1, then version 2 with names. */
export function buildAcoFile(colors: string[], mode: string = 'semantic'): Uint8Array {
  const list = namedColors(colors, mode);
  const w = new ByteWriter();
  const writeColor = (hex: string) => {
    w.u16(0); // RGB color space
    rgb01(hex).forEach((v) => w.u16(Math.round(v * 65535)));
    w.u16(0);
  };
  w.u16(1);
  w.u16(list.length);
  list.forEach((c) => writeColor(c.hex));
  w.u16(2);
  w.u16(list.length);
  list.forEach((c) => {
    const name = `${c.name} ${c.hex}`;
    writeColor(c.hex);
    w.u32(name.length + 1);
    w.utf16(name);
    w.u16(0);
  });
  return w.done();
}

function rgbToHsb([r, g, b]: [number, number, number]): [number, number, number] {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d > 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
    if (h < 0) h += 1;
  }
  return [h, max === 0 ? 0 : d / max, max];
}

/** Procreate .swatches: a zip holding Swatches.json, colors in HSB from 0 to 1. */
export function buildProcreateSwatches(colors: string[], paletteName: string = 'Prizm palette'): Uint8Array {
  const swatches = cleanHexes(colors)
    .slice(0, 30) // a Procreate palette holds 30 swatches
    .map((hex) => {
      const [hue, saturation, brightness] = rgbToHsb(rgb01(hex));
      return { hue, saturation, brightness, alpha: 1, colorSpace: 0 };
    });
  const json = JSON.stringify([{ name: paletteName, swatches }]);
  return createZip([{ name: 'Swatches.json', content: json }]);
}

/** A one-page PDF swatch sheet: a tile per color with its hex and RGB values. */
export function buildPdfSwatches(colors: string[], title: string = 'Prizm palette'): Uint8Array {
  const clean = cleanHexes(colors);
  const pageW = 612;
  const pageH = 792;
  const cols = 3;
  const tile = 160;
  const gapX = (pageW - cols * tile) / (cols + 1);
  const safe = (s: string) => s.replace(/[\\()]/g, (m) => `\\${m}`).replace(/[^\x20-\x7e]/g, '?');
  let ops = `BT /F1 20 Tf ${gapX.toFixed(1)} ${pageH - 64} Td (${safe(title)}) Tj ET\n`;
  clean.forEach((hex, i) => {
    const x = gapX + (i % cols) * (tile + gapX);
    const y = pageH - 110 - Math.floor(i / cols) * (tile + 64) - tile;
    const [r, g, b] = rgb01(hex);
    ops += `${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)} rg ${x.toFixed(1)} ${y} ${tile} ${tile} re f\n`;
    ops += `0.106 0.118 0.145 rg BT /F2 12 Tf ${x.toFixed(1)} ${y - 18} Td (${hex}) Tj ET\n`;
    ops += `BT /F2 10 Tf ${x.toFixed(1)} ${y - 33} Td (rgb ${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)}) Tj ET\n`;
  });
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>',
    `<< /Length ${ops.length} >>\nstream\n${ops}endstream`,
  ];
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => {
    out += `${String(o).padStart(10, '0')} 00000 n \n`;
  });
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
  return bytes;
}

/** Triggers a browser download of binary file bytes. */
export function downloadBytes(filename: string, bytes: Uint8Array, mime: string = 'application/octet-stream'): boolean {
  if (typeof document === 'undefined') return false;
  const url = URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: mime }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
