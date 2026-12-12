import {
  adjustContrastColor,
  contrastRatio,
  hexToRgb,
  normalizeHex,
  oklabDistance,
  oklchToRgb,
  rgbToHex,
  rgbToOklab,
  simulateColorblindness,
} from './colorMath.ts';

/*
 * The Palette Grader: one engine, ten categories, weighted by what the palette is for.
 * Spec: docs/superpowers/specs/2026-12-12-product-split-and-palette-grader-design.md, sections 4 and 5.
 * Palette Maker shows it folded into four groups (always "general", roles guessed); the Design Studio
 * page shows all ten with the purpose and roles editable. Both read the same total.
 */

export type GradePurpose = 'general' | 'ui' | 'brand' | 'dataviz';

export type GradeRole =
  | 'background'
  | 'surface'
  | 'text'
  | 'primary'
  | 'accent'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'none';

export type GradeCategoryId =
  | 'complexity'
  | 'text'
  | 'controls'
  | 'coverage'
  | 'distinction'
  | 'vision'
  | 'tonal'
  | 'hue'
  | 'scales'
  | 'themes';

export type ComplexityLabel = 'Focused' | 'Structured' | 'High variety' | 'Overloaded';

export interface GradeCategory {
  id: GradeCategoryId;
  name: string;
  /** Points earned, to one decimal. */
  earned: number;
  /** The category's weight for this purpose. */
  possible: number;
  /** What was measured, in plain words. Empty when there's nothing to say. */
  notes: string[];
}

export type GradeGroupName = 'Contrast' | 'Distinction' | 'Structure' | 'Fit';

export interface GradeGroup {
  name: GradeGroupName;
  earned: number;
  possible: number;
}

export interface GradeFix {
  /** The color to change, or null when the fix adds a color. */
  from: string | null;
  to: string;
  role: GradeRole;
  reason: string;
  /** Points the whole grade gains with this one change. */
  gain: number;
}

export interface PaletteGradeResult {
  purpose: GradePurpose;
  colors: string[];
  roles: GradeRole[];
  score: number;
  letter: string;
  verdict: string;
  /** Required text pairs below WCAG AA, shown above the score. */
  wcagFailures: string[];
  fixes: GradeFix[];
  categories: GradeCategory[];
  groups: GradeGroup[];
  complexityLabel: ComplexityLabel;
  /** Why the letter was held down, if a hard rule did it. */
  caps: string[];
  stats: {
    bestContrast: number;
    readableCount: number;
    aaCount: number;
    aaaCount: number;
    totalPairs: number;
    /** 100 = no pair collapses under any simulated color vision deficiency. */
    cvdDistinctScore: number;
  };
}

export interface GradeOptions {
  purpose?: GradePurpose;
  /** One role per color, same order. Omit to guess. */
  roles?: GradeRole[];
}

export const GRADE_PURPOSES: { id: GradePurpose; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'ui', label: 'UI / design system' },
  { id: 'brand', label: 'Brand identity' },
  { id: 'dataviz', label: 'Data visualization' },
];

export const GRADE_ROLES: { id: GradeRole; label: string; uiOnly?: boolean }[] = [
  { id: 'background', label: 'Background' },
  { id: 'surface', label: 'Surface' },
  { id: 'text', label: 'Text' },
  { id: 'primary', label: 'Primary' },
  { id: 'accent', label: 'Accent' },
  { id: 'neutral', label: 'Neutral' },
  { id: 'success', label: 'Success', uiOnly: true },
  { id: 'warning', label: 'Warning', uiOnly: true },
  { id: 'danger', label: 'Danger', uiOnly: true },
  { id: 'none', label: 'No role' },
];

const CATEGORY_NAMES: Record<GradeCategoryId, string> = {
  complexity: 'Palette size and complexity',
  text: 'Text contrast',
  controls: 'Interface contrast',
  coverage: 'Functional coverage',
  distinction: 'Perceptual distinction',
  vision: 'Color-vision accessibility',
  tonal: 'Tonal range and hierarchy',
  hue: 'Hue and chroma coherence',
  scales: 'Color families and scales',
  themes: 'Theme flexibility',
};

const CATEGORY_ORDER: GradeCategoryId[] = [
  'complexity',
  'text',
  'controls',
  'coverage',
  'distinction',
  'vision',
  'tonal',
  'hue',
  'scales',
  'themes',
];

