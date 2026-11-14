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

export interface AssistantReply {
  mode?: string;
  reply: string;
  swatches?: string[];
  cssSnippet?: string | null;
  proLockedFormat?: string | null;
  proOutputRequested?: boolean;
  creditCost?: number;
  suggestedFollowUps?: string[];
}

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
const mod360 = (d: number): number => ((d % 360) + 360) % 360;

const DEFAULT_STUDIO_PALETTE = ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'];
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

  const seed = hashPrompt(lower);
  const jitterHue = ((seed % 29) - 14);
  const baseHue = matched ? mod360(matched.baseHue + jitterHue) : seed % 360;
  const spread = matched ? matched.hueSpread : 28 + (seed % 32);
  const sat = matched ? matched.sat : 48 + (seed % 32);

  // Synthesize 5 structured roles: [Deep Surface, Card/Surface, Primary Hero, Accent Highlight, Soft Light/Text]
  const bg = rgbToHex(oklchToRgb({ l: 15, c: clamp(sat * 0.0007, 0.015, 0.055), h: mod360(baseHue - 10) }));
  const surface = rgbToHex(oklchToRgb({ l: 23, c: clamp(sat * 0.0009, 0.02, 0.07), h: baseHue }));
  const primary = rgbToHex(oklchToRgb({ l: 62, c: clamp(sat * 0.0021, 0.07, 0.2), h: baseHue }));
  const accent = rgbToHex(oklchToRgb({ l: 74, c: clamp(sat * 0.0022, 0.08, 0.21), h: mod360(baseHue + spread * 2.2) }));
  const light = rgbToHex(oklchToRgb({ l: 92, c: 0.022, h: mod360(baseHue + spread * 0.5) }));

  return {
    prompt,
    themeName: matched ? matched.label : `Custom "${prompt}" Synthesis`,
    colors: [bg, surface, primary, accent, light],
    roles: ['Background Anchor', 'Elevated Surface', 'Primary Hue', 'Accent Spark', 'Light Text / Cream'],
    rationale: matched
      ? `${matched.rationale} Tuned deterministically in OKLCH around ${baseHue}° with WCAG separation (${contrastRatio(light, bg).toFixed(1)}:1).`
      : `Synthesized around a ${baseHue}° chromatic anchor for "${prompt}" with OKLCH perceptual balance (${contrastRatio(light, bg).toFixed(1)}:1 polarity).`,
  };
}

