import {
  formatCssVariablesExport,
  formatScssExport,
  formatTailwindThemeExport,
  formatTxtExport,
  formatW3cTokensJson,
} from './exportHelpers.ts';
import {
  buildAcoFile,
  buildAseFile,
  buildPdfSwatches,
  buildProcreateSwatches,
  formatCssInJsExport,
  formatCssModulesExport,
  formatLessExport,
  formatSketchPalette,
  formatStyleDictionaryJson,
  formatStylusExport,
  formatSvgSwatches,
  formatTailwindV3Config,
  formatTokensStudioJson,
  formatAndroidColorsXml,
  formatCsvColors,
  formatEpsSwatches,
  formatFlutterColors,
  formatGimpPalette,
  formatHtmlSwatchPage,
  formatJascPalette,
  formatLibreOfficePalette,
  formatPaintNetPalette,
  formatPlainJson,
  formatSwiftUiColors,
  formatComposeColors,
  formatCorelPalette,
} from './paletteFormats.ts';
import type { ZipEntry } from './zipWriter.ts';
import { buildPostImage, buildStoryImage, buildSwatchImage, labelColors } from './paletteImages.ts';
import { buildDesktopWallpaper, buildPhoneWallpaper } from './gradientExport.ts';

/*
 * Every format a palette can be exported in, for the saved library's .zip bundle. Ids match the
 * export ids in plans.ts. Each palette in the library gets its own folder with one file per chosen
 * format.
 */

export type BundleGroup = 'Images and print' | 'Code' | 'Design tokens' | 'Design apps';

export type BundleFormat = {
  id: string;
  label: string;
  group: BundleGroup;
  /** File name inside the palette's folder. */
  file: string;
  /** `mode` names code tokens by role or number; `names` are catalog names for images and app palettes. */
  build: (colors: string[], name: string, mode: string, names: string[]) => string | Uint8Array;
};

export const DEFAULT_BUNDLE_FORMATS: readonly string[] = ['css', 'tailwind', 'png', 'pdf'];

export const BUNDLE_FORMATS: readonly BundleFormat[] = [
  { id: 'png', label: 'PNG image', group: 'Images and print', file: 'swatches.png', build: (c, n, m, names) => buildSwatchImage(c, n) },
  { id: 'svg', label: 'SVG swatch sheet', group: 'Images and print', file: 'swatches.svg', build: (c, n, m, names) => formatSvgSwatches(c, names, n) },
  { id: 'pdf', label: 'PDF swatch sheet', group: 'Images and print', file: 'swatches.pdf', build: (c, n, m, names) => buildPdfSwatches(c, n, names) },
  { id: 'eps', label: 'EPS for print', group: 'Images and print', file: 'swatches.eps', build: (c, n, m, names) => formatEpsSwatches(c, n, names) },
  { id: 'html', label: 'HTML swatch page', group: 'Images and print', file: 'swatches.html', build: (c, n, m, names) => formatHtmlSwatchPage(c, n, names) },
  { id: 'social', label: 'Instagram post (1080×1350)', group: 'Images and print', file: 'post.png', build: (c, n) => buildPostImage(c, n) },
  { id: 'story', label: 'Instagram story (1080×1920)', group: 'Images and print', file: 'story.png', build: (c, n) => buildStoryImage(c, n) },
  { id: 'wallpaper', label: 'Phone wallpaper', group: 'Images and print', file: 'wallpaper-phone.png', build: (c) => buildPhoneWallpaper(c) },
  { id: 'desktop', label: 'Desktop wallpaper (2560×1440)', group: 'Images and print', file: 'wallpaper-desktop.png', build: (c) => buildDesktopWallpaper(c) },
  { id: 'css', label: 'CSS', group: 'Code', file: 'variables.css', build: (c, n, m) => formatCssVariablesExport(c, m) },
  { id: 'scss', label: 'SCSS', group: 'Code', file: 'variables.scss', build: (c, n, m) => formatScssExport(c, m) },
  { id: 'less', label: 'Less', group: 'Code', file: 'variables.less', build: (c, n, m) => formatLessExport(c, m) },
  { id: 'stylus', label: 'Stylus', group: 'Code', file: 'variables.styl', build: (c, n, m) => formatStylusExport(c, m) },
  { id: 'tailwind', label: 'Tailwind v4', group: 'Code', file: 'tailwind-theme.css', build: (c, n, m) => formatTailwindThemeExport(c, m) },
  { id: 'tailwind3', label: 'Tailwind v3', group: 'Code', file: 'tailwind.config.js', build: (c, n, m) => formatTailwindV3Config(c, m) },
  { id: 'cssinjs', label: 'CSS-in-JS', group: 'Code', file: 'theme.js', build: (c, n, m) => formatCssInJsExport(c, m) },
  { id: 'cssmodules', label: 'CSS Modules (PostCSS)', group: 'Code', file: 'colors.module.css', build: (c, n, m) => formatCssModulesExport(c, m) },
  { id: 'txt', label: 'Plain text', group: 'Code', file: 'colors.txt', build: (c) => formatTxtExport(c) },
  { id: 'json', label: 'W3C design tokens', group: 'Design tokens', file: 'tokens.json', build: (c, n, m) => formatW3cTokensJson(c, n, m) },
  { id: 'styledictionary', label: 'Style Dictionary', group: 'Design tokens', file: 'style-dictionary.json', build: (c, n, m) => formatStyleDictionaryJson(c, m) },
  { id: 'tokensstudio', label: 'Figma (Tokens Studio)', group: 'Design tokens', file: 'tokens-studio.json', build: (c, n, m) => formatTokensStudioJson(c, m) },
  { id: 'plainjson', label: 'Plain JSON', group: 'Design tokens', file: 'colors.json', build: (c, n, m) => formatPlainJson(c, m) },
  { id: 'csv', label: 'CSV', group: 'Design tokens', file: 'colors.csv', build: (c, n, m) => formatCsvColors(c, m) },
  { id: 'android', label: 'Android (colors.xml)', group: 'Design tokens', file: 'colors.xml', build: (c, n, m) => formatAndroidColorsXml(c, m) },
  { id: 'compose', label: 'Jetpack Compose', group: 'Design tokens', file: 'PrizmColors.kt', build: (c, n, m) => formatComposeColors(c, m) },
  { id: 'swiftui', label: 'iOS (SwiftUI)', group: 'Design tokens', file: 'PrizmColors.swift', build: (c, n, m) => formatSwiftUiColors(c, m) },
  { id: 'flutter', label: 'Flutter', group: 'Design tokens', file: 'prizm_colors.dart', build: (c, n, m) => formatFlutterColors(c, m) },
  { id: 'ase', label: 'Adobe (.ase)', group: 'Design apps', file: 'adobe.ase', build: (c, n, m, names) => buildAseFile(c, names) },
  { id: 'aco', label: 'Photoshop (.aco)', group: 'Design apps', file: 'photoshop.aco', build: (c, n, m, names) => buildAcoFile(c, names) },
  { id: 'sketch', label: 'Sketch (.sketchpalette)', group: 'Design apps', file: 'sketch.sketchpalette', build: (c) => formatSketchPalette(c) },
  { id: 'procreate', label: 'Procreate (.swatches)', group: 'Design apps', file: 'procreate.swatches', build: (c, n) => buildProcreateSwatches(c, n) },
  { id: 'gpl', label: 'GIMP, Inkscape, Krita (.gpl)', group: 'Design apps', file: 'gimp.gpl', build: (c, n, m, names) => formatGimpPalette(c, n, names) },
  { id: 'paintnet', label: 'Paint.NET (.txt)', group: 'Design apps', file: 'paintnet.txt', build: (c, n) => formatPaintNetPalette(c, n) },
  { id: 'jascpal', label: 'Paint Shop Pro, Aseprite (.pal)', group: 'Design apps', file: 'jasc.pal', build: (c) => formatJascPalette(c) },
  { id: 'soc', label: 'LibreOffice (.soc)', group: 'Design apps', file: 'libreoffice.soc', build: (c, n, m, names) => formatLibreOfficePalette(c, n, names) },
  { id: 'corel', label: 'CorelDRAW (.xml)', group: 'Design apps', file: 'coreldraw.xml', build: (c, n, m, names) => formatCorelPalette(c, n, names) },
];