export const GRADE_WEIGHTS: Record<GradePurpose, Record<GradeCategoryId, number>> = {
  general: { complexity: 10, text: 16, controls: 10, coverage: 12, distinction: 10, vision: 10, tonal: 8, hue: 8, scales: 8, themes: 8 },
  ui: { complexity: 6, text: 18, controls: 12, coverage: 14, distinction: 8, vision: 8, tonal: 8, hue: 6, scales: 10, themes: 10 },
  brand: { complexity: 14, text: 12, controls: 4, coverage: 8, distinction: 12, vision: 8, tonal: 10, hue: 16, scales: 6, themes: 10 },
  dataviz: { complexity: 8, text: 8, controls: 6, coverage: 4, distinction: 22, vision: 22, tonal: 10, hue: 10, scales: 6, themes: 4 },
};

const GROUPS: { name: GradeGroupName; ids: GradeCategoryId[] }[] = [
  { name: 'Contrast', ids: ['text', 'controls'] },
  { name: 'Distinction', ids: ['distinction', 'vision'] },
  { name: 'Structure', ids: ['complexity', 'tonal', 'scales'] },
  { name: 'Fit', ids: ['coverage', 'hue', 'themes'] },
];

/** Comfortable swatch counts (data visualization counts distinct hues instead). */
const COMFORTABLE: Record<GradePurpose, [number, number]> = {
  general: [4, 7],
  ui: [6, 12],
  brand: [2, 5],
  dataviz: [5, 10],
};

/** Roles each purpose needs; status roles count half. */
const NEEDED_ROLES: Record<GradePurpose, GradeRole[]> = {
  general: ['background', 'text', 'primary', 'accent'],
  ui: ['background', 'surface', 'text', 'primary', 'accent', 'neutral'],
  brand: ['primary', 'accent', 'text', 'background'],
  dataviz: ['background', 'text'],
};
const UI_STATUS_ROLES: GradeRole[] = ['success', 'warning', 'danger'];

const CVD_MODES: { mode: string; label: string }[] = [
  { mode: 'deuteranopia', label: 'deuteranopia (red-green)' },
  { mode: 'protanopia', label: 'protanopia (red-green)' },
  { mode: 'tritanopia', label: 'tritanopia (blue-yellow)' },
];

/** Chroma under this reads as a neutral. */
const NEUTRAL_CHROMA = 0.045;

/** Score ceilings for the letter caps: C tops out at 73, D at 57, F at 41. */
const CAP_C = 73;
const CAP_D = 57;
const CAP_F = 41;

