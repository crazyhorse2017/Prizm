import type { HarmonyMoodSuggestion, HarmonyMoodSwatch, HarmonyType } from '../types/prizm';
import {
  clamp,
  gamutMapOklchToSrgb,
  hexToHsl,
  hexToRgb,
  normalizeHex,
  normalizeHue,
  rgbToOklch,
} from './colorMath';

export const HARMONY_MOOD_PRESETS: Array<{ label: string; description: string }> = [
  { label: 'Corporate Tech', description: 'Crisp slate anchors paired with high-trust UI accents' },
  { label: 'Sunset Vibes', description: 'Warm dusk gradients blending amber, coral, and twilight violet' },
  { label: 'Minimalist Zen', description: 'Restrained stone neutrals and calm low-chroma highlights' },
  { label: 'Editorial Luxury', description: 'Deep obsidian grounds accented by warm metallic tones' },
  { label: 'Neo-Brutalist', description: 'High-contrast graphic ink and bold interactive chroma' },
  { label: 'Botanical Calm', description: 'Organic sage, mineral mist, and earthy clay equilibrium' },
];

const VALID_HARMONIES: HarmonyType[] = [
  'monochromatic',
  'analogous',
  'complementary',
  'split-complementary',
  'triadic',
  'tetradic',
];

function fromOklch(l: number, c: number, h: number): string {
  return gamutMapOklchToSrgb({
    l: clamp(l, 8, 97),
    c: clamp(c, 0, 0.28),
    h: normalizeHue(h),
  }).hex;
}