const KNOWN = new Set(BUNDLE_FORMATS.map((f) => f.id));

/** Keeps only known ids, in the list's order; falls back to the defaults when none are left. */
export function cleanBundleFormats(ids: unknown): string[] {
  const wanted = new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string' && KNOWN.has(id)) : []);
  const kept = BUNDLE_FORMATS.filter((f) => wanted.has(f.id)).map((f) => f.id);
  return kept.length ? kept : [...DEFAULT_BUNDLE_FORMATS];
}

type LibraryPalette = { name: string; colors: string[] };

const slugify = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'palette';

/** The library .zip's files: a folder per palette holding each chosen format, plus a README. */
export function buildLibraryBundle(palettes: LibraryPalette[], formatIds: string[], mode: string = 'semantic'): ZipEntry[] {
  const chosen = BUNDLE_FORMATS.filter((f) => formatIds.includes(f.id));
  const seen = new Map<string, number>();
  const entries: ZipEntry[] = [];
  const index: string[] = [];
  palettes.forEach((p) => {
    const base = slugify(p.name);
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    const folder = n === 1 ? base : `${base}-${n}`;
    const names = labelColors(p.colors).map((c) => c.name);
    index.push(`- ${folder}/: ${p.name} (${p.colors.map((c, i) => `${names[i]} ${c}`).join(', ')})`);
    chosen.forEach((f) => {
      const out = f.build(p.colors, p.name, mode, names);
      entries.push({ name: `prizm-library/${folder}/${folder}-${f.file}`, content: typeof out === 'string' ? `${out.replace(/\n+$/, '')}\n` : out });
    });
  });
  entries.push({
    name: 'prizm-library/README.md',
    content: [
      '# Prizm palette library',
      '',
      `${palettes.length} palette${palettes.length === 1 ? '' : 's'}, each in its own folder:`,
      '',
      ...index,
      '',
      `Code files name colors ${mode === 'numbered' ? 'by number (color-1, color-2, ...)' : 'by role (background, surface, primary, ...)'}. Images and app palettes use the nearest Prizm catalog name for each color.`,
      '',
      '| File | Format |',
      '| --- | --- |',
      ...chosen.map((f) => `| ${f.file} | ${f.label} |`),
      '',
      'Made with Prizm: https://prizmstudios.app',
      '',
    ].join('\n'),
  });
  return entries;
}