function extractHexes(text: unknown): string[] {
  if (typeof text !== 'string') return [];
  const matches = text.match(/#[0-9a-fA-F]{3,6}\b/g) || [];
  return [...new Set(matches.map((m) => normalizeHex(m)).filter(Boolean) as string[])];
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

  const promptHexes = extractHexes(prompt);
  const targetHex = promptHexes[0] || baseHex;
  const secondaryHex = promptHexes[1] || cleanPalette.find((c) => c !== targetHex) || cleanPalette[0] || '#0B0F19';
  const turnCount = Array.isArray(history) ? history.length : 0;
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
        ? canUseExportFormat(planTier, requestedProFormat, { isAdmin: Boolean(isAdmin) })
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

  // 5. Nearest Pigment Lookup across 975 COLOR_CATALOG entries
  if (/(nearest|closest|match|pigment|named\s*color|what\s*name|catalog\s*(match|color))/i.test(lower)) {
    const exactMatch = COLOR_CATALOG.find((item) => item.hex === targetHex) || null;
    const neighbors = findSimilarColors(targetHex, exactMatch ? 3 : 4);
    const primaryMatch = exactMatch || neighbors[0];
    const runnerUps = (exactMatch ? neighbors : neighbors.slice(1))
      .slice(0, 3)
      .map((item) => `${item.name} (${item.hex}, OKLab ${item.distance.toFixed(3)})`)
      .join(', ');

    return finalize({
      mode: 'pigment',
      reply: exactMatch
        ? `Exact match across all ${COLOR_CATALOG.length} catalog pigments for ${targetHex}: ${exactMatch.name} (${exactMatch.family}). Closest alternatives: ${runnerUps}.`
        : `Nearest pigment across ${COLOR_CATALOG.length} catalog entries to ${targetHex} is ${primaryMatch.name} (${primaryMatch.hex}, ${primaryMatch.family}, OKLab ΔE ${primaryMatch.distance.toFixed(3)}). Next closest: ${runnerUps}.`,
      swatches: exactMatch
        ? [exactMatch.hex, ...neighbors.map((item) => item.hex)]
        : [targetHex, ...neighbors.map((item) => item.hex)],
      cssSnippet: null,
    });
  }

  // 6. Space Conversion Request (including warm/cool shift)
  if (/(convert|oklch|rgb|hsl|hwb|cmyk|hex value)/i.test(lower)) {
    const fmts = getAllColorFormats(targetHex);
    const hsl = fmts.hsl;
    const adjustedHex = /warmer|warm/i.test(lower)
      ? rgbToHex(hslToRgb({ h: 32, s: Math.max(hsl.s, 55), l: hsl.l }))
      : /cooler|cool/i.test(lower)
        ? rgbToHex(hslToRgb({ h: 205, s: Math.max(hsl.s, 52), l: hsl.l }))
        : targetHex;
    const adjFmts = getAllColorFormats(adjustedHex);

    return finalize({
      mode: 'conversion',
      reply:
        (adjustedHex !== targetHex
          ? `Shifted ${targetHex} toward a ${/warm/i.test(lower) ? 'warmer' : 'cooler'} ${adjFmts.hsl.h}° anchor (${adjustedHex}). `
          : '') +
        `Exact conversions for ${adjustedHex}: HEX ${adjFmts.strings.hex} · RGB ${adjFmts.strings.rgb} · HSL ${adjFmts.strings.hsl} · HWB ${adjFmts.strings.hwb} · CMYK ${adjFmts.strings.cmyk} · OKLCH ${adjFmts.strings.oklch}.`,
      swatches: adjustedHex !== targetHex ? [targetHex, adjustedHex, ...cleanPalette.slice(0, 3)] : [targetHex, ...cleanPalette.slice(0, 4)],
      cssSnippet: null,
    });
  }

  // 7. Gradient Request
  if (/(gradient|linear|radial|backdrop)/i.test(lower)) {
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

  // 8. Multi-Surface WCAG Contrast Audit & Remediation
  if (/(contrast|wcag|readab|aa\b|aaa\b|text color|remediat)/i.test(lower)) {
    const vsWhite = contrastRatio(targetHex, '#FFFFFF');
    const vsDark = contrastRatio(targetHex, '#0B0F19');
    const vsPair = contrastRatio(targetHex, secondaryHex);
    const bestText = recommendedTextColor(targetHex);
    const needsFix = vsPair < 4.5;
    const remediated = needsFix ? adjustContrastColor(targetHex, secondaryHex, 4.5) : null;
    const fixNote = remediated
      ? ` Auto-remediated AA foreground on ${secondaryHex}: ${remediated} (${contrastRatio(remediated, secondaryHex).toFixed(2)}:1).`
      : '';

    return finalize({
      mode: 'contrast',
      reply:
        `WCAG contrast readout for ${targetHex}: ${vsWhite.toFixed(2)}:1 against pure white (${wcagLevel(vsWhite)}), ` +
        `${vsDark.toFixed(2)}:1 against Prizm dark (#0B0F19 — ${wcagLevel(vsDark)}), and ${vsPair.toFixed(2)}:1 vs ${secondaryHex} (${wcagLevel(vsPair)}). ` +
        `Recommended text color on ${targetHex} surfaces is ${bestText}.${fixNote}`,
      swatches: remediated ? [targetHex, bestText, secondaryHex, remediated] : [targetHex, bestText, secondaryHex],
      cssSnippet: null,
    });
  }

  // 9. Free Light/Dark CSS Design System Tokens
  if (isFreeCssDesignSystemIntent(lower)) {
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
  if (/(mood|palette|suggest|theme|harmon|warm|cool|pair|vibe)/i.test(lower)) {
    const synth = synthesizeMoodPalette(prompt);
    const turnNote = turnCount > 0 ? ` Building on our previous ${turnCount} turn(s):` : '';
    return finalize({
      mode: 'palette',
      reply: `${synth.themeName}:${turnNote} ${synth.rationale} Top pair contrast reaches ${contrastRatio(synth.colors[0], synth.colors[4]).toFixed(2)}:1.`,
      swatches: synth.colors,
      cssSnippet: null,
    });
  }

  // 10. General Context-Aware Studio Guidance
  const info = describeColor(targetHex);
  const harmonies = suggestHarmoniesForBase(targetHex);
  const suggested = harmonies.suggestions[0].colors;
  return finalize({
    mode: 'assistant',
    reply:
      `Inspecting your active color ${targetHex} (${info.summary}): recommended text color is ${recommendedTextColor(targetHex)}, ` +
      `with ${contrastRatio(targetHex, '#0B0F19').toFixed(2)}:1 contrast on dark backgrounds. ` +
      `Ask me to build an OKLCH 11-step ramp, compute Delta-E, audit & repair CVD collisions, match the nearest catalog pigment, check WCAG contrast, or output design tokens.`,
    swatches: suggested,
    cssSnippet: null,
  });
}