export function buildDeterministicMoodSuggestion(
  baseColorInput: string,
  moodInput: string
): HarmonyMoodSuggestion {
  const baseColor = normalizeHex(baseColorInput);
  const mood = moodInput.trim() || 'Corporate Tech';
  const m = mood.toLowerCase();
  const baseOklch = rgbToOklch(hexToRgb(baseColor));
  const baseHsl = hexToHsl(baseColor);

  let recommendedHarmony: HarmonyType = 'split-complementary';
  let moodTitle = `${mood} — Anchored in ${baseColor}`;
  let trendInsight = '';
  let swatches: HarmonyMoodSwatch[] = [];

  if (m.includes('corporate') || m.includes('tech') || m.includes('saas')) {
    recommendedHarmony = 'split-complementary';
    moodTitle = 'Corporate Tech Precision';
    trendInsight = `Modern enterprise SaaS trends pair high-trust chromatic anchors like ${baseColor} (${baseOklch.h}° OKLCH) with deep slate-navy surfaces and crisp ice-neutral readability.`;
    swatches = [
      {
        hex: fromOklch(18, 0.025, 248),
        name: 'Obsidian Slate',
        role: 'Canvas Surface',
        reason: 'Cool ultra-dark ground maximizing focus and card hierarchy.',
      },
      {
        hex: fromOklch(28, 0.032, baseOklch.h),
        name: 'Tinted Graphite',
        role: 'Elevated Card',
        reason: 'Subtly tinted toward your base hue for cohesive elevation.',
      },
      {
        hex: baseColor,
        name: 'Primary Signal',
        role: 'Base Anchor',
        reason: 'Your chosen base color driving CTAs and active brand states.',
      },
      {
        hex: fromOklch(clamp(baseOklch.l + 8, 56, 78), Math.max(0.09, baseOklch.c * 0.85), baseOklch.h + 150),
        name: 'Analytical Accent',
        role: 'Secondary Signal',
        reason: 'Split-complementary counterweight for charts and status badges.',
      },
      {
        hex: fromOklch(95, 0.008, 240),
        name: 'Porcelain UI Ink',
        role: 'Primary Text',
        reason: 'Neutral crisp white-slate ensuring AAA contrast on dark surfaces.',
      },
    ];
  } else if (m.includes('sunset') || m.includes('dusk') || m.includes('vibe') || m.includes('warm')) {
    recommendedHarmony = 'analogous';
    moodTitle = 'Sunset Horizon Vibes';
    trendInsight = `Editorial and lifestyle UI trends favor glowing OKLCH analogous sweeps bridging ${baseColor} with terracotta warmth and twilight plum depth.`;
    const warmAnchor = baseOklch.h < 90 || baseOklch.h > 315 ? baseOklch.h : 28;
    swatches = [
      {
        hex: fromOklch(22, 0.055, 295),
        name: 'Twilight Plum',
        role: 'Dusk Backdrop',
        reason: 'Deep violet-indigo horizon tone grounding bright sunset highlights.',
      },
      {
        hex: baseColor,
        name: 'Chosen Horizon',
        role: 'Base Anchor',
        reason: 'Primary focal pigment anchoring the sunset gradient rhythm.',
      },
      {
        hex: fromOklch(68, 0.16, warmAnchor + 22),
        name: 'Solar Apricot',
        role: 'Warm Midtone',
        reason: 'Radiant golden-amber bridge for glowing banners and badges.',
      },
      {
        hex: fromOklch(82, 0.12, warmAnchor + 55),
        name: 'Golden Haze',
        role: 'Highlight Accent',
        reason: 'Soft sunlit gold lifting cards and micro-interactions.',
      },
      {
        hex: fromOklch(96, 0.015, 55),
        name: 'Alabaster Cream',
        role: 'Editorial Paper',
        reason: 'Warm bone paper tone replacing sterile pure white.',
      },
    ];
  } else if (m.includes('minimal') || m.includes('zen') || m.includes('calm') || m.includes('clean')) {
    recommendedHarmony = 'monochromatic';
    moodTitle = 'Minimalist Zen Balance';
    trendInsight = `Quiet-luxury digital design strips away high chroma in favor of tactile mineral neutrals surrounding a single restrained focal hue (${baseColor}).`;
    swatches = [
      {
        hex: fromOklch(96, 0.008, baseOklch.h),
        name: 'Washi Stone',
        role: 'Light Canvas',
        reason: 'Tactile off-white surface with whisper-soft hue harmony.',
      },
      {
        hex: fromOklch(88, 0.015, baseOklch.h),
        name: 'Pebble Mist',
        role: 'Soft Surface',
        reason: 'Gentle divider and card background tier.',
      },
      {
        hex: fromOklch(64, Math.min(0.06, Math.max(0.02, baseOklch.c * 0.45)), baseOklch.h + 18),
        name: 'Muted Bamboo',
        role: 'Supporting Neutral',
        reason: 'Low-chroma companion softening visual contrast transitions.',
      },
      {
        hex: baseColor,
        name: 'Focal Stone',
        role: 'Base Accent',
        reason: 'Used sparingly (10% rule) for intentional interactive focus.',
      },
      {
        hex: fromOklch(24, 0.014, baseOklch.h),
        name: 'Sumi Ink',
        role: 'Typography Ink',
        reason: 'Warm charcoal ink for serene, high-legibility copy.',
      },
    ];
  } else if (m.includes('brutal') || m.includes('bold') || m.includes('kinetic')) {
    recommendedHarmony = 'triadic';
    moodTitle = 'Neo-Brutalist Kinetic';
    trendInsight = `Bold interactive web trends combine ink-black borders and high-chroma triadic accents anchored to ${baseColor} (${baseHsl.h}°).`;
    swatches = [
      {
        hex: '#0B0F19',
        name: 'Carbon Ink',
        role: 'Primary Ink & Border',
        reason: 'Graphic high-contrast frame typical of neo-brutalist cards.',
      },
      {
        hex: baseColor,
        name: 'Base Voltage',
        role: 'Primary Hero Fill',
        reason: 'Your anchor pigment commanding immediate focal attention.',
      },
      {
        hex: fromOklch(76, 0.17, baseOklch.h + 120),
        name: 'Triadic Counter',
        role: 'Secondary Accent',
        reason: '+120° equilateral chroma burst for stickers and pills.',
      },
      {
        hex: fromOklch(68, 0.18, baseOklch.h + 240),
        name: 'Electric Third',
        role: 'Highlight Tag',
        reason: '+240° triadic balance sustaining playful visual tension.',
      },
      {
        hex: '#FAF8F5',
        name: 'Raw Poster Stock',
        role: 'Background Surface',
        reason: 'Crisp matte paper canvas letting bold colors pop cleanly.',
      },
    ];
  } else {
    recommendedHarmony = baseOklch.c >= 0.12 ? 'complementary' : 'analogous';
    moodTitle = `${mood.slice(0, 32)} Harmony`;
    trendInsight = `Perceptual OKLCH trend synthesis for "${mood}" built around ${baseColor} (L=${baseOklch.l}%, C=${baseOklch.c}) with calibrated light/dark hierarchy.`;
    swatches = [
      {
        hex: fromOklch(18, 0.028, baseOklch.h),
        name: 'Deep Foundation',
        role: 'Background',
        reason: 'Low-luminance anchor tinted to your base color family.',
      },
      {
        hex: fromOklch(34, 0.045, baseOklch.h + 25),
        name: 'Structural Midtone',
        role: 'Card Surface',
        reason: 'Analogous shadow layer separating containers from canvas.',
      },
      {
        hex: baseColor,
        name: 'Anchored Base',
        role: 'Primary Accent',
        reason: 'Selected base color driving key interactive controls.',
      },
      {
        hex: fromOklch(clamp(baseOklch.l + 6, 52, 76), Math.max(0.08, baseOklch.c * 0.9), baseOklch.h + 180),
        name: 'Complementary Lift',
        role: 'Secondary Accent',
        reason: '180° chromatic counterpoint for visual balance and focal emphasis.',
      },
      {
        hex: fromOklch(94, 0.012, baseOklch.h),
        name: 'Luminance Ink',
        role: 'Text / Highlight',
        reason: 'High-value tint ensuring crisp typography legibility.',
      },
    ];
  }

  return {
    baseColor,
    moodTitle,
    trendInsight,
    recommendedHarmony,
    colors: swatches,
    source: 'math',
  };
}

