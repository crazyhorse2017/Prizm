import {
  adjustContrastColor,
  assignPaletteRoles,
  buildGradientCss,
  contrastRatio,
  describeColor,
  generateQuickCreatePalette,
  getAllColorFormats,
  hexToRgb,
  hslToRgb,
  interpolateGradientColor,
  normalizeHex,
  oklabDistance,
  oklchToRgb,
  recommendedTextColor,
  relativeLuminance,
  rgbToHex,
  rgbToHsl,
  rgbToLab,
  rgbToOklab,
  rgbToOklch,
  simulateColorblindness,
  wcagLevel,
} from './colorMath.ts';
import {
  formatCssVariablesExport,
  formatScssExport,
  formatTailwindThemeExport,
  formatW3cTokensJson,
} from './exportHelpers.ts';
import { COLOR_CATALOG, findSimilarColors } from '../data/colorCatalog.ts';
import { canUseExportFormat } from './plans.ts';

export interface BaseSuggestionItem {
  title: string;
  mode: string;
  colors: string[];
  rationale: string;
  wcagNote: string;
}

export interface BaseSuggestionResult {
  baseHex: string;
  baseDescription: string;
  suggestions: BaseSuggestionItem[];
}

export interface MoodSynthesisResult {
  prompt: string;
  themeName: string;
  colors: string[];
  roles: string[];
  rationale: string;
}

export type ConversionFormat = 'hex' | 'rgb' | 'hsl' | 'hwb' | 'cmyk' | 'oklch';

export interface AssistantReply {
  mode?: string;
  reply: string;
  swatches?: string[];
  cssSnippet?: string | null;
  proLockedFormat?: string | null;
  proOutputRequested?: boolean;
  creditCost?: number;
  suggestedFollowUps?: string[];
  aiEngine?: 'gemini' | 'workers-ai' | 'prizm-core';
}

export interface ApcaContrastResult {
  lc: number;
  absLc: number;
  minFontSummary: string;
}

/**
 * Compute APCA (WCAG 3.0 candidate) perceptual contrast Lc and minimum font-size guidance.
 */
export function computeApcaContrast(textHex: unknown, bgHex: unknown): ApcaContrastResult {
  const txtRgb = hexToRgb(normalizeHex(textHex) || '#FFFFFF') || { r: 255, g: 255, b: 255 };
  const bgRgb = hexToRgb(normalizeHex(bgHex) || '#0B0F19') || { r: 11, g: 15, b: 25 };

  const screenLum = ({ r, g, b }: { r: number; g: number; b: number }): number => {
    const y =
      0.2126729 * Math.pow(clamp(r, 0, 255) / 255, 2.4) +
      0.7151522 * Math.pow(clamp(g, 0, 255) / 255, 2.4) +
      0.072175 * Math.pow(clamp(b, 0, 255) / 255, 2.4);
    return y < 0.022 ? y + Math.pow(0.022 - y, 1.414) : y;
  };

  const yTxt = screenLum(txtRgb);
  const yBg = screenLum(bgRgb);

  let lc = 0;
  if (Math.abs(yBg - yTxt) >= 0.0005) {
    if (yBg > yTxt) {
      const sapc = (Math.pow(yBg, 0.56) - Math.pow(yTxt, 0.57)) * 1.14;
      lc = sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
    } else {
      const sapc = (Math.pow(yBg, 0.65) - Math.pow(yTxt, 0.62)) * 1.14;
      lc = sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
    }
  }

  const roundedLc = Number(lc.toFixed(1));
  const absLc = Number(Math.abs(roundedLc).toFixed(1));
  const minFontSummary =
    absLc >= 90
      ? '12px+ body text'
      : absLc >= 75
        ? '14px–16px body text'
        : absLc >= 60
          ? '18px regular or 14px bold text'
          : absLc >= 45
            ? '24px+ headlines & large UI'
            : 'decorative / non-text only';

  return { lc: roundedLc, absLc, minFontSummary };
}

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
const mod360 = (d: number): number => ((d % 360) + 360) % 360;

const DEFAULT_STUDIO_PALETTE = ['#43D6C5', '#2FAFA3', '#0D3B3D', '#071F22', '#E8FFFB'];
const CVD_MODES = ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'];
const CVD_COLLISION_DELTA_E = 14;
const CUD_SAFE_HUES = [205, 42, 175, 225, 315, 25, 55, 190, 260, 340];

const OKLCH_SCALE_SPEC = [
  { step: 50, l: 97, chromaScale: 0.18 },
  { step: 100, l: 93, chromaScale: 0.32 },
  { step: 200, l: 86, chromaScale: 0.54 },
  { step: 300, l: 77, chromaScale: 0.76 },
  { step: 400, l: 67, chromaScale: 0.94 },
  { step: 500, l: 58, chromaScale: 1.0 },
  { step: 600, l: 49, chromaScale: 0.96 },
  { step: 700, l: 40, chromaScale: 0.88 },
  { step: 800, l: 32, chromaScale: 0.76 },
  { step: 900, l: 26, chromaScale: 0.62 },
  { step: 950, l: 21, chromaScale: 0.48 },
];

export function suggestHarmoniesForBase(baseInput: unknown): any {
  const baseHex = normalizeHex(baseInput) || '#8B75C9';
  const baseHsl = rgbToHsl(hexToRgb(baseHex));

  const compSet = generateQuickCreatePalette(baseHex, 'complementary');
  const anaSet = generateQuickCreatePalette(baseHex, 'analogous');
  const triSet = generateQuickCreatePalette(baseHex, 'triadic');

  const analyzeSet = (title: string, mode: string, colors: string[], rationale: string): BaseSuggestionItem => {
    const darkOrLight = colors.reduce(
      (best, hex) => Math.max(best, contrastRatio(hex, '#0B0F19'), contrastRatio(hex, '#FFFFFF')),
      1
    );
    const pairScore = contrastRatio(colors[0], colors[colors.length - 1]);
    return {
      title,
      mode,
      colors,
      rationale,
      wcagNote: `Peak anchor contrast ${darkOrLight.toFixed(2)}:1 (${wcagLevel(darkOrLight)}); end-swatch spread ${pairScore.toFixed(2)}:1.`,
    };
  };

  return {
    baseHex,
    baseDescription: describeColor(baseHex).summary,
    suggestions: [
      analyzeSet(
        'Balanced Complementary Pair',
        'complementary',
        compSet,
        `Pairs ${baseHex} (${baseHsl.h}°) with its 180° opposite plus tonal tints and deep anchors for readable CTAs.`
      ),
      analyzeSet(
        'Cohesive Analogous Flow',
        'analogous',
        anaSet,
        `Sweeps ±40° around ${baseHsl.h}° for smooth card hierarchies, soft borders, and harmonious gradients.`
      ),
      analyzeSet(
        'Expressive Triadic Triad',
        'triadic',
        triSet,
        `Separates focal accents across three 120° hues so badges, charts, and primary actions remain distinct.`
      ),
    ],
  };
}

const MOOD_PROFILES = [
  {
    keywords: ['calm', 'coastal', 'dusk', 'serene', 'chill', 'mist', 'nordic', 'peaceful', 'quiet', 'ocean', 'sea', 'rain'],
    label: 'Coastal Dusk Calm',
    baseHue: 204,
    hueSpread: 26,
    sat: 42,
    rationale: 'Cool ocean slates, misty seafoam, and a soft amber horizon soften visual tension and create steady readability.',
  },
  {
    keywords: ['retro', '70s', 'vintage', 'groovy', 'disco', 'Warm', 'analog', 'vinyl', 'mustard', 'terracotta', 'autumn'],
    label: 'Warm Analog Retro',
    baseHue: 32,
    hueSpread: 34,
    sat: 68,
    rationale: 'Burnt ochre, olive avocado, terracotta orange, and warm cream recall crisp 1970s editorial print pigments.',
  },
  {
    keywords: ['energetic', 'vibrant', 'neon', 'cyber', 'arcade', 'tokyo', 'electric', 'bold', 'pop', 'futuristic'],
    label: 'Kinetic Neon Pulse',
    baseHue: 274,
    hueSpread: 55,
    sat: 86,
    rationale: 'High-chroma ultraviolet anchors paired with laser cyan and coral punch cut cleanly against deep midnight surfaces.',
  },
  {
    keywords: ['botanical', 'forest', 'nature', 'earth', 'sage', 'garden', 'moss', 'tea', 'matcha', 'spring', 'leaf'],
    label: 'Botanical Canopy',
    baseHue: 144,
    hueSpread: 28,
    sat: 46,
    rationale: 'Chlorophyll sage, deep spruce, and raw linen stone mirror shaded woodland textures.',
  },
  {
    keywords: ['luxury', 'editorial', 'fashion', 'minimal', 'monochrome', 'elegant', 'noir', 'gold', 'brass'],
    label: 'Editorial Noir & Brass',
    baseHue: 42,
    hueSpread: 18,
    sat: 48,
    rationale: 'Deep charcoal obsidian anchors brushed antique gold highlights and alabaster typography.',
  },
  {
    keywords: ['sunset', 'warmth', 'desert', 'peach', 'coral', 'bakery', 'cozy', 'amber'],
    label: 'Terracotta Sunset',
    baseHue: 16,
    hueSpread: 24,
    sat: 64,
    rationale: 'Baked terracotta, apricot glow, and deep roasted espresso wrap the interface in tactile warmth.',
  },
];