export function letterFor(score: number): string {
  return score >= 88 ? 'A' : score >= 74 ? 'B' : score >= 58 ? 'C' : score >= 42 ? 'D' : 'F';
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

interface Lch {
  L: number;
  C: number;
  H: number;
}

function lch(hex: string): Lch {
  const lab = rgbToOklab(hexToRgb(hex));
  const C = Math.hypot(lab.a, lab.b);
  const H = C < 1e-6 ? 0 : (((Math.atan2(lab.b, lab.a) * 180) / Math.PI) % 360 + 360) % 360;
  return { L: lab.L, C, H };
}

const hueGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

/** Groups chromatic colors whose hues sit within 30° of a neighbor. */
function hueFamilies(indexes: number[], info: Lch[]): number[][] {
  const sorted = [...indexes].sort((a, b) => info[a].H - info[b].H);
  const families: number[][] = [];
  for (const i of sorted) {
    const last = families[families.length - 1];
    if (last && hueGap(info[last[last.length - 1]].H, info[i].H) <= 30) last.push(i);
    else families.push([i]);
  }
  // The hue circle wraps: join the last family onto the first when they touch across 0°.
  if (families.length > 1) {
    const first = families[0];
    const last = families[families.length - 1];
    if (hueGap(info[last[last.length - 1]].H, info[first[0]].H) <= 30) {
      families[0] = [...last, ...first];
      families.pop();
    }
  }
  return families;
}

/**
 * Guesses a role for each color: the background is the lighter or darker end (whichever has a
 * close neighbor to act as its surface, or the less colorful one), text is the color that reads
 * best on it, primary and accent are the most colorful of the rest. On UI palettes, reds, ambers
 * and greens left over become status colors.
 */
export function guessGradeRoles(colorsIn: unknown, purpose: GradePurpose = 'general'): GradeRole[] {
  const colors = cleanColors(colorsIn);
  const n = colors.length;
  const roles: GradeRole[] = new Array(n).fill('none');
  if (n === 0) return roles;
  const info = colors.map(lch);
  const byL = colors.map((_, i) => i).sort((a, b) => info[a].L - info[b].L);
  if (n === 1) return ['primary'];

  const dark = byL[0];
  const light = byL[n - 1];
  const darkNext = oklabDistance(colors[dark], colors[byL[1]]);
  const lightNext = oklabDistance(colors[light], colors[byL[n - 2]]);
  let bg: number;
  if (Math.abs(info[dark].C - info[light].C) > 0.04) bg = info[dark].C < info[light].C ? dark : light;
  else bg = n >= 3 && lightNext < darkNext ? light : dark;
  roles[bg] = 'background';

  const rest = () => colors.map((_, i) => i).filter((i) => roles[i] === 'none');
  const text = rest().sort((a, b) => contrastRatio(colors[b], colors[bg]) - contrastRatio(colors[a], colors[bg]))[0];
  roles[text] = 'text';

  // A surface sits close to the background, and the text still reads on it.
  if (n >= 4) {
    const nearest = rest().sort((a, b) => oklabDistance(colors[a], colors[bg]) - oklabDistance(colors[b], colors[bg]))[0];
    if (
      nearest !== undefined &&
      oklabDistance(colors[nearest], colors[bg]) < 0.16 &&
      contrastRatio(colors[nearest], colors[bg]) < 3 &&
      contrastRatio(colors[text], colors[nearest]) >= 4.5
    ) roles[nearest] = 'surface';
  }

  // The primary carries labels, so prefer the most colorful color that the text or background reads on.
  const label = (i: number) => Math.max(contrastRatio(colors[i], colors[text]), contrastRatio(colors[i], colors[bg]));
  const chromatic = rest()
    .filter((i) => info[i].C >= NEUTRAL_CHROMA)
    .sort((a, b) => (label(b) >= 4.5 ? 1 : 0) - (label(a) >= 4.5 ? 1 : 0) || info[b].C - info[a].C);
  if (chromatic[0] !== undefined) roles[chromatic[0]] = 'primary';
  for (const i of chromatic.slice(1)) {
    if (purpose === 'ui') {
      const h = info[i].H;
      if (!roles.includes('danger') && (h < 40 || h >= 345)) { roles[i] = 'danger'; continue; }
      if (!roles.includes('warning') && h >= 55 && h < 100) { roles[i] = 'warning'; continue; }
      if (!roles.includes('success') && h >= 125 && h < 170) { roles[i] = 'success'; continue; }
    }
    roles[i] = 'accent';
  }
  for (const i of rest()) roles[i] = info[i].C < NEUTRAL_CHROMA ? 'neutral' : roles.includes('primary') ? 'accent' : 'primary';
  return roles;
}

function cleanColors(input: unknown): string[] {
  return (Array.isArray(input) ? input : []).map((c) => normalizeHex(c)).filter(Boolean) as string[];
}

/** A color moved in OKLCH lightness by `dL` (keeping hue and chroma), as hex. */
function shiftLightness(hex: string, dL: number): string {
  const c = lch(hex);
  return rgbToHex(oklchToRgb({ l: Math.max(0, Math.min(100, (c.L + dL) * 100)), c: c.C, h: c.H }));
}

/**
 * Grades a palette for a purpose. Roles default to a guess; pass them to grade the palette as the
 * person intends to use it.
 */
export function gradePaletteFull(colorsIn: unknown, options: GradeOptions = {}): PaletteGradeResult {
  return gradeInternal(cleanColors(colorsIn), options, true);
}

function gradeInternal(colors: string[], options: GradeOptions, withFixes: boolean): PaletteGradeResult {
  const purpose: GradePurpose = options.purpose ?? 'general';
  const n = colors.length;
  const weights = GRADE_WEIGHTS[purpose];
  const roles: GradeRole[] =
    options.roles && options.roles.length === n ? [...options.roles] : guessGradeRoles(colors, purpose);
  const info = colors.map(lch);
  const first = (role: GradeRole) => {
    const i = roles.indexOf(role);
    return i >= 0 ? colors[i] : null;
  };
  const all = (role: GradeRole) => colors.filter((_, i) => roles[i] === role);
  const bg = first('background');
  const surface = first('surface');
  const text = first('text');
  const primary = first('primary');
  const accents = all('accent');

  // Pair statistics shared by several categories.
  let bestContrast = 1;
  let aaCount = 0;
  let aaaCount = 0;
  let totalPairs = 0;
  const hasPartner = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const r = contrastRatio(colors[i], colors[j]);
      totalPairs += 1;
      bestContrast = Math.max(bestContrast, r);
      if (r >= 4.5) aaCount += 1;
      if (r >= 7) aaaCount += 1;
      if (r >= 4.5) { hasPartner[i] = 1; hasPartner[j] = 1; }
    }
  }

  if (n < 2) {
    return emptyResult(purpose, colors, roles);
  }

  const ratios = {} as Record<GradeCategoryId, number>;
  const notes = {} as Record<GradeCategoryId, string[]>;
  for (const id of CATEGORY_ORDER) notes[id] = [];
  const wcagFailures: string[] = [];
  const caps: string[] = [];

  // 1. Size and complexity.
  const chromaticIdx = colors.map((_, i) => i).filter((i) => info[i].C >= NEUTRAL_CHROMA);
  const families = hueFamilies(chromaticIdx, info);
  const [lo, hi] = COMFORTABLE[purpose];
  const counted = purpose === 'dataviz' ? families.length : n;
  const unit = purpose === 'dataviz' ? 'hues' : 'colors';
  let size = 1;
  if (counted < lo) size = clamp01(1 - 0.25 * (lo - counted));
  else if (counted > hi) size = clamp01(1 - 0.12 * (counted - hi));
  const roleless = roles.filter((r) => r === 'none').length;
  ratios.complexity = clamp01(size - 0.1 * roleless);
  const complexityLabel: ComplexityLabel =
    counted < lo ? 'Focused' : counted <= hi ? 'Structured' : counted <= hi + 2 ? 'High variety' : 'Overloaded';
  if (counted < lo) notes.complexity.push(`${counted} ${unit}; ${lo} to ${hi} is comfortable for this purpose.`);
  else if (counted > hi) notes.complexity.push(`${counted} ${unit} is more than the ${lo} to ${hi} that's comfortable here.`);
  else notes.complexity.push(`${counted} ${unit}, inside the comfortable ${lo} to ${hi}.`);
  if (purpose !== 'dataviz') notes.complexity.push(`${families.length} hue ${families.length === 1 ? 'family' : 'families'}.`);
  if (roleless > 0) notes.complexity.push(`${roleless} ${roleless === 1 ? 'color has' : 'colors have'} no role.`);

  // 2. Text contrast on the pairs the roles need.
  const textPairs: { label: string; fg: string; bg: string }[] = [];
  if (text && bg) textPairs.push({ label: 'Text on background', fg: text, bg });
  if (text && surface) textPairs.push({ label: 'Text on surface', fg: text, bg: surface });
  if (primary && (text || bg)) {
    const label = [text, bg]
      .filter((c): c is string => Boolean(c))
      .sort((a, b) => contrastRatio(b, primary) - contrastRatio(a, primary))[0];
    textPairs.push({ label: 'Label on primary', fg: label, bg: primary });
  }
  if (!text) {
    ratios.text = 0;
    notes.text.push('No color is set as text.');
    wcagFailures.push('No text color: give one color the text role.');
  } else {
    let sum = 0;
    for (const p of textPairs) {
      const r = contrastRatio(p.fg, p.bg);
      sum += r >= 7 ? 1 : r >= 4.5 ? 0.9 : r >= 3 ? 0.4 : 0.1 * (r - 1);
      const level = r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'large text only' : 'fails';
      notes.text.push(`${p.label}: ${r.toFixed(2)}:1 (${level}).`);
      if (r < 4.5) wcagFailures.push(`${p.label} is ${r.toFixed(2)}:1 (${p.fg} on ${p.bg}); body text needs 4.5:1.`);
    }
    ratios.text = textPairs.length ? sum / textPairs.length : 0;
  }

  // 3. Interface contrast: boundaries the roles imply, 3:1.
  const uiPairs: { label: string; a: string; b: string }[] = [];
  if (bg) {
    if (primary) uiPairs.push({ label: 'Primary against background', a: primary, b: bg });
    if (primary && surface) uiPairs.push({ label: 'Primary against surface (focus rings)', a: primary, b: surface });
    for (const a of accents.slice(0, 2)) uiPairs.push({ label: `Accent ${a} against background`, a, b: bg });
    for (const s of UI_STATUS_ROLES.map(first).filter((c): c is string => Boolean(c))) uiPairs.push({ label: `${s} against background`, a: s, b: bg });
  }
  if (uiPairs.length === 0) {
    ratios.controls = bg ? 1 : 0;
    notes.controls.push(bg ? 'No interface colors to check.' : 'No background set.');
  } else {
    let sum = 0;
    for (const p of uiPairs) {
      const r = contrastRatio(p.a, p.b);
      sum += clamp01((r - 1) / 2);
      if (r < 3) notes.controls.push(`${p.label}: ${r.toFixed(2)}:1, under the 3:1 for controls and icons.`);
    }
    ratios.controls = sum / uiPairs.length;
    if (notes.controls.length === 0) notes.controls.push('Every control and icon color reaches 3:1.');
  }

  // 4. Functional coverage.
  const needed = NEEDED_ROLES[purpose];
  let have = needed.filter((r) => roles.includes(r)).length;
  let of = needed.length;
  if (purpose === 'ui') {
    have += UI_STATUS_ROLES.filter((r) => roles.includes(r)).length * 0.5;
    of += UI_STATUS_ROLES.length * 0.5;
  }
  ratios.coverage = of ? have / of : 1;
  const missing = needed.filter((r) => !roles.includes(r));
  if (purpose === 'ui') missing.push(...UI_STATUS_ROLES.filter((r) => !roles.includes(r)));
  notes.coverage.push(missing.length ? `Missing: ${missing.join(', ')}.` : 'Every role this purpose needs has a color.');

  // 5. Perceptual distinction. A deliberate background and surface pair may sit close.
  let minD = Infinity;
  let minPair: [number, number] = [0, 1];
  let sumD = 0;
  let pairsD = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = oklabDistance(colors[i], colors[j]);
      sumD += d;
      pairsD += 1;
      const quiet = (roles[i] === 'background' && roles[j] === 'surface') || (roles[i] === 'surface' && roles[j] === 'background');
      if (quiet && d >= 0.012) continue;
      if (d < minD) { minD = d; minPair = [i, j]; }
    }
  }
  const target = purpose === 'dataviz' ? 0.1 : 0.06;
  const avgD = sumD / pairsD;
  ratios.distinction = minD === Infinity ? 1 : 0.7 * clamp01((minD - 0.012) / (target - 0.012)) + 0.3 * clamp01((avgD - 0.05) / 0.15);
  const nearDuplicate = minD < 0.012;
  if (minD === Infinity) notes.distinction.push('Only a background and its surface; nothing else to tell apart.');
  else if (nearDuplicate) notes.distinction.push(`${colors[minPair[0]]} and ${colors[minPair[1]]} look almost identical.`);
  else if (minD < 0.02) notes.distinction.push(`${colors[minPair[0]]} and ${colors[minPair[1]]} are very close; don't give them different meanings.`);
  else notes.distinction.push(`The closest pair is ${colors[minPair[0]]} and ${colors[minPair[1]]} (difference ${minD.toFixed(3)}).`);

  // 6. Color vision: pairs distinct normally that collapse under simulation (Machado 2009, full severity).
  let worstLoss = 0;
  let cvdIssue: { a: string; b: string; label: string } | null = null;
  for (const { mode, label } of CVD_MODES) {
    const sim = colors.map((c) => simulateColorblindness(c, mode));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const normal = oklabDistance(colors[i], colors[j]);
        if (normal < 0.06) continue;
        const loss = 1 - Math.min(1, oklabDistance(sim[i], sim[j]) / Math.max(0.06, normal * 0.5));
        if (loss > worstLoss) { worstLoss = loss; cvdIssue = { a: colors[i], b: colors[j], label }; }
      }
    }
  }
  ratios.vision = 1 - worstLoss;
  const cvdCollapse = worstLoss >= 0.6;
  if (cvdIssue && worstLoss >= 0.3) {
    notes.vision.push(`${cvdIssue.a} and ${cvdIssue.b} look ${cvdCollapse ? 'the same' : 'very similar'} with ${cvdIssue.label}.`);
  } else notes.vision.push('No pair blurs together under red-green or blue-yellow color blindness.');
  notes.vision.push('Simulated at full severity; milder forms blur less.');

  // 7. Tonal range: lightness span, light/mid/dark coverage, no clustering.
  const Ls = info.map((c) => c.L);
  const span = Math.max(...Ls) - Math.min(...Ls);
  const bands = [Ls.some((l) => l < 0.4), Ls.some((l) => l >= 0.4 && l <= 0.72), Ls.some((l) => l > 0.72)];
  const bandCount = bands.filter(Boolean).length;
  const crowd = Math.max(
    Ls.filter((l) => l < 0.4).length,
    Ls.filter((l) => l >= 0.4 && l <= 0.72).length,
    Ls.filter((l) => l > 0.72).length
  ) / n;
  ratios.tonal = 0.5 * clamp01(span / 0.6) + 0.3 * (bandCount / 3) + 0.2 * clamp01((1 - crowd) / 0.5 + (n <= 2 ? 1 : 0));
  notes.tonal.push(`Lightness spans ${Math.round(span * 100)} of 100.`);
  const absent = ['dark', 'mid', 'light'].filter((_, i) => !bands[i]);
  if (absent.length) notes.tonal.push(`No ${absent.join(' or ')} tones.`);
  if (n >= 4 && crowd > 0.7) notes.tonal.push('Most colors sit at one lightness, so nothing leads.');

  // 8. Hue and chroma coherence (diagnostic: a deliberate clash can still score well).
  if (chromaticIdx.length === 0) {
    ratios.hue = 1;
    notes.hue.push('All neutrals: nothing to clash.');
  } else {
    const chromas = chromaticIdx.map((i) => info[i].C).sort((a, b) => a - b);
    const median = chromas[Math.floor(chromas.length / 2)];
    const outliers = chromaticIdx.filter((i) => info[i].C > median * 2.2 || info[i].C < median * 0.4);
    const relation = hueRelation(families.map((f) => f.map((i) => info[i].H)));
    ratios.hue = 0.6 * (1 - outliers.length / chromaticIdx.length) + 0.4 * (relation ? 1 : 0.55);
    notes.hue.push(relation ? `The hues read as ${relation}.` : 'The hues follow no common relation; fine if the clash is the point.');
    if (outliers.length) notes.hue.push(`${outliers.map((i) => colors[i]).join(', ')} ${outliers.length === 1 ? 'is' : 'are'} far more or less vivid than the rest.`);
  }

  // 9. Families and scales: even lightness steps and hue drifting one way.
  const scaleFamilies = [...families, colors.map((_, i) => i).filter((i) => info[i].C < NEUTRAL_CHROMA)].filter((f) => f.length >= 3);
  if (scaleFamilies.length === 0) {
    ratios.scales = 1;
    notes.scales.push('No family has three or more shades to judge.');
  } else {
    let sum = 0;
    for (const fam of scaleFamilies) {
      const sorted = [...fam].sort((a, b) => info[a].L - info[b].L);
      const steps = sorted.slice(1).map((i, k) => info[i].L - info[sorted[k]].L);
      const mean = steps.reduce((s, v) => s + v, 0) / steps.length;
      const sd = Math.sqrt(steps.reduce((s, v) => s + (v - mean) ** 2, 0) / steps.length);
      const even = mean > 0 ? clamp01(1 - sd / mean / 1.2) : 0;
      const turns = sorted.slice(1).map((i, k) => {
        const d = ((info[i].H - info[sorted[k]].H + 540) % 360) - 180;
        return Math.abs(d) < 3 || info[i].C < NEUTRAL_CHROMA ? 0 : Math.sign(d);
      }).filter((s) => s !== 0);
      const oneWay = turns.every((s) => s === turns[0]);
      sum += 0.7 * even + 0.3 * (oneWay ? 1 : 0.3);
      if (even < 0.6) notes.scales.push(`The steps between ${sorted.map((i) => colors[i]).join(', ')} are uneven.`);
      if (!oneWay) notes.scales.push(`The hue zigzags across ${sorted.map((i) => colors[i]).join(', ')}.`);
    }
    ratios.scales = sum / scaleFamilies.length;
    if (notes.scales.length === 0) notes.scales.push('Each family steps evenly in lightness and keeps its hue.');
  }

  // 10. Themes: does text still read with the background at the palette's other end?
  if (!bg) {
    ratios.themes = 0;
    notes.themes.push('No background set.');
  } else {
    const byL = colors.map((_, i) => i).sort((a, b) => info[a].L - info[b].L);
    const bgIsDark = lch(bg).L < 0.5;
    const alt = colors[bgIsDark ? byL[n - 1] : byL[0]];
    const altText = colors.filter((c) => c !== alt).sort((a, b) => contrastRatio(b, alt) - contrastRatio(a, alt))[0];
    const r = contrastRatio(altText, alt);
    ratios.themes = r >= 4.5 ? 1 : r >= 3 ? 0.55 : clamp01((r - 1) / 4);
    notes.themes.push(
      `On ${alt} as a ${bgIsDark ? 'light' : 'dark'} background, the best text is ${altText} at ${r.toFixed(2)}:1${r >= 4.5 ? '' : ', under 4.5:1'}.`
    );
  }

  const categories: GradeCategory[] = CATEGORY_ORDER.map((id) => ({
    id,
    name: CATEGORY_NAMES[id],
    earned: round1(weights[id] * clamp01(ratios[id])),
    possible: weights[id],
    notes: notes[id],
  }));
  let score = categories.reduce((s, c) => s + weights[c.id] * clamp01(ratios[c.id]), 0);

  // Hard rules.
  if (bestContrast < 3) {
    score = Math.min(score, CAP_F);
    caps.push('No two colors reach 3:1, so nothing in the palette can carry text.');
  }
  if (nearDuplicate) {
    score = Math.min(score, CAP_D);
    caps.push('Two colors are near-duplicates, which holds the grade at D.');
  }
  if (wcagFailures.length) {
    score = Math.min(score, CAP_C);
    caps.push('A required text pair fails WCAG AA, which holds the grade at C.');
  }
  if (cvdCollapse) {
    score = Math.min(score, CAP_C);
    caps.push('A pair collapses for colorblind viewers, which holds the grade at C.');
  }
  score = Math.round(Math.max(0, Math.min(100, score)));
  const letter = letterFor(score);

  const groups: GradeGroup[] = GROUPS.map((g) => ({
    name: g.name,
    earned: round1(g.ids.reduce((s, id) => s + weights[id] * clamp01(ratios[id]), 0)),
    possible: g.ids.reduce((s, id) => s + weights[id], 0),
  }));

  const result: PaletteGradeResult = {
    purpose,
    colors,
    roles,
    score,
    letter,
    verdict: verdictFor(letter, wcagFailures.length > 0, bestContrast),
    wcagFailures,
    fixes: [],
    categories,
    groups,
    complexityLabel,
    caps,
    stats: {
      bestContrast: Number(bestContrast.toFixed(2)),
      readableCount: hasPartner.filter((v) => v === 1).length,
      aaCount,
      aaaCount,
      totalPairs,
      cvdDistinctScore: Math.round((1 - worstLoss) * 100),
    },
  };
  if (withFixes) {
    result.fixes = findFixes(result, { bg, surface, text, primary, cvdIssue, nearPair: nearDuplicate || minD < 0.02 ? minPair : null });
  }
  return result;
}

