import { assignPaletteRoles, normalizeHex } from './colorMath.ts';

export async function copyTextToClipboard(text: unknown): Promise<boolean> {
  const val = String(text ?? '');
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(val);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document !== 'undefined') {
    const ta = document.createElement('textarea');
    ta.value = val;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      return true;
    } finally {
      document.body.removeChild(ta);
    }
  }
  return false;
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string = 'text/plain;charset=utf-8'
): boolean {
  if (typeof document === 'undefined') return false;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export function formatCssVariablesExport(colors: string[], mode: string = 'semantic'): string {
  const clean = (Array.isArray(colors) ? colors : []).map((c) => normalizeHex(c)).filter(Boolean) as string[];
  if (mode === 'numbered') {
    const lines = clean.map((c, idx) => `  --color-${idx + 1}: ${c};`);
    return `:root {\n${lines.join('\n')}\n}`;
  }
  const roles = assignPaletteRoles(clean);
  return [
    ':root {',
    `  --background: ${roles.background};`,
    `  --surface: ${roles.surface};`,
    `  --primary: ${roles.primary};`,
    `  --secondary: ${roles.secondary};`,
    `  --accent: ${roles.accent};`,
    `  --text: ${roles.text};`,
    '}',
  ].join('\n');
}

export function formatScssExport(colors: string[], mode: string = 'semantic'): string {
  const clean = (Array.isArray(colors) ? colors : []).map((c) => normalizeHex(c)).filter(Boolean) as string[];
  if (mode === 'numbered') {
    return clean.map((c, idx) => `$color-${idx + 1}: ${c};`).join('\n');
  }
  const roles = assignPaletteRoles(clean);
  return [
    `$background: ${roles.background};`,
    `$surface: ${roles.surface};`,
    `$primary: ${roles.primary};`,
    `$secondary: ${roles.secondary};`,
    `$accent: ${roles.accent};`,
    `$text: ${roles.text};`,
  ].join('\n');
}

export function formatTailwindThemeExport(colors: string[], mode: string = 'semantic'): string {
  const clean = (Array.isArray(colors) ? colors : []).map((c) => normalizeHex(c)).filter(Boolean) as string[];
  if (mode === 'numbered') {
    return ['@theme {', ...clean.map((c, idx) => `  --color-prizm-${idx + 1}: ${c};`), '}'].join('\n');
  }
  const roles = assignPaletteRoles(clean);
  return [
    '@theme {',
    `  --color-prizm-bg: ${roles.background};`,
    `  --color-prizm-surface: ${roles.surface};`,
    `  --color-prizm-primary: ${roles.primary};`,
    `  --color-prizm-secondary: ${roles.secondary};`,
    `  --color-prizm-accent: ${roles.accent};`,
    `  --color-prizm-text: ${roles.text};`,
    '}',
  ].join('\n');
}

export function formatTxtExport(colors: string[]): string {
  return (Array.isArray(colors) ? colors : [])
    .map((c) => normalizeHex(c))
    .filter(Boolean)
    .join('\n');
}

function sanitizeTokenSlug(input: unknown, fallback: string = 'prizm-palette'): string {
  const slug = String(input ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || fallback;
}

function sanitizeCommentText(input: unknown): string {
  return String(input ?? 'Palette').replace(/\*\//g, '* /');
}

function buildW3cTokenGroup(cleanColors: string[]): Record<string, any> {
  const group: Record<string, any> = {};
  cleanColors.forEach((hex, idx) => {
    group[`color-${idx + 1}`] = {
      $type: 'color',
      $value: hex,
      $description: `Color token ${idx + 1} (${hex})`,
    };
  });
  return group;
}

interface NormalizedPaletteEntry {
  name: string;
  slug: string;
  colors: string[];
}

function normalizePaletteList(palettes: any[]): NormalizedPaletteEntry[] {
  if (!Array.isArray(palettes)) return [];
  const seenSlugs = new Map<string, number>();
  const entries: NormalizedPaletteEntry[] = [];

  palettes.forEach((item, idx) => {
    const rawColors = Array.isArray(item) ? item : item?.colors;
    const colors = (Array.isArray(rawColors) ? rawColors : [])
      .map((c: string) => normalizeHex(c))
      .filter(Boolean) as string[];
    if (colors.length === 0) return;

    const rawName = (Array.isArray(item) ? null : item?.name || item?.title) || `Palette ${idx + 1}`;
    const baseSlug = sanitizeTokenSlug(rawName, `palette-${idx + 1}`);
    const count = (seenSlugs.get(baseSlug) || 0) + 1;
    seenSlugs.set(baseSlug, count);
    const slug = count === 1 ? baseSlug : `${baseSlug}-${count}`;

    entries.push({
      name: sanitizeCommentText(rawName),
      slug,
      colors,
    });
  });

  return entries;
}

/** Format a palette as W3C Design Tokens Community Group (DTCG) JSON. */
export function formatW3cTokensJson(colors: string[], name: string = 'prizm-palette', mode: string = 'numbered'): string {
  const clean = (Array.isArray(colors) ? colors : []).map((c) => normalizeHex(c)).filter(Boolean) as string[];
  const groupKey = sanitizeTokenSlug(name, 'prizm-palette');
  if (mode === 'semantic' && clean.length) {
    const roles = assignPaletteRoles(clean) as unknown as Record<string, string>;
    const group: Record<string, any> = {};
    ['background', 'surface', 'primary', 'secondary', 'accent', 'text'].forEach((role) => {
      group[role] = { $type: 'color', $value: roles[role], $description: `${role} (${roles[role]})` };
    });
    return JSON.stringify({ [groupKey]: group }, null, 2);
  }
  return JSON.stringify({ [groupKey]: buildW3cTokenGroup(clean) }, null, 2);
}

/** Format an array of saved palettes into scoped :root CSS custom properties. */
export function formatBatchLibraryCss(palettes: any[], mode: string = 'numbered'): string {
  const entries = normalizePaletteList(palettes);
  if (entries.length === 0) {
    return ':root {\n  /* No saved palettes */\n}';
  }

  const sections = entries.map((entry) => {
    const roles = assignPaletteRoles(entry.colors) as unknown as Record<string, string>;
    const vars =
      mode === 'semantic'
        ? ['background', 'surface', 'primary', 'secondary', 'accent', 'text'].map((role) => `  --${entry.slug}-${role}: ${roles[role]};`)
        : entry.colors.map((hex, idx) => `  --${entry.slug}-${idx + 1}: ${hex};`);
    return [`  /* ${entry.name} */`, ...vars].join('\n');
  });
  return `:root {\n${sections.join('\n\n')}\n}`;
}

/** The saved-palette library as separate files (for the Pro .zip bundle). */
export function formatBatchLibraryFiles(palettes: any[]): { css: string; scss: string; tailwind: string; json: string } {
  const entries = normalizePaletteList(palettes);
  const css = formatBatchLibraryCss(palettes);
  if (entries.length === 0) {
    return { css, scss: '// No saved palettes\n', tailwind: '@theme {\n}\n', json: '{}\n' };
  }
  const scss = entries
    .map((entry) => [`// ${entry.name}`, ...entry.colors.map((hex, idx) => `$${entry.slug}-${idx + 1}: ${hex};`)].join('\n'))
    .join('\n\n');
  const tailwindSections = entries.map((entry) =>
    [`  /* ${entry.name} */`, ...entry.colors.map((hex, idx) => `  --color-${entry.slug}-${idx + 1}: ${hex};`)].join('\n')
  );
  const w3c: Record<string, any> = {};
  entries.forEach((entry) => {
    w3c[entry.slug] = buildW3cTokenGroup(entry.colors);
  });
  return {
    css,
    scss: `${scss}\n`,
    tailwind: `@theme {\n${tailwindSections.join('\n\n')}\n}\n`,
    json: `${JSON.stringify(w3c, null, 2)}\n`,
  };
}

/** Format an array of saved palettes as a complete CSS, SCSS, Tailwind v4, and W3C JSON bundle. */
export function formatBatchLibraryBundle(palettes: any[]): string {
  const entries = normalizePaletteList(palettes);
  const cssSection = formatBatchLibraryCss(palettes);

  if (entries.length === 0) {
    return [
      '/* Prizm Batch Library Bundle (0 palettes) */',
      cssSection,
      '',
      '/* === SCSS Variables === */',
      '/* No saved palettes */',
      '',
      '/* === Tailwind v4 @theme === */',
      '@theme {',
      '}',
      '',
      '/* === W3C Design Tokens JSON === */',
      '{}',
    ].join('\n');
  }

  const scssSections = entries.map((entry) => {
    const vars = entry.colors.map((hex, idx) => `$${entry.slug}-${idx + 1}: ${hex};`);
    return [`// ${entry.name}`, ...vars].join('\n');
  });

  const tailwindSections = entries.map((entry) => {
    const vars = entry.colors.map((hex, idx) => `  --color-${entry.slug}-${idx + 1}: ${hex};`);
    return [`  /* ${entry.name} */`, ...vars].join('\n');
  });

  const w3cBundle: Record<string, any> = {};
  entries.forEach((entry) => {
    w3cBundle[entry.slug] = buildW3cTokenGroup(entry.colors);
  });

  return [
    `/* Prizm Batch Library Bundle (${entries.length} palettes) */`,
    '',
    '/* === CSS Custom Properties === */',
    cssSection,
    '',
    '/* === SCSS Variables === */',
    scssSections.join('\n\n'),
    '',
    '/* === Tailwind v4 @theme === */',
    `@theme {\n${tailwindSections.join('\n\n')}\n}`,
    '',
    '/* === W3C Design Tokens JSON === */',
    JSON.stringify(w3cBundle, null, 2),
  ].join('\n');
}
