import type { CatalogColorEntry, OklchColor, SavedColorItem } from '../types/prizm';
import { describeColor, hexToHsl, hexToRgb, normalizeHex, rgbToOklch } from './colorMath';

export interface OklchClassification {
  oklch: OklchColor;
  chromaTier: 'Neutral' | 'Muted' | 'Balanced' | 'Vibrant';
  temperature: 'Warm' | 'Cool' | 'Neutral';
  lightnessTier: 'Light' | 'Midtone' | 'Deep';
  tags: string[];
}

export const OKLCH_ATTRIBUTE_FILTERS = [
  'All',
  'Saved',
  'Vibrant',
  'Balanced',
  'Muted',
  'Neutral',
  'Warm',
  'Cool',
  'Light',
  'Midtone',
  'Deep',
  'Pastel',
  'Jewel',
  'Earthy',
] as const;

export type OklchAttributeFilter = (typeof OKLCH_ATTRIBUTE_FILTERS)[number];

/**
 * Classifies any HEX color in perceptual OKLCH space:
 * - L (0..100): Lightness tier (Light >= 76, Deep <= 36, else Midtone)
 * - C (0..0.37): Chroma tier (Neutral < 0.02, Muted < 0.085, Balanced < 0.135, Vibrant >= 0.135)
 * - h (0..360°): Perceptual temperature (Warm: red/orange/yellow/magenta-rose h < 125 || h >= 325; Cool: green/teal/cyan/blue/violet)
 * - Perceptual style modifiers: Pastel, Jewel, Earthy
 */
export function classifyColorOklch(hexInput: string): OklchClassification {
  const hex = normalizeHex(hexInput);
  const oklch = rgbToOklch(hexToRgb(hex));
  const { l, c, h } = oklch;

  let chromaTier: OklchClassification['chromaTier'] = 'Balanced';
  if (c < 0.02) chromaTier = 'Neutral';
  else if (c < 0.08) chromaTier = 'Muted';
  else if (c < 0.125) chromaTier = 'Balanced';
  else chromaTier = 'Vibrant';

  let temperature: OklchClassification['temperature'] = 'Neutral';
  if (c >= 0.02) {
    temperature = h < 125 || h >= 325 ? 'Warm' : 'Cool';
  }

  let lightnessTier: OklchClassification['lightnessTier'] = 'Midtone';
  if (l >= 76) lightnessTier = 'Light';
  else if (l <= 36) lightnessTier = 'Deep';

  const tags: string[] = [chromaTier];
  if (temperature !== 'Neutral') {
    tags.push(temperature);
  }
  tags.push(lightnessTier);

  if (l >= 75 && c >= 0.022 && c < 0.125) {
    tags.push('Pastel');
  }
  if (l >= 28 && l <= 56 && c >= 0.125) {
    tags.push('Jewel');
  }
  if (l >= 30 && l <= 68 && c >= 0.03 && c <= 0.12 && (h < 115 || h >= 340)) {
    tags.push('Earthy');
  }

  return {
    oklch,
    chromaTier,
    temperature,
    lightnessTier,
    tags: Array.from(new Set(tags)),
  };
}

export function buildCatalogEntryFromSaved(saved: SavedColorItem): CatalogColorEntry {
  const hex = normalizeHex(saved.hex);
  const info = describeColor(hex);
  const { h, s, l } = hexToHsl(hex);
  const classification = classifyColorOklch(hex);
  const tags = saved.tags && saved.tags.length > 0 ? saved.tags : classification.tags;

  return {
    name: saved.name?.trim() || `${info.adjective} (${hex})`,
    hex,
    family: saved.family || info.family,
    description: `${info.summary} Perceptual OKLCH(${classification.oklch.l}% ${classification.oklch.c} ${classification.oklch.h}°). Hue ${h}°, Saturation ${s}%, Lightness ${l}%.`,
    history: 'Custom user-saved pigment classified automatically in OKLCH perceptual space.',
    psychology: `Classified as ${tags.join(', ')} based on perceptual lightness, chroma energy, and hue angle.`,
    meaning: tags.join(', '),
    applications:
      classification.lightnessTier === 'Light'
        ? ['Canvas Surfaces', 'Soft Accents', 'Background Tints']
        : classification.lightnessTier === 'Deep'
          ? ['Typography', 'Dark Mode Surfaces', 'Structural Anchors']
          : ['Brand Accents', 'UI Components', 'Palette Harmonies'],
    tags,
    isSaved: true,
  };
}

export function mergeCatalogWithSaved(
  baseCatalog: CatalogColorEntry[],
  savedColors: SavedColorItem[]
): CatalogColorEntry[] {
  const savedHexSet = new Set(savedColors.map((c) => normalizeHex(c.hex)));
  const baseHexSet = new Set(baseCatalog.map((c) => normalizeHex(c.hex)));

  const customSavedEntries: CatalogColorEntry[] = [];
  for (const s of savedColors) {
    const norm = normalizeHex(s.hex);
    if (!baseHexSet.has(norm)) {
      customSavedEntries.push(buildCatalogEntryFromSaved(s));
    }
  }

  const enrichedBase = baseCatalog.map((entry) => {
    const norm = normalizeHex(entry.hex);
    const classification = classifyColorOklch(norm);
    return {
      ...entry,
      tags: entry.tags && entry.tags.length > 0 ? entry.tags : classification.tags,
      isSaved: savedHexSet.has(norm),
    };
  });

  return [...customSavedEntries, ...enrichedBase];
}

export function getCatalogAttributeFilters(entries: CatalogColorEntry[]): string[] {
  const base: string[] = [...OKLCH_ATTRIBUTE_FILTERS];
  const seen = new Set(base.map((t) => t.toLowerCase()));
  for (const entry of entries) {
    for (const tag of entry.tags ?? []) {
      const lower = tag.trim().toLowerCase();
      if (lower && !seen.has(lower)) {
        seen.add(lower);
        base.push(tag.trim());
      }
    }
  }
  return base;
}

export function filterCatalogEntries(
  entries: CatalogColorEntry[],
  options: {
    query: string;
    family: string;
    attribute: string;
  }
): CatalogColorEntry[] {
  const q = options.query.trim().toLowerCase();
  const fam = options.family;
  const attr = options.attribute;

  return entries.filter((item) => {
    if (fam !== 'All' && item.family !== fam) return false;
    const tags = item.tags ?? classifyColorOklch(item.hex).tags;

    if (attr === 'Saved') {
      if (!item.isSaved) return false;
    } else if (attr !== 'All') {
      if (!tags.some((t) => t.toLowerCase() === attr.toLowerCase())) return false;
    }

    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.hex.toLowerCase().includes(q) ||
      item.family.toLowerCase().includes(q) ||
      (q === 'saved' && Boolean(item.isSaved)) ||
      tags.some((t) => t.toLowerCase().includes(q))
    );
  });
}