const NAMED_COLOR_MAP: Record<string, { hex: string; label: string }> = {
  white: { hex: '#FFFFFF', label: 'White' },
  black: { hex: '#000000', label: 'Black' },
  red: { hex: '#FF0000', label: 'Red' },
  green: { hex: '#008000', label: 'Green' },
  blue: { hex: '#0000FF', label: 'Blue' },
  yellow: { hex: '#FFFF00', label: 'Yellow' },
  orange: { hex: '#FFA500', label: 'Orange' },
  purple: { hex: '#800080', label: 'Purple' },
  pink: { hex: '#FFC0CB', label: 'Pink' },
  cyan: { hex: '#00FFFF', label: 'Cyan' },
  magenta: { hex: '#FF00FF', label: 'Magenta' },
  teal: { hex: '#008080', label: 'Teal' },
  indigo: { hex: '#4B0082', label: 'Indigo' },
  navy: { hex: '#000080', label: 'Navy' },
  coral: { hex: '#FF7F50', label: 'Coral' },
  gold: { hex: '#FFD700', label: 'Gold' },
  silver: { hex: '#C0C0C0', label: 'Silver' },
  gray: { hex: '#808080', label: 'Gray' },
  grey: { hex: '#808080', label: 'Grey' },
  ivory: { hex: '#FFFFF0', label: 'Ivory' },
  beige: { hex: '#F5F5DC', label: 'Beige' },
  lavender: { hex: '#E6E6FA', label: 'Lavender' },
  violet: { hex: '#8B5CF6', label: 'Violet' },
  emerald: { hex: '#10B981', label: 'Emerald' },
  amber: { hex: '#F59E0B', label: 'Amber' },
  rose: { hex: '#F43F5E', label: 'Rose' },
  slate: { hex: '#64748B', label: 'Slate' },
  crimson: { hex: '#DC143C', label: 'Crimson' },
  turquoise: { hex: '#40E0D0', label: 'Turquoise' },
};

const NAMED_COLOR_REGEX = new RegExp(
  `(?<![a-zA-Z-])(${Object.keys(NAMED_COLOR_MAP).join('|')})(?![a-zA-Z-])`,
  'gi'
);

const AMBIGUOUS_SINGLE_WORD_CATALOG_NAMES = new Set([
  'calm', 'coastal', 'dusk', 'retro', 'vintage', 'neon', 'cyber', 'botanical',
  'forest', 'nature', 'earth', 'luxury', 'editorial', 'minimal', 'monochrome',
  'noir', 'sunset', 'desert', 'cozy', 'warm', 'cool', 'dark', 'light', 'clean',
  'modern', 'soft', 'bright', 'deep', 'pale', 'vivid', 'muted', 'pastel', 'space',
  'card', 'cards', 'button', 'buttons', 'surface', 'background', 'theme', 'mode',
  'text', 'ink', 'shadow', 'border', 'glass', 'snow', 'bone', 'ash', 'smoke',
  'mist', 'storm', 'cloud', 'night', 'day', 'dawn', 'flame', 'stone', 'sand',
  'ocean', 'sea', 'sky', 'sun', 'moon', 'star', 'iron', 'steel', 'brass', 'linen',
  'cream', 'charcoal', 'obsidian', 'espresso', 'coffee', 'tea', 'milk', 'honey',
  'wine', 'rust', 'copper', 'bronze', 'chrome', 'pearl', 'ice', 'frost', 'moss',
  'sage', 'fern', 'pine', 'spruce', 'olive', 'mint', 'peach', 'apricot', 'plum',
  'berry', 'cherry', 'lemon', 'lime', 'melon', 'grape', 'fig', 'clay', 'brick',
  'ochre', 'terracotta', 'mustard', 'avocado', 'wheat', 'tan', 'khaki', 'denim',
]);

let cachedExtendedColorLookup: {
  map: Record<string, { hex: string; label: string }>;
  regex: RegExp;
} | null = null;