export function sanitizeMoodSuggestionResponse(
  raw: unknown,
  baseColorInput: string,
  moodInput: string,
  source: 'gemini' | 'math'
): HarmonyMoodSuggestion {
  const baseColor = normalizeHex(baseColorInput);
  const fallback = buildDeterministicMoodSuggestion(baseColor, moodInput);
  if (!raw || typeof raw !== 'object') {
    return { ...fallback, source };
  }

  const obj = raw as Record<string, unknown>;
  const rawHarmony = typeof obj.recommendedHarmony === 'string' ? obj.recommendedHarmony.toLowerCase().trim() : '';
  const recommendedHarmony = VALID_HARMONIES.includes(rawHarmony as HarmonyType)
    ? (rawHarmony as HarmonyType)
    : fallback.recommendedHarmony;

  const rawColors = Array.isArray(obj.colors) ? obj.colors : [];
  const cleanedColors: HarmonyMoodSwatch[] = rawColors
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      hex: normalizeHex(String(item.hex ?? ''), fallback.colors[idx % fallback.colors.length].hex),
      name: String(item.name || `Mood Tone ${idx + 1}`).slice(0, 48),
      role: String(item.role || 'Accent').slice(0, 36),
      reason: String(item.reason || 'Perceptually balanced palette companion.').slice(0, 140),
    }))
    .slice(0, 5);

  while (cleanedColors.length < 5) {
    cleanedColors.push(fallback.colors[cleanedColors.length]);
  }

  return {
    baseColor,
    moodTitle: typeof obj.moodTitle === 'string' && obj.moodTitle.trim() ? obj.moodTitle.trim().slice(0, 64) : fallback.moodTitle,
    trendInsight:
      typeof obj.trendInsight === 'string' && obj.trendInsight.trim()
        ? obj.trendInsight.trim().slice(0, 280)
        : fallback.trendInsight,
    recommendedHarmony,
    colors: cleanedColors,
    source,
  };
}