function hueRelation(familyHues: number[][]): string | null {
  const centers = familyHues.map((hs) => hs.reduce((s, h) => s + h, 0) / hs.length);
  if (centers.length <= 1) return 'one hue family';
  const spread = Math.max(...familyHues.flat()) - Math.min(...familyHues.flat());
  if (centers.length === 2) {
    const gap = hueGap(centers[0], centers[1]);
    if (gap >= 150) return 'complementary';
    if (gap <= 75) return 'analogous';
    return null;
  }
  if (spread <= 100) return 'analogous';
  if (centers.length === 3) {
    const gaps = [hueGap(centers[0], centers[1]), hueGap(centers[1], centers[2]), hueGap(centers[0], centers[2])];
    if (gaps.every((g) => g >= 90)) return 'triadic';
    if (gaps.some((g) => g >= 150)) return 'split complementary';
  }
  return null;
}

function verdictFor(letter: string, failsText: boolean, bestContrast: number): string {
  if (bestContrast < 3) return 'Good for decoration, but no color pair is strong enough for text.';
  if (letter === 'A') return 'Ready to use: readable, distinct and well balanced for its purpose.';
  if (letter === 'B') return 'Solid palette with a few gaps worth fixing.';
  if (failsText) return 'Usable with care: fix the text contrast below before using it for reading.';
  if (letter === 'C') return 'Usable with care: the fixes below would lift it most.';
  if (letter === 'D') return 'Hard to use as it is: colors blur together or contrast is weak.';
  return 'Not ready: text contrast and color separation both need work.';
}