function getExtendedNamedColorLookup(): {
  map: Record<string, { hex: string; label: string }>;
  regex: RegExp;
} {
  if (cachedExtendedColorLookup) return cachedExtendedColorLookup;
  const map: Record<string, { hex: string; label: string }> = {
    'cerulean frost': { hex: '#6D9BC3', label: 'Cerulean Frost' },
    'prizm orchid': { hex: '#8B75C9', label: 'Prizm Orchid' },
  };
  for (const item of COLOR_CATALOG) {
    const key = String(item.name || '').trim().toLowerCase();
    if (!key || key.length < 3) continue;
    if (!key.includes(' ') && AMBIGUOUS_SINGLE_WORD_CATALOG_NAMES.has(key) && !(key in NAMED_COLOR_MAP)) {
      continue;
    }
    const norm = normalizeHex(item.hex);
    if (norm && !map[key]) {
      map[key] = { hex: norm, label: item.name };
    }
  }
  for (const [key, val] of Object.entries(NAMED_COLOR_MAP)) {
    map[key] = val;
  }
  const escapedKeys = Object.keys(map)
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(?<![a-zA-Z-])(${escapedKeys.join('|')})(?![a-zA-Z-])`, 'gi');
  cachedExtendedColorLookup = { map, regex };
  return cachedExtendedColorLookup;
}

interface PromptColorMatch {
  hex: string;
  label: string | null;
}

function extractHexes(text: unknown): string[] {
  if (typeof text !== 'string') return [];
  const matches = text.match(/#[0-9a-fA-F]{3,6}\b/g) || [];
  return [...new Set(matches.map((m) => normalizeHex(m)).filter(Boolean) as string[])];
}

function extractPromptColorMatches(prompt: unknown, includeExtendedCatalog: boolean = true): PromptColorMatch[] {
  if (typeof prompt !== 'string') return [];
  const text = prompt.trim();
  if (!text) return [];

  const explicitMatches: { index: number; hex: string }[] = [];
  let remaining = text;

  // 1a. Explicit #RGB / #RRGGBB hex codes
  remaining = remaining.replace(/#[0-9a-fA-F]{3,6}\b/g, (raw, offset: number) => {
    const hex = normalizeHex(raw);
    if (hex) explicitMatches.push({ index: offset, hex });
    return ' '.repeat(raw.length);
  });

  // 1b. Explicit rgb(r, g, b) values
  remaining = remaining.replace(
    /\brgb\s*\(\s*(-?\d{1,3})\s*[,\s]\s*(-?\d{1,3})\s*[,\s]\s*(-?\d{1,3})\s*\)/gi,
    (raw, rStr: string, gStr: string, bStr: string, offset: number) => {
      const r = Number(rStr);
      const g = Number(gStr);
      const b = Number(bStr);
      if (
        Number.isInteger(r) &&
        Number.isInteger(g) &&
        Number.isInteger(b) &&
        r >= 0 &&
        r <= 255 &&
        g >= 0 &&
        g <= 255 &&
        b >= 0 &&
        b <= 255
      ) {
        explicitMatches.push({ index: offset, hex: rgbToHex({ r, g, b }) });
      }
      return ' '.repeat(raw.length);
    }
  );

  // 1c. Explicit hsl(h, s%, l%) values
  remaining = remaining.replace(
    /\bhsl\s*\(\s*(-?\d+(?:\.\d+)?)\s*(?:deg)?\s*[,\s]\s*(-?\d+(?:\.\d+)?)%\s*[,\s]\s*(-?\d+(?:\.\d+)?)%\s*\)/gi,
    (raw, hStr: string, sStr: string, lStr: string, offset: number) => {
      const h = Number(hStr);
      const s = Number(sStr);
      const l = Number(lStr);
      if (
        Number.isFinite(h) &&
        Number.isFinite(s) &&
        Number.isFinite(l) &&
        h >= 0 &&
        h <= 360 &&
        s >= 0 &&
        s <= 100 &&
        l >= 0 &&
        l <= 100
      ) {
        explicitMatches.push({
          index: offset,
          hex: rgbToHex(hslToRgb({ h: Math.round(h), s: Math.round(s), l: Math.round(l) })),
        });
      }
      return ' '.repeat(raw.length);
    }
  );

  explicitMatches.sort((a, b) => a.index - b.index);

  // 2. Scrub UI design phrases before scanning named CSS/Prizm colors
  const scrubbedForNames = remaining
    .replace(/\b(?:dark|light)\s+(?:mode|theme|ui|ink|text|background|bg|surface|cards?)\b/gi, ' ')
    .replace(/\bwhite\s+(?:space|background|bg|surface|cards?|theme|mode|label)\b/gi, ' ')
    .replace(/\bblack\s+(?:box|friday|background|bg|surface|cards?|theme|mode|ink)\b/gi, ' ');

  const results: PromptColorMatch[] = [];
  const seen = new Set<string>();

  for (const item of explicitMatches) {
    if (!seen.has(item.hex)) {
      seen.add(item.hex);
      results.push({ hex: item.hex, label: null });
    }
  }

  const activeLookup = includeExtendedCatalog
    ? getExtendedNamedColorLookup()
    : { map: NAMED_COLOR_MAP, regex: NAMED_COLOR_REGEX };

  for (const match of scrubbedForNames.matchAll(activeLookup.regex)) {
    const key = match[1].toLowerCase();
    const entry = activeLookup.map[key];
    if (!entry) continue;
    const existing = results.find((r) => r.hex === entry.hex);
    if (existing) {
      if (!existing.label) existing.label = entry.label;
      continue;
    }
    seen.add(entry.hex);
    results.push({ hex: entry.hex, label: entry.label });
  }

  return results;
}

/**
 * Extract explicit (#RGB/#RRGGBB, rgb(...), hsl(...)) and named CSS/Prizm colors from a prompt,
 * ignoring UI design phrases like "dark mode", "light theme", or "white background".
 */
export function extractPromptColors(prompt: unknown): string[] {
  return extractPromptColorMatches(prompt).map((item) => item.hex);
}

/**
 * Detect explicitly requested output color conversion formats (hex, rgb, hsl, hwb, cmyk, oklch)
 * while ignoring input color function literals like `rgb(...)` or `from hex`.
 */
export function detectRequestedConversionFormats(prompt: unknown): ConversionFormat[] {
  if (typeof prompt !== 'string') return [];
  const cleaned = prompt
    .toLowerCase()
    .replace(/\brgb\s*\([^)]*\)/gi, ' ')
    .replace(/\bhsl\s*\([^)]*\)/gi, ' ')
    .replace(/\bfrom\s+(?:hex|rgb|hsl|hwb|cmyk|oklch)\b/gi, ' ');

  const found: ConversionFormat[] = [];
  const seen = new Set<ConversionFormat>();
  for (const match of cleaned.matchAll(/\b(hex|rgb|hsl|hwb|cmyk|oklch)\b/g)) {
    const fmt = match[1] as ConversionFormat;
    if (!seen.has(fmt)) {
      seen.add(fmt);
      found.push(fmt);
    }
  }
  return found;
}

function hashPrompt(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function synthesizeMoodPalette(promptInput: unknown = 'Calm') {
  const prompt = String(promptInput || '').trim() || 'Calm';
  const lower = prompt.toLowerCase();

  let matched = null;
  let bestHits = 0;
  for (const profile of MOOD_PROFILES) {
    const hits = profile.keywords.reduce((acc, kw) => acc + (lower.includes(kw.toLowerCase()) ? 1 : 0), 0);
    if (hits > bestHits) {
      bestHits = hits;
      matched = profile;
    }
  }

  const promptColorMatches = extractPromptColorMatches(prompt, false);
  const anchorMatch = promptColorMatches[0] || null;
  const anchorOklch = anchorMatch ? rgbToOklch(hexToRgb(anchorMatch.hex)) : null;

  const isExplicitDark = /\bdark\s*(?:mode|theme)\b/i.test(lower);
  const isLightTheme =
    !isExplicitDark &&
    /\b(light\s*(?:mode|theme)|white\s*(?:background|cards?|surface)|clean\s*white|bright\s*(?:mode|theme)|day\s*mode|dark\s*ink)\b/i.test(
      lower
    );

  const seed = hashPrompt(lower);
  const jitterHue = ((seed % 29) - 14);
  const baseHue =
    anchorOklch && anchorOklch.c > 0.02
      ? Math.round(anchorOklch.h)
      : matched
        ? mod360(matched.baseHue + jitterHue)
        : isExplicitDark || isLightTheme
          ? 226
          : seed % 360;
  const spread = matched ? matched.hueSpread : 28 + (seed % 32);
  const sat = matched ? matched.sat : isExplicitDark || isLightTheme ? 58 : 48 + (seed % 32);

  if (isLightTheme) {
    const pureWhiteCard = /\b(?:white\s*background|clean\s*white|cards?)\b/i.test(lower);
    const bg = pureWhiteCard
      ? '#FFFFFF'
      : rgbToHex(oklchToRgb({ l: 98.5, c: 0.008, h: baseHue }));
    const surface = rgbToHex(oklchToRgb({ l: 94.5, c: 0.015, h: baseHue }));
    const primary = anchorMatch
      ? anchorMatch.hex
      : rgbToHex(oklchToRgb({ l: 54, c: clamp(sat * 0.0022, 0.09, 0.19), h: baseHue }));
    const accent = rgbToHex(oklchToRgb({ l: 62, c: clamp(sat * 0.002, 0.08, 0.18), h: mod360(baseHue + spread * 1.8) }));
    const darkInk = rgbToHex(oklchToRgb({ l: 17, c: 0.02, h: baseHue }));

    const themeName = anchorMatch?.label
      ? `${anchorMatch.label} Brand & Dark Ink`
      : /\b(?:white\s*background|clean\s*white).*cards?|cards?.*white\b/i.test(lower)
        ? 'Clean White Card UI'
        : /\bsaas\b/i.test(lower)
          ? 'Crisp Light SaaS'
          : matched
            ? `${matched.label} Light`
            : `Light "${prompt}" Palette`;

    const rationale = anchorMatch?.label
      ? `Pairs crisp ${anchorMatch.label.toLowerCase()} brand accents with clean light surfaces and readable dark ink.`
      : 'Clean light backgrounds and soft elevated cards paired with crisp primary accents and high-contrast dark ink.';

    return {
      prompt,
      themeName,
      colors: [bg, surface, primary, accent, darkInk],
      roles: ['Page Background', 'Card Surface', 'Primary Hue', 'Accent Spark', 'Dark Ink'],
      rationale,
    };
  }

  // Synthesize 5 structured roles: [Deep Surface, Card/Surface, Primary Hero, Accent Highlight, Soft Light/Text]
  const bg = rgbToHex(oklchToRgb({ l: 15, c: clamp(sat * 0.0007, 0.015, 0.055), h: mod360(baseHue - 10) }));
  const surface = rgbToHex(oklchToRgb({ l: 23, c: clamp(sat * 0.0009, 0.02, 0.07), h: baseHue }));
  const primary =
    anchorMatch && anchorOklch && anchorOklch.l >= 40 && anchorOklch.l <= 80
      ? anchorMatch.hex
      : rgbToHex(oklchToRgb({ l: 62, c: clamp(sat * 0.0021, 0.07, 0.2), h: baseHue }));
  const accent = rgbToHex(oklchToRgb({ l: 74, c: clamp(sat * 0.0022, 0.08, 0.21), h: mod360(baseHue + spread * 2.2) }));
  const light = rgbToHex(oklchToRgb({ l: 92, c: 0.022, h: mod360(baseHue + spread * 0.5) }));

  const themeName = isExplicitDark && /\bsaas\b/i.test(lower)
    ? 'Dark Mode SaaS'
    : matched
      ? matched.label
      : anchorMatch?.label
        ? `${anchorMatch.label} Studio Palette`
        : `Custom "${prompt}" Synthesis`;

  return {
    prompt,
    themeName,
    colors: [bg, surface, primary, accent, light],
    roles: ['Background Anchor', 'Elevated Surface', 'Primary Hue', 'Accent Spark', 'Light Text / Cream'],
    rationale: matched
      ? matched.rationale
      : isExplicitDark
        ? 'Deep slate surfaces keep glare low while crisp primary and highlight accents separate interactive states cleanly.'
        : `Balanced 5-swatch palette built around a ${baseHue}° hue with clear surface-to-text contrast.`,
  };
}

function cieLabDeltaE(hexA: string, hexB: string): number {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return 0;
  const a = rgbToLab(rgbA);
  const b = rgbToLab(rgbB);
  return Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b);
}

function isOklchInSrgbGamut(lPct: number, c: number, hDeg: number): boolean {
  const L = clamp(lPct, 0, 100) / 100;
  const hRad = (mod360(hDeg) * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const lr = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const lg = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const lb = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

  const eps = 1e-4;
  return lr >= -eps && lr <= 1 + eps && lg >= -eps && lg <= 1 + eps && lb >= -eps && lb <= 1 + eps;
}

function fitOklchChromaToSrgb(lPct: number, desiredC: number, hDeg: number): number {
  if (desiredC <= 1e-5) return 0;
  if (isOklchInSrgbGamut(lPct, desiredC, hDeg)) return desiredC;
  let lo = 0;
  let hi = desiredC;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (isOklchInSrgbGamut(lPct, mid, hDeg)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Score deterministic AI credit cost in [40, 125] from prompt length and engineering signals.
 */
export function scorePromptCreditCost(message: unknown = ''): number {
  const trimmed = String(message ?? '').trim();
  if (!trimmed) return 40;

  const lengthWeight = Math.min(35, Math.floor(trimmed.length / 18));
  const hexCount = extractHexes(trimmed).length;

  let signalScore = 0;
  if (hexCount >= 3) signalScore += 12;
  else if (hexCount === 2) signalScore += 8;
  else if (hexCount === 1) signalScore += 4;

  if (/(design\s*system|tokens?|tailwind|@theme|\bscss\b|\bsass\b|\bw3c\b|\bdtcg\b|\bjson\b)/i.test(trimmed)) signalScore += 12;
  if (/(light\s*(and|&|\+|\/)\s*dark|dark\s*mode|semantic|11[- ]?step|scale|ramp|50\s*(to|-|\.\.)\s*950)/i.test(trimmed)) {
    signalScore += 10;
  }
  if (/(wcag|contrast|remediat|matrix|aa\b|aaa\b|readab)/i.test(trimmed)) signalScore += 10;
  if (/(cvd|colorblind|protan|deuteran|tritan|achromat|repair|collision)/i.test(trimmed)) signalScore += 10;
  if (/(oklch|oklab|delta[- ]?e|cie\s*lab|pigment|catalog|nearest)/i.test(trimmed)) signalScore += 8;
  if (/(compare|audit|fix|generat|gradient|harmon|mood)/i.test(trimmed)) signalScore += 5;

  return clamp(Math.round(40 + lengthWeight + Math.min(50, signalScore)), 40, 125);
}

/**
 * Generate a calibrated, gamut-safe 11-step OKLCH tonal scale (50..950) preserving base hue.
 */
export function generateOklchScale(hexInput: unknown) {
  const baseHex = normalizeHex(hexInput) || '#8B75C9';
  const lab = rgbToOklab(hexToRgb(baseHex));
  const baseC = Math.hypot(lab.a, lab.b);
  const baseH = baseC < 1e-4 ? 0 : mod360((Math.atan2(lab.b, lab.a) * 180) / Math.PI);

  return OKLCH_SCALE_SPEC.map(({ step, l, chromaScale }) => {
    const targetC = baseC < 1e-4 ? 0 : Math.max(baseC, 0.04) * chromaScale;
    const safeC = fitOklchChromaToSrgb(l, targetC, baseH);
    const stepHex = rgbToHex(oklchToRgb({ l, c: safeC, h: baseH }));
    return {
      step,
      hex: stepHex,
      oklch: rgbToOklch(hexToRgb(stepHex)),
    };
  });
}

function cvdDeltaE(hexA: string, hexB: string): number {
  return oklabDistance(hexA, hexB) * 100;
}

const CVD_CANDIDATE_LIGHTNESS = [92, 80, 68, 54, 40, 26, 14, 98, 84, 72, 60, 48, 34, 20, 4, 100, 0];
const CVD_CANDIDATE_CHROMAS = [0.13, 0.08, 0.0];

function evaluateCandidateSeparation(candidateHex: string, anchors: string[]) {
  let minOkCvd = Infinity;
  let minLabCvd = Infinity;

  for (const anchor of anchors) {
    for (const mode of CVD_MODES) {
      const simCand = simulateColorblindness(candidateHex, mode);
      const simAnchor = simulateColorblindness(anchor, mode);
      const okDe = cvdDeltaE(simCand, simAnchor);
      const labDe = cieLabDeltaE(simCand, simAnchor);
      if (okDe < minOkCvd) minOkCvd = okDe;
      if (labDe < minLabCvd) minLabCvd = labDe;
    }
  }

  return { minOkCvd, minLabCvd };
}

function pickCudSafeReplacement(origHex: string, placedSwatches: string[]): string {
  const origOklch = rgbToOklch(hexToRgb(origHex));
  const hueCandidates = [
    ...CUD_SAFE_HUES.slice(0, 6),
    origOklch.h,
    mod360(origOklch.h + 150),
    mod360(origOklch.h - 150),
  ];

  let bestHex = origHex;
  let bestScore = -Infinity;

  for (const lPct of CVD_CANDIDATE_LIGHTNESS) {
    for (const hDeg of hueCandidates) {
      for (const desiredC of CVD_CANDIDATE_CHROMAS) {
        const safeC = fitOklchChromaToSrgb(lPct, desiredC, hDeg);
        const candHex = rgbToHex(oklchToRgb({ l: lPct, c: safeC, h: hDeg }));
        const { minOkCvd, minLabCvd } = evaluateCandidateSeparation(candHex, placedSwatches);
        const safe = minOkCvd >= CVD_COLLISION_DELTA_E + 0.5 && minLabCvd >= CVD_COLLISION_DELTA_E;
        const safeBonus = safe ? 10000 : 0;
        const packingScore = safe ? 200 - minOkCvd : minOkCvd * 10 + Math.min(minLabCvd, 30);
        const chromaBonus = safeC * 35;
        const score = safeBonus + packingScore + chromaBonus;
        if (score > bestScore) {
          bestScore = score;
          bestHex = candHex;
        }
      }
    }
  }

  return bestHex;
}

/**
 * Audit a palette across Protanopia, Deuteranopia, Tritanopia, and Achromatopsia,
 * repairing colliding non-anchor swatches toward CUD-safe hues and distinct luminance.
 */
export function auditAndRepairCvdPalette(colors: unknown) {
  const clean = (Array.isArray(colors) ? colors : []).map((c) => normalizeHex(c)).filter(Boolean) as string[];
  if (clean.length < 2) {
    return {
      safe: true,
      issues: [],
      repairedColors: clean,
      summary: 'Provide at least 2 valid colors to evaluate color-vision deficiency distinction.',
    };
  }

  const issues: any[] = [];
  for (let i = 0; i < clean.length; i++) {
    for (let j = i + 1; j < clean.length; j++) {
      for (const mode of CVD_MODES) {
        const simulatedA = simulateColorblindness(clean[i], mode);
        const simulatedB = simulateColorblindness(clean[j], mode);
        const deltaE = cvdDeltaE(simulatedA, simulatedB);
        if (deltaE < CVD_COLLISION_DELTA_E) {
          issues.push({
            indexA: i,
            indexB: j,
            colorA: clean[i],
            colorB: clean[j],
            mode,
            deltaE: Number(deltaE.toFixed(2)),
            simulatedA,
            simulatedB,
          });
        }
      }
    }
  }

  const repairedColors = [clean[0]];
  for (let idx = 1; idx < clean.length; idx++) {
    const candidate = clean[idx];
    const { minOkCvd } = evaluateCandidateSeparation(candidate, repairedColors);
    if (minOkCvd < CVD_COLLISION_DELTA_E) {
      repairedColors.push(pickCudSafeReplacement(candidate, repairedColors));
    } else {
      repairedColors.push(candidate);
    }
  }

  const affectedModes = [...new Set(issues.map((item) => item.mode))];
  const safe = issues.length === 0;

  return {
    safe,
    issues,
    repairedColors,
    summary: safe
      ? `All ${clean.length} colors stay perceptually distinct (ΔE ≥ ${CVD_COLLISION_DELTA_E}) across Protanopia, Deuteranopia, Tritanopia, and Achromatopsia.`
      : `Detected ${issues.length} perceptual collision(s) under ${affectedModes.join(', ')}; repaired colliding swatch(es) using CUD-safe hue separation and luminance stepping.`,
  };
}

function normalizeSystemPalette(baseColors: unknown): string[] {
  const rawList = Array.isArray(baseColors) ? baseColors : [baseColors];
  const clean = rawList.map((c) => normalizeHex(c)).filter(Boolean) as string[];
  if (clean.length >= 2) return clean;
  if (clean.length === 1) return generateQuickCreatePalette(clean[0], 'complementary');
  return [...DEFAULT_STUDIO_PALETTE];
}

function formatSemanticCssBlock(selector: string, vars: Record<string, string>): string {
  return [
    `${selector} {`,
    `  --bg: ${vars.bg};`,
    `  --surface: ${vars.surface};`,
    `  --text: ${vars.text};`,
    `  --accent: ${vars.accent};`,
    `  --border: ${vars.border};`,
    `  --accent-soft: ${vars.accentSoft};`,
    '}',
  ].join('\n');
}

/**
 * Generate full Light/Dark CSS custom properties, SCSS, Tailwind v4 @theme, and W3C DTCG JSON tokens.
 */
export function buildFullDesignSystemTokens(baseColors: unknown, name: string = 'prizm-system') {
  const palette = normalizeSystemPalette(baseColors);
  const roles = assignPaletteRoles(palette);
  const primaryHsl = rgbToHsl(hexToRgb(roles.primary));
  const tintSat = Math.min(primaryHsl.s, 20);

  const lightBg = rgbToHex(hslToRgb({ h: primaryHsl.h, s: tintSat, l: 98 }));
  const lightSurface = rgbToHex(hslToRgb({ h: primaryHsl.h, s: Math.min(primaryHsl.s, 22), l: 94 }));
  const lightText = '#0F172A';
  const lightAccent = adjustContrastColor(roles.primary, lightBg, 4.5);
  const lightBorder = rgbToHex(hslToRgb({ h: primaryHsl.h, s: Math.min(primaryHsl.s, 22), l: 84 }));
  const lightAccentSoft = rgbToHex(hslToRgb({ h: primaryHsl.h, s: clamp(primaryHsl.s, 28, 56), l: 91 }));

  const darkBg = relativeLuminance(roles.background) < 0.06
    ? roles.background
    : rgbToHex(hslToRgb({ h: primaryHsl.h, s: Math.min(primaryHsl.s, 28), l: 7 }));
  const darkSurface = relativeLuminance(roles.surface) < 0.14 && roles.surface !== darkBg
    ? roles.surface
    : rgbToHex(hslToRgb({ h: primaryHsl.h, s: Math.min(primaryHsl.s, 24), l: 13 }));
  const darkText = contrastRatio(roles.text, darkBg) >= 7 && relativeLuminance(roles.text) > 0.72
    ? roles.text
    : '#F8FAFC';
  const darkAccent = adjustContrastColor(roles.primary, darkBg, 4.5);
  const darkBorder = rgbToHex(hslToRgb({ h: primaryHsl.h, s: Math.min(primaryHsl.s, 22), l: 23 }));
  const darkAccentSoft = rgbToHex(hslToRgb({ h: primaryHsl.h, s: clamp(primaryHsl.s, 28, 48), l: 20 }));

  return {
    lightCss: formatSemanticCssBlock(':root', {
      bg: lightBg,
      surface: lightSurface,
      text: lightText,
      accent: lightAccent,
      border: lightBorder,
      accentSoft: lightAccentSoft,
    }),
    darkCss: formatSemanticCssBlock('[data-theme="dark"]', {
      bg: darkBg,
      surface: darkSurface,
      text: darkText,
      accent: darkAccent,
      border: darkBorder,
      accentSoft: darkAccentSoft,
    }),
    scss: formatScssExport(palette, 'semantic'),
    tailwindV4: formatTailwindThemeExport(palette),
    w3cJson: formatW3cTokensJson(palette, name),
  };
}

function detectProFormatRequest(lower: string): 'scss' | 'tailwind' | 'json' | 'bundle' | null {
  if (/(tailwind|@theme)/i.test(lower)) return 'tailwind';
  if (/(\bscss\b|\bsass\b|\$background|\$primary|\$surface|\$accent)/i.test(lower)) return 'scss';
  if (/(\bw3c\b|\bdtcg\b|tokens?\s*json|json\s*(?:design\s*)?tokens?|\bjson\b.*?\b(?:tokens?|design\s*system|export|palette|format|bundle|convert)\b|\b(?:tokens?|design\s*system|export|palette|format|bundle|convert)\b.*?\bjson\b)/i.test(lower)) {
    return 'json';
  }
  if (/(\bbundle\b|all\s*(?:token\s*)?formats)/i.test(lower) && /(token|design\s*system|export|palette|css)/i.test(lower)) {
    return 'bundle';
  }
  return null;
}

function isFreeCssDesignSystemIntent(lower: string): boolean {
  return /(design\s*system|semantic\s*tokens?|css\s*variables?|css\s*tokens?|css\s*custom\s*propert(?:y|ies)|:root|light\s*(?:and|&|\+|\/)\s*dark)/i.test(lower);
}

function resolveTokenInputPalette(promptHexes: string[], cleanPalette: string[]): string[] {
  if (promptHexes.length >= 2) return promptHexes;
  if (promptHexes.length === 1) return normalizeSystemPalette(promptHexes[0]);
  return cleanPalette;
}

function formatOklchScaleCss(scale: { step: number; hex: string }[]): string {
  return [
    ':root {',
    ...scale.map((item) => `  --color-${item.step}: ${item.hex};`),
    '}',
  ].join('\n');
}

function buildProLockReply(format: string): string {
  const labels: Record<string, string> = {
    tailwind: 'Tailwind v4 theme tokens',
    scss: 'SCSS variable exports',
    json: 'W3C DTCG JSON design tokens',
    bundle: 'Combined multi-format token bundles',
  };
  const label = labels[format] || 'Pro token bundles';
  return (
    `${label} are a Prizm Pro feature. Upgrade to Prizm Pro to unlock ${label}, ` +
    'or copy the Free Light and Dark CSS custom properties preview below.'
  );
}

function resolveHistoryColorMatch(history: unknown, currentPrompt: string): PromptColorMatch | null {
  if (!Array.isArray(history) || history.length === 0) return null;
  const trimmedCurrent = String(currentPrompt || '').trim();
  const firstUserIdx = history.findIndex((item) => item && item.role === 'user');
  const startFloor = firstUserIdx >= 0 ? firstUserIdx : 0;

  let endIdx = history.length - 1;
  if (
    endIdx >= 0 &&
    history[endIdx] &&
    history[endIdx].role === 'user' &&
    String(history[endIdx].text || '').trim() === trimmedCurrent
  ) {
    endIdx -= 1;
  }

  for (let i = endIdx; i >= startFloor; i -= 1) {
    const entry = history[i];
    if (!entry || typeof entry !== 'object') continue;
    const text = String(entry.text || '').trim();
    if (/^Studio Assistant ready\b/i.test(text)) continue;

    if (entry.role === 'assistant') {
      if (entry.mode === 'manipulation' && Array.isArray(entry.swatches) && entry.swatches.length >= 2) {
        const lastHex = normalizeHex(entry.swatches[entry.swatches.length - 1]);
        if (lastHex) return { hex: lastHex, label: null };
      }

      const manipMatch = text.match(/\b(?:Shifted|Modified|Mixed)\b.*?(?:to|->)\s*(#[0-9a-f]{6})/i);
      if (manipMatch) {
        const manipHex = normalizeHex(manipMatch[1]);
        if (manipHex) return { hex: manipHex, label: null };
      }

      const prevUserText =
        i > startFloor && history[i - 1]?.role === 'user' ? String(history[i - 1].text || '') : '';
      const prevUserMatches = prevUserText ? extractPromptColorMatches(prevUserText) : [];

      if (Array.isArray(entry.swatches) && entry.swatches.length === 1) {
        const swatchHex = normalizeHex(entry.swatches[0]);
        if (swatchHex) {
          const matchingUser = prevUserMatches.find((m) => m.hex === swatchHex);
          return { hex: swatchHex, label: matchingUser?.label || null };
        }
      }

      if (prevUserMatches.length > 0) {
        return prevUserMatches[0];
      }

      const assistantMatches = extractPromptColorMatches(text);
      if (assistantMatches.length === 1) {
        return assistantMatches[0];
      }
      continue;
    }

    if (entry.role === 'user') {
      const userMatches = extractPromptColorMatches(text);
      if (userMatches.length > 0) {
        return userMatches[0];
      }
    }
  }

  return null;
}

/**
 * Deterministic studio assistant handling design tokens, OKLCH ramps, Delta-E, CVD repair,
 * 975-color pigment matching, WCAG contrast matrices, gradients, space conversions, and mood synthesis.
 */
export function answerStudioAssistantMessage({
  message = '',
  activeColor = '#8B75C9',
  activePalette = DEFAULT_STUDIO_PALETTE,
  history = [],
  allowProOutputs = true,
  planTier,
  isAdmin = false,
  adminRole = null,
  extractedImageColors = [],
}: any = {}) {
  const prompt = String(message || '').trim();
  const lower = prompt.toLowerCase();
  const baseHex = normalizeHex(activeColor) || '#8B75C9';
  const normalizedPalette = Array.isArray(activePalette)
    ? (activePalette.map((c) => normalizeHex(c)).filter(Boolean) as string[])
    : [];
  const cleanPalette = normalizedPalette.length >= 2
    ? normalizedPalette
    : [...DEFAULT_STUDIO_PALETTE];
  const cleanImageColors = Array.isArray(extractedImageColors)
    ? (extractedImageColors.map((c) => normalizeHex(c)).filter(Boolean) as string[])
    : [];

  const promptColorMatches = extractPromptColorMatches(prompt);
  const promptHexes = promptColorMatches.map((item) => item.hex);
  const explicitActiveColorRequest = /\b(active|current|workspace|selected)\s+color\b/i.test(lower);
  const historyMatch =
    promptColorMatches.length === 0 && !explicitActiveColorRequest
      ? resolveHistoryColorMatch(history, prompt)
      : null;
  const targetMatch = promptColorMatches[0] || historyMatch || null;
  const targetHex = targetMatch ? targetMatch.hex : baseHex;
  const targetLabel = targetMatch?.label || null;
  const secondaryHex = promptHexes[1] || cleanPalette.find((c) => c !== targetHex) || cleanPalette[0] || '#0B0F19';
  const creditCost = scorePromptCreditCost(prompt);
  const proAllowed = Boolean(allowProOutputs);

  const finalize = (payload: any): any => ({
    proLockedFormat: null,
    proOutputRequested: false,
    creditCost,
    suggestedFollowUps: [
      `Build an OKLCH 11-step ramp for ${targetHex}`,
      `Audit CVD safety for my palette`,
      `Nearest pigment to ${targetHex}`,
    ],
    ...payload,
  });

  // 1. Upfront Pro Export Format Gate (Tailwind v4 / SCSS / W3C JSON / Combined Bundle)
  // Evaluated before ALL specialized intents so compound prompts can never bypass Pro gating.
  const requestedProFormat = detectProFormatRequest(lower);
  if (requestedProFormat) {
    const tokenColors = resolveTokenInputPalette(promptHexes, cleanPalette);
    const tokens = buildFullDesignSystemTokens(tokenColors);
    const freeCssFallback = `${tokens.lightCss}\n\n${tokens.darkCss}`;
    const formatAllowed =
      Boolean(isAdmin) ||
      (typeof planTier === 'string' && planTier
        ? canUseExportFormat(planTier, requestedProFormat, { isAdmin: Boolean(isAdmin), adminRole })
        : proAllowed);

    if (!formatAllowed) {
      return finalize({
        mode: 'tokens',
        reply: buildProLockReply(requestedProFormat),
        swatches: tokenColors.slice(0, 6),
        cssSnippet: freeCssFallback,
        proLockedFormat: requestedProFormat,
        proOutputRequested: true,
        suggestedFollowUps: [
          'Generate Light and Dark CSS custom properties',
          `Check WCAG contrast for ${targetHex}`,
          `Build an OKLCH 11-step ramp for ${targetHex}`,
        ],
      });
    }

    const snippetByFormat: Record<string, string> = {
      tailwind: tokens.tailwindV4,
      scss: tokens.scss,
      json: tokens.w3cJson,
      bundle: [tokens.lightCss, tokens.darkCss, tokens.scss, tokens.tailwindV4, tokens.w3cJson].join('\n\n'),
    };
    const labelByFormat: Record<string, string> = {
      tailwind: 'Tailwind v4 `@theme` design tokens',
      scss: 'semantic SCSS variables',
      json: 'W3C DTCG JSON design tokens',
      bundle: 'the combined Light/Dark CSS, SCSS, Tailwind v4, and W3C JSON token bundle',
    };
    return finalize({
      mode: 'tokens',
      reply: `Generated ${labelByFormat[requestedProFormat]} mapped across ${tokenColors.length} palette input(s).`,
      swatches: tokenColors.slice(0, 6),
      cssSnippet: snippetByFormat[requestedProFormat],
      proLockedFormat: null,
      proOutputRequested: true,
    });
  }

  // 2. OKLCH 11-Step Scale / Ramp (50..950)
  if (/(oklch.*(scale|ramp|step|shade|50|950)|(11[- ]?step|tonal|shade)\s*(scale|ramp)|50\s*(to|-|\.\.)\s*950)/i.test(lower)) {
    const scale = generateOklchScale(targetHex);
    return finalize({
      mode: 'oklch-scale',
      reply:
        `Generated a calibrated 11-step OKLCH tonal ramp (50–950) from ${targetHex} ` +
        `(L ${scale[0].oklch.l}% down to ${scale[scale.length - 1].oklch.l}% with gamut-safe chroma tapering).`,
      swatches: scale.map((item) => item.hex),
      cssSnippet: formatOklchScaleCss(scale),
      suggestedFollowUps: [
        `Check WCAG contrast of ${scale[6].hex} on ${scale[0].hex}`,
        `Generate Light and Dark CSS custom properties for ${targetHex}`,
        `Nearest pigment to ${targetHex}`,
      ],
    });
  }

  // 3. Perceptual Delta-E Comparison
  if (
    /(delta[- ]?e|ΔE|perceptual\s*distanc|how\s*(close|similar|different)\s*(are|is))/i.test(lower) ||
    (promptHexes.length >= 2 && /\b(compare|difference|distance|vs)\b/i.test(lower) && !/(contrast|wcag|gradient|cvd|colorblind)/i.test(lower))
  ) {
    const hexA = promptHexes[0] || targetHex;
    const hexB = promptHexes[1] || secondaryHex;
    const labDe = cieLabDeltaE(hexA, hexB);
    const okDe = oklabDistance(hexA, hexB);
    const cr = contrastRatio(hexA, hexB);
    const band =
      labDe < 2 ? 'imperceptible difference' :
      labDe < 10 ? 'subtle tonal relation' :
      labDe < 25 ? 'clearly distinct separation' :
      'strong perceptual separation';

    return finalize({
      mode: 'delta-e',
      reply:
        `Perceptual Delta-E between ${hexA} and ${hexB}: ΔE (CIE L*a*b*) = ${labDe.toFixed(2)} ` +
        `and OKLab distance = ${okDe.toFixed(3)} (${band}). Contrast ratio is ${cr.toFixed(2)}:1 (${wcagLevel(cr)}).`,
      swatches: [hexA, hexB],
      cssSnippet: null,
    });
  }

  // 4. CVD Safety Audit & Auto-Repair
  if (/(cvd|colorblind|protan|deuteran|tritan|achromat|vision\s*(audit|check|safe)|cud\b)/i.test(lower)) {
    const targetColors = promptHexes.length >= 2
      ? promptHexes
      : promptHexes.length === 1
        ? [promptHexes[0], ...cleanPalette.filter((c) => c !== promptHexes[0])]
        : cleanPalette;
    const audit = auditAndRepairCvdPalette(targetColors);
    const firstIssue = audit.issues[0];
    const issueNote = firstIssue
      ? ` First collision: ${firstIssue.colorA} vs ${firstIssue.colorB} under ${firstIssue.mode} (ΔE ${firstIssue.deltaE}).`
      : '';

    return finalize({
      mode: 'cvd-repair',
      reply: audit.safe
        ? audit.summary
        : `${audit.summary}${issueNote} Repaired palette: ${audit.repairedColors.join(', ')}.`,
      swatches: audit.safe ? targetColors : audit.repairedColors,
      cssSnippet: audit.safe ? null : formatCssVariablesExport(audit.repairedColors, 'semantic'),
    });
  }

  // 5. Nearest Pigment Lookup across COLOR_CATALOG entries
  if (/(nearest|closest|pigment|named\s*color|what\s*(?:is\s*the\s*)?name|catalog\s*(?:match|color)|\bmatch\b(?!.*\b(?:palette|theme|contrast)\b))/i.test(lower)) {
    const exactMatch = COLOR_CATALOG.find((item) => item.hex === targetHex) || null;
    const neighbors = findSimilarColors(targetHex, exactMatch ? 3 : 4);
    const primaryMatch = exactMatch || neighbors[0];
    const runnerUps = (exactMatch ? neighbors : neighbors.slice(1))
      .slice(0, 2)
      .map((item) => `${item.name} (${item.hex})`)
      .join(', ');

    return finalize({
      mode: 'pigment',
      reply: exactMatch
        ? `${targetHex} matches ${exactMatch.name} (${exactMatch.family}) in the Prizm catalog. Similar tones: ${runnerUps}.`
        : `The closest catalog pigment to ${targetHex} is ${primaryMatch.name} (${primaryMatch.hex}, ${primaryMatch.family}). Close alternatives: ${runnerUps}.`,
      swatches: exactMatch ? [exactMatch.hex] : [targetHex, primaryMatch.hex],
      cssSnippet: null,
    });
  }

  const isCritiqueIntent =
    /\b(critique|doctor|diagnos\w*|evaluat\w*|review|rate|fix\s+my\s+palette|balance\s+my\s+palette|analyze\s+(?:this|my|the)?\s*(?:uploaded\s+)?(?:palette|image|screenshot|photo|design|ui))\b/i.test(
      lower
    ) ||
    (cleanImageColors.length >= 2 &&
      !/(convert|oklch|rgb|hsl|hex|cmyk|hwb|nearest|pigment|delta[- ]?e)/i.test(lower));

  // 5b. Palette Doctor / Critique & Extracted Image Analysis
  if (isCritiqueIntent) {
    const subjectPalette =
      cleanImageColors.length >= 2
        ? cleanImageColors
        : promptHexes.length >= 2
          ? promptHexes
          : cleanPalette;
    const lums = subjectPalette.map((hex) => relativeLuminance(hex));
    const minLum = Math.min(...lums);
    const maxLum = Math.max(...lums);
    const lumSpread = maxLum - minLum;

    let bestA = subjectPalette[0];
    let bestB = subjectPalette[subjectPalette.length - 1];
    let peakCr = 1;
    for (let i = 0; i < subjectPalette.length; i++) {
      for (let j = i + 1; j < subjectPalette.length; j++) {
        const cr = contrastRatio(subjectPalette[i], subjectPalette[j]);
        if (cr > peakCr) {
          peakCr = cr;
          bestA = subjectPalette[i];
          bestB = subjectPalette[j];
        }
      }
    }

    const apcaPair = computeApcaContrast(bestB, bestA);
    const cvdAudit = auditAndRepairCvdPalette(subjectPalette);

    const contrastPoints = peakCr >= 7 ? 40 : peakCr >= 4.5 ? 30 : Math.round((peakCr / 4.5) * 25);
    const rangePoints = lumSpread >= 0.55 ? 30 : Math.round((lumSpread / 0.55) * 28);
    const cvdPoints = cvdAudit.safe ? 30 : Math.max(10, 30 - cvdAudit.issues.length * 6);
    const score = clamp(contrastPoints + rangePoints + cvdPoints, 18, 100);

    let outSwatches = cvdAudit.safe ? [...subjectPalette] : [...cvdAudit.repairedColors];
    if (peakCr < 4.5 && outSwatches.length >= 2) {
      outSwatches[outSwatches.length - 1] = adjustContrastColor(
        outSwatches[outSwatches.length - 1],
        outSwatches[0],
        7.0
      );
    }

    const sourceNote =
      cleanImageColors.length >= 2
        ? `Extracted ${cleanImageColors.length} dominant image colors (${cleanImageColors.join(', ')}). `
        : '';
    const cvdNote = cvdAudit.safe
      ? 'CVD colorblind separation passes across all 4 vision profiles.'
      : `Repaired ${cvdAudit.issues.length} CVD collision(s) for accessible hue separation.`;

    return finalize({
      mode: 'critique',
      reply:
        `${sourceNote}Palette Health Score: ${score}/100. Peak pair ${bestA} vs ${bestB} reaches ${peakCr.toFixed(2)}:1 WCAG (${wcagLevel(peakCr)}) and APCA Lc ${apcaPair.lc} (${apcaPair.minFontSummary}). ${cvdNote}`,
      swatches: outSwatches.slice(0, 6),
      cssSnippet: formatCssVariablesExport(outSwatches.slice(0, 5), 'semantic'),
    });
  }

  // 5c. UI Component Code Snippets (Glassmorphic Card, Button, Navbar, Pricing, etc.)
  const isComponentSnippetIntent =
    /\b(button|card|glassmorph\w*|pricing|navbar|badge|hero\s+section|input\s+field|component)\b/i.test(lower) &&
    /\b(css|html|code|style|snippet|build|create|write)\b/i.test(lower) &&
    !/\b(clean\s+white\s+background\s+for\s+cards|readable\s+dark\s+mode\s+cards)\b/i.test(lower);

  if (isComponentSnippetIntent) {
    const roles = assignPaletteRoles(cleanPalette);
    const heroHex = promptHexes[0] || targetHex;
    const textOnHero = recommendedTextColor(heroHex);
    const snippet = [
      `:root {`,
      `  --prizm-bg: ${roles.background};`,
      `  --prizm-surface: ${roles.surface};`,
      `  --prizm-primary: ${heroHex};`,
      `  --prizm-accent: ${roles.accent};`,
      `  --prizm-text: ${roles.text};`,
      `}`,
      ``,
      `.prizm-glass-component {`,
      `  background: color-mix(in oklch, var(--prizm-surface) 78%, transparent);`,
      `  backdrop-filter: blur(16px) saturate(140%);`,
      `  border: 1px solid color-mix(in oklch, var(--prizm-primary) 32%, transparent);`,
      `  border-radius: 1.25rem;`,
      `  padding: 1.5rem;`,
      `  color: var(--prizm-text);`,
      `  box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.45);`,
      `}`,
      ``,
      `.prizm-cta-button {`,
      `  background: linear-gradient(135deg in oklch, var(--prizm-primary), var(--prizm-accent));`,
      `  color: ${textOnHero};`,
      `  font-weight: 600;`,
      `  padding: 0.625rem 1.25rem;`,
      `  border-radius: 0.75rem;`,
      `}`,
    ].join('\n');

    return finalize({
      mode: 'component',
      reply: `Built a production-ready glassmorphic UI component & CTA button stylesheet anchored to ${heroHex} with OKLCH \`color-mix\` tokens and accessible ${textOnHero} button contrast.`,
      swatches: [roles.background, roles.surface, heroHex, roles.accent, roles.text],
      cssSnippet: snippet,
    });
  }

  const isThemeOrPaletteIntent =
    /(mood|palette|suggest|theme|harmon|vibe|scheme)/i.test(lower) ||
    /\b(?:dark|light)\s*(?:mode|theme)\b/i.test(lower) ||
    /\b(?:white|clean|card|cards|saas|brand)\s+(?:background|surface|palette|theme|colors?|ui)\b/i.test(lower) ||
    /\bbackground\s+for\s+cards?\b/i.test(lower);
  const isFreeCssIntent = isFreeCssDesignSystemIntent(lower);
  const isGradientIntent = /(gradient|linear|radial|backdrop)/i.test(lower);
  const isContrastIntent = /(contrast|wcag|apca|readab|\baa\b|\baaa\b|text color|remediat)/i.test(lower);

  // 6. Space Conversion Request (including warm/cool shift)
  const requestedFormats = detectRequestedConversionFormats(prompt);
  const hasConversionVerb = /\b(convert|conversion)\b/i.test(lower);
  if (
    !isThemeOrPaletteIntent &&
    !isFreeCssIntent &&
    !isGradientIntent &&
    !isContrastIntent &&
    (hasConversionVerb || requestedFormats.length > 0 || /\bhex\s*(?:code|value)\b/i.test(lower))
  ) {
    const fmts = getAllColorFormats(targetHex);
    const hsl = fmts.hsl;
    const isWarmShift = /warmer|warm/i.test(lower);
    const isCoolShift = !isWarmShift && /cooler|cool/i.test(lower);
    const adjustedHex = isWarmShift
      ? rgbToHex(hslToRgb({ h: 32, s: Math.max(hsl.s, 55), l: hsl.l }))
      : isCoolShift
        ? rgbToHex(hslToRgb({ h: 205, s: Math.max(hsl.s, 52), l: hsl.l }))
        : targetHex;
    const shifted = adjustedHex !== targetHex;
    const adjFmts = getAllColorFormats(adjustedHex);
    const subjectLabel = !shifted && targetLabel ? `${targetLabel} (${adjustedHex})` : adjustedHex;

    let reply = '';
    if (requestedFormats.length === 1) {
      const fmt = requestedFormats[0];
      const fmtValue = adjFmts.strings[fmt];
      if (shifted) {
        reply = `Shifted ${targetHex} ${isWarmShift ? 'warmer' : 'cooler'} to ${adjustedHex}. ${adjustedHex} in ${fmt.toUpperCase()} is ${fmtValue}.`;
      } else if (fmt === 'hex' && targetLabel) {
        reply = `${targetLabel} in HEX is ${fmtValue}.`;
      } else {
        reply = `${subjectLabel} in ${fmt.toUpperCase()} is ${fmtValue}.`;
      }
    } else if (requestedFormats.length >= 2) {
      const pairList = requestedFormats
        .map((fmt) => `${fmt.toUpperCase()} ${adjFmts.strings[fmt]}`)
        .join(' · ');
      reply = shifted
        ? `Shifted ${targetHex} ${isWarmShift ? 'warmer' : 'cooler'} to ${adjustedHex}: ${pairList}.`
        : `${subjectLabel}: ${pairList}.`;
    } else {
      const coreFormats: ConversionFormat[] = ['hex', 'rgb', 'hsl', 'oklch'];
      const coreList = coreFormats
        .map((fmt) => `${fmt.toUpperCase()} ${adjFmts.strings[fmt]}`)
        .join(' · ');
      reply = shifted
        ? `Shifted ${targetHex} ${isWarmShift ? 'warmer' : 'cooler'} to ${adjustedHex} — ${coreList}.`
        : `${subjectLabel} — ${coreList}.`;
    }

    return finalize({
      mode: 'conversion',
      reply,
      swatches: shifted ? [targetHex, adjustedHex] : [adjustedHex],
      cssSnippet: null,
    });
  }

  // 6b. Relative Color Manipulation & Perceptual Mixing
  const isMixIntent = /\b(mix|blend|combine)\b/i.test(lower);
  const isLightnessManip = /\b(darker|darken|lighter|lighten|brighten|dimmer)\b/i.test(lower);
  const isSatManip = /\b(saturat\w*|desaturat\w*|vibran\w*|mute|muted|duller)\b/i.test(lower);
  const isHueManip = /\b(rotate\s*hue|shift\s*hue|hue\s*(?:shift|rotat\w*)|invert\w*|complement(?:ary)?\s+(?:color|of))\b/i.test(lower);

  if (!isThemeOrPaletteIntent && !isFreeCssIntent && !isGradientIntent && !isContrastIntent) {
    if (isMixIntent && (promptColorMatches.length >= 2 || (promptColorMatches.length === 1 && targetHex !== secondaryHex))) {
      const hexA = promptColorMatches[0]?.hex || targetHex;
      const hexB = promptColorMatches[1]?.hex || secondaryHex;
      const ratioMatch = prompt.match(/\b(\d{1,2})\s*[/:-]\s*(\d{1,2})\b/);
      let t = 0.5;
      if (ratioMatch) {
        const wA = Number(ratioMatch[1]);
        const wB = Number(ratioMatch[2]);
        if (wA + wB > 0) t = clamp(wB / (wA + wB), 0.05, 0.95);
      }
      const mixedHex = rgbToHex(interpolateGradientColor(hexA, hexB, t, 'oklch'));
      const mixedFmts = getAllColorFormats(mixedHex);
      return finalize({
        mode: 'manipulation',
        reply: `Mixed ${hexA} and ${hexB} in perceptual OKLCH space -> ${mixedHex} (RGB ${mixedFmts.strings.rgb} · OKLCH ${mixedFmts.strings.oklch}).`,
        swatches: [hexA, hexB, mixedHex],
        cssSnippet: null,
      });
    }

    if (isLightnessManip || isSatManip || isHueManip) {
      const numMatch = prompt.match(/(-?\d+(?:\.\d+)?)\s*(%|deg|°)?/i);
      const amount = numMatch ? Math.abs(Number(numMatch[1])) : 15;
      const signedAmount = numMatch ? Number(numMatch[1]) : 30;
      const baseHsl = rgbToHsl(hexToRgb(targetHex));
      let nextH = baseHsl.h;
      let nextS = baseHsl.s;
      let nextL = baseHsl.l;
      let actionLabel = 'Adjusted';

      if (/\b(darker|darken|dimmer)\b/i.test(lower)) {
        nextL = clamp(Math.round(baseHsl.l - amount), 4, 96);
        actionLabel = `Darkened by ${amount}%`;
      } else if (/\b(lighter|lighten|brighten)\b/i.test(lower)) {
        nextL = clamp(Math.round(baseHsl.l + amount), 4, 96);
        actionLabel = `Lightened by ${amount}%`;
      } else if (/\b(desaturat\w*|mute|muted|duller)\b/i.test(lower)) {
        nextS = clamp(Math.round(baseHsl.s - amount), 0, 100);
        actionLabel = `Desaturated by ${amount}%`;
      } else if (isSatManip) {
        nextS = clamp(Math.round(baseHsl.s + amount), 0, 100);
        actionLabel = `Increased saturation by ${amount}%`;
      } else if (/\binvert\w*\b/i.test(lower)) {
        const rgb = hexToRgb(targetHex);
        const invHex = rgbToHex({ r: 255 - rgb.r, g: 255 - rgb.g, b: 255 - rgb.b });
        const invFmts = getAllColorFormats(invHex);
        return finalize({
          mode: 'manipulation',
          reply: `Modified ${targetHex} (inverted) to ${invHex} (RGB ${invFmts.strings.rgb} · HSL ${invFmts.strings.hsl} · OKLCH ${invFmts.strings.oklch}).`,
          swatches: [targetHex, invHex],
          cssSnippet: null,
        });
      } else if (/\bcomplement(?:ary)?\b/i.test(lower)) {
        nextH = mod360(baseHsl.h + 180);
        actionLabel = 'Rotated hue +180° (complementary)';
      } else {
        nextH = mod360(baseHsl.h + signedAmount);
        actionLabel = `Shifted hue by ${signedAmount}°`;
      }

      const modifiedHex = rgbToHex(hslToRgb({ h: nextH, s: nextS, l: nextL }));
      const modFmts = getAllColorFormats(modifiedHex);
      return finalize({
        mode: 'manipulation',
        reply: `Modified ${targetHex} (${actionLabel.toLowerCase()}) to ${modifiedHex} (RGB ${modFmts.strings.rgb} · HSL ${modFmts.strings.hsl} · OKLCH ${modFmts.strings.oklch}).`,
        swatches: [targetHex, modifiedHex],
        cssSnippet: null,
      });
    }
  }

  // 7. Gradient Request
  if (isGradientIntent) {
    const gStops = promptHexes.length >= 2
      ? promptHexes.slice(0, 4).map((color, idx, arr) => ({
          id: String(idx + 1),
          color,
          position: Math.round((idx / (arr.length - 1)) * 100),
        }))
      : [
          { id: '1', color: targetHex, position: 0 },
          { id: '2', color: cleanPalette[Math.min(2, cleanPalette.length - 1)] || '#65BFA5', position: 50 },
          { id: '3', color: cleanPalette[cleanPalette.length - 1] || '#E0AF68', position: 100 },
        ];
    const css = buildGradientCss({ type: 'linear', angle: 135, radialShape: 'ellipse', centerX: 50, centerY: 50, stops: gStops });
    return finalize({
      mode: 'gradient',
      reply: `Built a ${gStops.length}-stop 135° OKLCH CSS gradient anchored by ${targetHex}: \`background: ${css};\`. Smooth perceptual midpoints avoid muddy gray zones.`,
      swatches: gStops.map((s) => s.color),
      cssSnippet: `background: ${css};`,
    });
  }

  // 8. WCAG & APCA Contrast Check & Remediation
  if (isContrastIntent) {
    if (promptHexes.length >= 2) {
      const hexA = promptHexes[0];
      const hexB = promptHexes[1];
      const vsPair = contrastRatio(hexA, hexB);
      const apca = computeApcaContrast(hexA, hexB);
      const bestText = recommendedTextColor(hexA);
      const needsFix = vsPair < 4.5;
      const remediated = needsFix ? adjustContrastColor(hexA, hexB, 4.5) : null;

      return finalize({
        mode: 'contrast',
        reply: remediated
          ? `${hexA} vs ${hexB} has a ${vsPair.toFixed(2)}:1 contrast ratio (${wcagLevel(vsPair)}) and APCA Lc ${apca.lc} (${apca.minFontSummary}), below the 4.5:1 AA target. Adjusting to ${remediated} raises contrast to ${contrastRatio(remediated, hexB).toFixed(2)}:1 (AA).`
          : `${hexA} vs ${hexB} has a ${vsPair.toFixed(2)}:1 contrast ratio (${wcagLevel(vsPair)}) and APCA Lc ${apca.lc} (${apca.minFontSummary}), passing WCAG AA readability. Recommended text on ${hexA} is ${bestText}.`,
        swatches: remediated ? [hexA, hexB, remediated] : [hexA, hexB],
        cssSnippet: null,
      });
    }

    const vsWhite = contrastRatio(targetHex, '#FFFFFF');
    const vsDark = contrastRatio(targetHex, '#0B0F19');
    const apcaOnDark = computeApcaContrast(targetHex, '#0B0F19');
    const bestText = recommendedTextColor(targetHex);

    return finalize({
      mode: 'contrast',
      reply:
        `${targetHex} has ${vsWhite.toFixed(2)}:1 contrast on white (${wcagLevel(vsWhite)}) and ${vsDark.toFixed(2)}:1 on dark (#0B0F19, ${wcagLevel(vsDark)}, APCA Lc ${apcaOnDark.lc} — ${apcaOnDark.minFontSummary}). ` +
        `Use ${bestText} text on ${targetHex} surfaces for clear readability.`,
      swatches: [targetHex],
      cssSnippet: null,
    });
  }

  // 9. Free Light/Dark CSS Design System Tokens
  if (isFreeCssIntent) {
    const tokenColors = resolveTokenInputPalette(promptHexes, cleanPalette);
    const tokens = buildFullDesignSystemTokens(tokenColors);
    return finalize({
      mode: 'tokens',
      reply: `Built Light (:root) and Dark ([data-theme="dark"]) semantic CSS custom properties anchored to ${tokenColors[0]}.`,
      swatches: tokenColors.slice(0, 6),
      cssSnippet: `${tokens.lightCss}\n\n${tokens.darkCss}`,
      proLockedFormat: null,
      proOutputRequested: false,
    });
  }

  // 10. Mood / Suggest / Theme / Harmonize Request
  if (isThemeOrPaletteIntent || /\b(warm|cool|pair)\b/i.test(lower)) {
    const synth = synthesizeMoodPalette(prompt);
    return finalize({
      mode: 'palette',
      reply: `${synth.themeName}: ${synth.rationale} Top text-to-background contrast reaches ${contrastRatio(synth.colors[0], synth.colors[4]).toFixed(1)}:1.`,
      swatches: synth.colors,
      cssSnippet: null,
    });
  }

  // 11. General Context-Aware Studio Guidance
  if (promptHexes.length >= 1) {
    const info = describeColor(targetHex);
    const fmts = getAllColorFormats(targetHex);
    const subjectLabel = targetLabel ? `${targetLabel} (${targetHex})` : targetHex;
    return finalize({
      mode: 'assistant',
      reply:
        `${subjectLabel} is a ${info.summary.replace(/\.$/, '').toLowerCase()} (RGB ${fmts.strings.rgb}). ` +
        `Use ${recommendedTextColor(targetHex)} text on top for clear readability.`,
      swatches: [targetHex],
      cssSnippet: null,
    });
  }

  return finalize({
    mode: 'assistant',
    reply:
      `Synced with your active color ${baseHex}. Ask me to convert a color (like "What is White in RGB?"), ` +
      `check WCAG contrast, find the nearest pigment, build an OKLCH ramp, or generate a UI palette.`,
    swatches: [],
    cssSnippet: null,
  });
}
