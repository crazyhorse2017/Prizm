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

/** The palette's own colors (no roles) with display names: the given ones, else "Color N". */
function swatchList(colors: string[], names: string[] = []): NamedColor[] {
  return cleanHexes(colors).map((hex, i) => ({ hex, name: names[i] || `Color ${i + 1}` }));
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

/** A swatch sheet as SVG: the palette's name, then a tile per color with its name and hex under it. */
export function formatSvgSwatches(colors: string[], names: string[] = [], title: string = 'Prizm palette'): string {
  const list = swatchList(colors, names);
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const tile = 160;
  const gap = 16;
  const head = 64;
  const width = Math.max(1, list.length) * (tile + gap) + gap;
  const height = head + tile + 84;
  const tiles = list
    .map((c, i) => {
      const x = gap + i * (tile + gap);
      return (
        `  <rect x="${x}" y="${head}" width="${tile}" height="${tile}" fill="${c.hex}" stroke="#00000018"/>\n` +
        `  <text x="${x}" y="${head + tile + 24}" font-family="system-ui, sans-serif" font-size="15" font-weight="600" fill="#14161A">${esc(c.name)}</text>\n` +
        `  <text x="${x}" y="${head + tile + 46}" font-family="ui-monospace, Menlo, monospace" font-size="14" fill="#5B5F66">${c.hex}</text>\n` +
        `  <text x="${x}" y="${head + tile + 66}" font-family="ui-monospace, Menlo, monospace" font-size="12" fill="#5B5F66">rgb ${rgb01(c.hex).map((v) => Math.round(v * 255)).join(' ')}</text>`
      );
    })
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n  <rect width="100%" height="100%" fill="#FFFFFF"/>\n  <text x="${gap}" y="40" font-family="system-ui, sans-serif" font-size="24" font-weight="700" fill="#14161A">${esc(title)}</text>\n${tiles}\n</svg>\n`;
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
export function buildAseFile(colors: string[], names: string[] = []): Uint8Array {
  const list = swatchList(colors, names);
  const w = new ByteWriter();
  w.ascii('ASEF');
  w.u16(1);
  w.u16(0);
  w.u32(list.length);
  list.forEach((c) => {
    const name = c.name;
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
export function buildAcoFile(colors: string[], names: string[] = []): Uint8Array {
  const list = swatchList(colors, names);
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
    const name = c.name;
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
export function buildPdfSwatches(colors: string[], title: string = 'Prizm palette', names: string[] = []): Uint8Array {
  const list = swatchList(colors, names);
  const pageW = 612;
  const pageH = 792;
  const cols = 3;
  const tile = 160;
  const gapX = (pageW - cols * tile) / (cols + 1);
  const safe = (s: string) => s.replace(/[\\()]/g, (m) => `\\${m}`).replace(/[^\x20-\x7e]/g, '?');
  let ops = `BT /F1 20 Tf ${gapX.toFixed(1)} ${pageH - 64} Td (${safe(title)}) Tj ET\n`;
  list.forEach(({ hex, name }, i) => {
    const x = gapX + (i % cols) * (tile + gapX);
    const y = pageH - 110 - Math.floor(i / cols) * (tile + 80) - tile;
    const [r, g, b] = rgb01(hex);
    ops += `${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)} rg ${x.toFixed(1)} ${y} ${tile} ${tile} re f\n`;
    ops += `0.078 0.086 0.102 rg BT /F1 11 Tf ${x.toFixed(1)} ${y - 18} Td (${safe(name)}) Tj ET\n`;
    ops += `BT /F2 11 Tf ${x.toFixed(1)} ${y - 34} Td (${hex}) Tj ET\n`;
    ops += `BT /F2 9 Tf ${x.toFixed(1)} ${y - 48} Td (rgb ${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)}) Tj ET\n`;
  });
  ops += `0.36 0.37 0.40 rg BT /F2 9 Tf ${gapX.toFixed(1)} 36 Td (Made with Prizm - prizmstudios.app) Tj ET\n`;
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

// ---------------------------------------------------------------- platform tokens

const rgb255 = (hex: string): [number, number, number] => {
  const c = hexToRgb(hex) || { r: 0, g: 0, b: 0 };
  return [c.r, c.g, c.b];
};
const snake = (name: string) => name.replace(/-/g, '_');

/** Android res/values/colors.xml. */
export function formatAndroidColorsXml(colors: string[], mode: string = 'semantic'): string {
  const rows = namedColors(colors, mode).map((c) => `    <color name="prizm_${snake(c.name)}">${c.hex.toUpperCase()}</color>`);
  return ['<?xml version="1.0" encoding="utf-8"?>', '<resources>', ...rows, '</resources>'].join('\n');
}

/** A SwiftUI Color extension. */
export function formatSwiftUiColors(colors: string[], mode: string = 'semantic'): string {
  const rows = namedColors(colors, mode).map((c) => {
    const [r, g, b] = rgb01(c.hex).map((v) => v.toFixed(3));
    return `    static let prizm${camel(`-${c.name}`)} = Color(red: ${r}, green: ${g}, blue: ${b})`;
  });
  return ['import SwiftUI', '', 'extension Color {', ...rows, '}'].join('\n');
}

/** A Flutter class of Color constants. */
export function formatFlutterColors(colors: string[], mode: string = 'semantic'): string {
  const rows = namedColors(colors, mode).map(
    (c) => `  static const ${camel(c.name)} = Color(0xFF${c.hex.slice(1).toUpperCase()});`
  );
  return ["import 'package:flutter/painting.dart';", '', 'class PrizmColors {', '  PrizmColors._();', ...rows, '}'].join('\n');
}


export function formatCsvColors(colors: string[], mode: string = 'semantic'): string {
  return ['name,hex,r,g,b', ...namedColors(colors, mode).map((c) => [c.name, c.hex, ...rgb255(c.hex)].join(','))].join('\n');
}

export function formatPlainJson(colors: string[], mode: string = 'semantic'): string {
  const out: Record<string, string> = {};
  namedColors(colors, mode).forEach((c) => {
    out[c.name] = c.hex;
  });
  return JSON.stringify(out, null, 2);
}

// ---------------------------------------------------------------- more design-app palettes

const xmlEscape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const swatchName = (title: string, i: number) => `${title} ${i + 1}`;

/** GIMP palette (.gpl), also read by Inkscape, Krita and Aseprite. */
export function formatGimpPalette(colors: string[], title: string = 'Prizm palette', names: string[] = []): string {
  const rows = cleanHexes(colors).map((hex, i) => {
    const [r, g, b] = rgb255(hex);
    return `${String(r).padStart(3)} ${String(g).padStart(3)} ${String(b).padStart(3)}\t${(names[i] || swatchName(title, i))}`;
  });
  return ['GIMP Palette', `Name: ${title.replace(/\n/g, ' ')}`, 'Columns: 0', '#', ...rows].join('\n');
}

/** Paint.NET palette: one AARRGGBB value per line. */
export function formatPaintNetPalette(colors: string[], title: string = 'Prizm palette'): string {
  return [`; ${title.replace(/\n/g, ' ')}`, '; Made with Prizm', ...cleanHexes(colors).map((hex) => `FF${hex.slice(1).toUpperCase()}`)].join('\n');
}

/** JASC-PAL (Paint Shop Pro), read by Aseprite and most pixel-art tools. Windows line endings, as the format expects. */
export function formatJascPalette(colors: string[]): string {
  const clean = cleanHexes(colors);
  return ['JASC-PAL', '0100', String(clean.length), ...clean.map((hex) => rgb255(hex).join(' '))].join('\r\n') + '\r\n';
}

/** LibreOffice / OpenOffice color table (.soc). */
export function formatLibreOfficePalette(colors: string[], title: string = 'Prizm palette', names: string[] = []): string {
  const rows = cleanHexes(colors).map((hex, i) => `  <draw:color draw:name="${xmlEscape((names[i] || swatchName(title, i)))}" draw:color="${hex.toLowerCase()}"/>`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<ooo:color-table xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="http://www.w3.org/2000/svg" xmlns:ooo="http://openoffice.org/2004/office">',
    ...rows,
    '</ooo:color-table>',
  ].join('\n');
}


// ---------------------------------------------------------------- print and web sheets

/** An EPS swatch sheet for print shops and older vector apps. */
export function formatEpsSwatches(colors: string[], title: string = 'Prizm palette', names: string[] = []): string {
  const clean = cleanHexes(colors);
  const tile = 120;
  const gap = 12;
  const width = Math.max(1, clean.length) * (tile + gap) + gap;
  const height = tile + gap * 2 + 40;
  const ps = (s: string) => s.replace(/[\\()]/g, (m) => `\\${m}`);
  const body = clean.map((hex, i) => {
    const [r, g, b] = rgb01(hex).map((v) => v.toFixed(4));
    const x = gap + i * (tile + gap);
    const label = ps((names[i] || '').replace(/[^\x20-\x7e]/g, '?'));
    return `${r} ${g} ${b} setrgbcolor ${x} ${gap + 40} ${tile} ${tile} rectfill\n0.08 0.09 0.1 setrgbcolor /Helvetica-Bold findfont 10 scalefont setfont ${x} ${gap + 22} moveto (${label}) show\n/Courier-Bold findfont 10 scalefont setfont ${x} ${gap + 6} moveto (${hex.toUpperCase()}) show`;
  });
  return [
    '%!PS-Adobe-3.0 EPSF-3.0',
    `%%BoundingBox: 0 0 ${width} ${height}`,
    `%%Title: (${ps(title)})`,
    '%%Creator: Prizm',
    '%%EndComments',
    '/Courier-Bold findfont 11 scalefont setfont',
    ...body,
    'showpage',
    '%%EOF',
  ].join('\n');
}

/** A standalone HTML page of the palette. */
export function formatHtmlSwatchPage(colors: string[], title: string = 'Prizm palette', names: string[] = []): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const tiles = cleanHexes(colors)
    .map((hex, i) => `    <li><span style="background:${hex}"></span><b>${esc(names[i] || '')}</b><code>${hex.toUpperCase()}</code></li>`)
    .join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <style>
    body { margin: 0; padding: 40px; font-family: system-ui, sans-serif; color: #1a1c1f; background: #fff; }
    ul { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 16px; }
    span { display: block; aspect-ratio: 1; border: 1px solid rgb(0 0 0 / 0.08); }
    b { display: block; margin-top: 10px; font-size: 15px; }
    code { display: block; margin-top: 4px; color: #5b5f66; font: 600 14px ui-monospace, Menlo, Consolas, monospace; }
  </style>
</head>
<body>
  <h1>${esc(title)}</h1>
  <ul>
${tiles}
  </ul>
  <p>Made with <a href="https://prizmstudios.app">Prizm</a></p>
</body>
</html>`;
}

/** Jetpack Compose colors (Kotlin). */
export function formatComposeColors(colors: string[], mode: string = 'semantic'): string {
  const rows = namedColors(colors, mode).map(
    (c) => `val Prizm${camel(`-${c.name}`)} = Color(0xFF${c.hex.slice(1).toUpperCase()})`
  );
  return ['package com.example.theme', '', 'import androidx.compose.ui.graphics.Color', '', ...rows].join('\n');
}

/** CorelDRAW XML palette: RGB tints as 0 to 1 values. */
export function formatCorelPalette(colors: string[], title: string = 'Prizm palette', names: string[] = []): string {
  const rows = cleanHexes(colors).map((hex, i) => {
    const tints = rgb01(hex).map((v) => +v.toFixed(4)).join(',');
    return `      <color cs="RGB" tints="${tints}" name="${xmlEscape((names[i] || swatchName(title, i)))}"/>`;
  });
  return ['<?xml version="1.0"?>', `<palette name="${xmlEscape(title)}">`, '  <colors>', '    <page>', ...rows, '    </page>', '  </colors>', '</palette>'].join('\n');
}