function findFixes(
  base: PaletteGradeResult,
  ctx: {
    bg: string | null;
    surface: string | null;
    text: string | null;
    primary: string | null;
    cvdIssue: { a: string; b: string; label: string } | null;
    nearPair: [number, number] | null;
  }
): GradeFix[] {
  const { colors, roles, purpose } = base;
  const candidates: Omit<GradeFix, 'gain'>[] = [];
  const push = (from: string | null, to: string, role: GradeRole, reason: string) => {
    if (from && from === to) return;
    if (candidates.some((c) => c.from === from && c.to === to)) return;
    candidates.push({ from, to, role, reason });
  };
  const { bg, surface, text, primary } = ctx;

  if (bg && !text) push(null, adjustContrastColor(bg, bg, 7), 'text', 'Adds a text color that reads on the background.');
  if (bg && text) {
    const darkest = [bg, surface].filter((c): c is string => Boolean(c)).sort((a, b) => contrastRatio(text, a) - contrastRatio(text, b))[0];
    if (contrastRatio(text, darkest) < 7) push(text, adjustContrastColor(text, darkest, 7), 'text', `Text reaches 7:1 on ${darkest}.`);
  }
  if (primary && (text || bg)) {
    const label = [text, bg].filter((c): c is string => Boolean(c)).sort((a, b) => contrastRatio(b, primary) - contrastRatio(a, primary))[0];
    if (contrastRatio(label, primary) < 4.5) push(primary, adjustContrastColor(primary, label, 4.5), 'primary', `Labels on the primary reach 4.5:1.`);
  }
  if (primary && bg && contrastRatio(primary, bg) < 3) push(primary, adjustContrastColor(primary, bg, 3), 'primary', 'The primary reaches 3:1 against the background.');
  if (ctx.nearPair) {
    const [i, j] = ctx.nearPair;
    const move = roles[j] === 'background' || roles[j] === 'text' ? i : j;
    const dir = lch(colors[move]).L < 0.5 ? -0.1 : 0.1;
    push(colors[move], shiftLightness(colors[move], dir), roles[move], `Moves it clear of ${colors[move === i ? j : i]}.`);
  }
  if (ctx.cvdIssue) {
    const { a, b } = ctx.cvdIssue;
    const dir = lch(b).L >= lch(a).L ? 0.12 : -0.12;
    push(b, shiftLightness(b, dir), roles[colors.indexOf(b)], `A lightness gap keeps it apart from ${a} for colorblind viewers.`);
  }

  const fixes: GradeFix[] = [];
  for (const c of candidates) {
    const nextColors = c.from ? colors.map((x) => (x === c.from ? c.to : x)) : [...colors, c.to];
    const nextRoles = c.from ? roles : [...roles, c.role];
    const next = gradeInternal(nextColors, { purpose, roles: nextRoles }, false);
    const gain = next.score - base.score;
    if (gain > 0) fixes.push({ ...c, gain });
  }
  return fixes.sort((a, b) => b.gain - a.gain).slice(0, 3);
}

function emptyResult(purpose: GradePurpose, colors: string[], roles: GradeRole[]): PaletteGradeResult {
  const weights = GRADE_WEIGHTS[purpose];
  return {
    purpose,
    colors,
    roles,
    score: 0,
    letter: 'F',
    verdict: 'Add at least 2 colors to grade the palette.',
    wcagFailures: [],
    fixes: [],
    categories: CATEGORY_ORDER.map((id) => ({ id, name: CATEGORY_NAMES[id], earned: 0, possible: weights[id], notes: [] })),
    groups: GROUPS.map((g) => ({ name: g.name, earned: 0, possible: g.ids.reduce((s, id) => s + weights[id], 0) })),
    complexityLabel: 'Focused',
    caps: [],
    stats: { bestContrast: 1, readableCount: 0, aaCount: 0, aaaCount: 0, totalPairs: 0, cvdDistinctScore: 0 },
  };
}
