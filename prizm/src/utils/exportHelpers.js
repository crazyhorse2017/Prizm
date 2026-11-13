import { assignPaletteRoles, normalizeHex } from './colorMath.js';

export async function copyTextToClipboard(text) {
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

export function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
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

export function formatCssVariablesExport(colors, mode = 'semantic') {
  const clean = (Array.isArray(colors) ? colors : []).map((c) => normalizeHex(c)).filter(Boolean);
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

export function formatScssExport(colors, mode = 'semantic') {
  const clean = (Array.isArray(colors) ? colors : []).map((c) => normalizeHex(c)).filter(Boolean);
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

export function formatTailwindThemeExport(colors) {
  const clean = (Array.isArray(colors) ? colors : []).map((c) => normalizeHex(c)).filter(Boolean);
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

export function formatTxtExport(colors) {
  return (Array.isArray(colors) ? colors : [])
    .map((c) => normalizeHex(c))
    .filter(Boolean)
    .join('\n');
}
