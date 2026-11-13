import {
  buildGradientCss,
  contrastRatio,
  describeColor,
  generateQuickCreatePalette,
  getAllColorFormats,
  hexToRgb,
  hslToRgb,
  normalizeHex,
  oklchToRgb,
  recommendedTextColor,
  rgbToHex,
  rgbToHsl,
  wcagLevel,
} from './colorMath.js';

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const mod360 = (d) => ((d % 360) + 360) % 360;

export function suggestHarmoniesForBase(baseInput) {
  const baseHex = normalizeHex(baseInput) || '#8B75C9';
  const baseHsl = rgbToHsl(hexToRgb(baseHex));

  const compSet = generateQuickCreatePalette(baseHex, 'complementary');
  const anaSet = generateQuickCreatePalette(baseHex, 'analogous');
  const triSet = generateQuickCreatePalette(baseHex, 'triadic');

  const analyzeSet = (title, mode, colors, rationale) => {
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

function hashPrompt(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function synthesizeMoodPalette(promptInput = 'Calm') {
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

function extractHexes(text) {
  if (typeof text !== 'string') return [];
  const matches = text.match(/#[0-9a-fA-F]{3,6}\b/g) || [];
  return [...new Set(matches.map((m) => normalizeHex(m)).filter(Boolean))];
}

export function answerStudioAssistantMessage({
  message = '',
  activeColor = '#8B75C9',
  activePalette = ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'],
  history = [],
} = {}) {
  const prompt = String(message || '').trim();
  const lower = prompt.toLowerCase();
  const baseHex = normalizeHex(activeColor) || '#8B75C9';
  const cleanPalette = Array.isArray(activePalette) && activePalette.length >= 2
    ? activePalette.map((c) => normalizeHex(c)).filter(Boolean)
    : ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'];

  const promptHexes = extractHexes(prompt);
  const targetHex = promptHexes[0] || baseHex;
  const secondaryHex = promptHexes[1] || cleanPalette[0] || '#0B0F19';
  const turnCount = Array.isArray(history) ? history.length : 0;

  // 1. Space Conversion Request
  if (/(convert|oklch|rgb|hsl|hwb|cmyk|hex value)/i.test(lower)) {
    const fmts = getAllColorFormats(targetHex);
    const hsl = fmts.hsl;
    const adjustedHex = /warmer|warm/i.test(lower)
      ? rgbToHex(hslToRgb({ h: 32, s: Math.max(hsl.s, 55), l: hsl.l }))
      : /cooler|cool/i.test(lower)
        ? rgbToHex(hslToRgb({ h: 205, s: Math.max(hsl.s, 52), l: hsl.l }))
        : targetHex;
    const adjFmts = getAllColorFormats(adjustedHex);

    return {
      mode: 'conversion',
      reply:
        (adjustedHex !== targetHex
          ? `Shifted ${targetHex} toward a ${/warm/i.test(lower) ? 'warmer' : 'cooler'} ${adjFmts.hsl.h}° anchor (${adjustedHex}). `
          : '') +
        `Exact conversions for ${adjustedHex}: HEX ${adjFmts.strings.hex} · RGB ${adjFmts.strings.rgb} · HSL ${adjFmts.strings.hsl} · HWB ${adjFmts.strings.hwb} · CMYK ${adjFmts.strings.cmyk} · OKLCH ${adjFmts.strings.oklch}.`,
      swatches: adjustedHex !== targetHex ? [targetHex, adjustedHex, ...cleanPalette.slice(0, 3)] : [targetHex, ...cleanPalette.slice(0, 4)],
      cssSnippet: null,
    };
  }

  // 2. Gradient Request
  if (/(gradient|linear|radial|backdrop)/i.test(lower)) {
    const gStops = [
      { id: '1', color: targetHex, position: 0 },
      { id: '2', color: cleanPalette[Math.min(2, cleanPalette.length - 1)] || '#65BFA5', position: 50 },
      { id: '3', color: cleanPalette[cleanPalette.length - 1] || '#E0AF68', position: 100 },
    ];
    const css = buildGradientCss({ type: 'linear', angle: 135, radialShape: 'ellipse', centerX: 50, centerY: 50, stops: gStops });
    return {
      mode: 'gradient',
      reply: `Built a 3-step 135° CSS gradient anchored by ${targetHex}: \`background: ${css};\`. Smooth midpoint transitions avoid muddy gray zones.`,
      swatches: gStops.map((s) => s.color),
      cssSnippet: `background: ${css};`,
    };
  }

  // 3. Contrast / WCAG Request
  if (/(contrast|wcag|readab|aa\b|aaa\b|text color)/i.test(lower)) {
    const vsWhite = contrastRatio(targetHex, '#FFFFFF');
    const vsDark = contrastRatio(targetHex, '#0B0F19');
    const vsPair = contrastRatio(targetHex, secondaryHex);
    const bestText = recommendedTextColor(targetHex);
    return {
      mode: 'contrast',
      reply:
        `WCAG contrast readout for ${targetHex}: ${vsWhite.toFixed(2)}:1 against pure white (${wcagLevel(vsWhite)}), ` +
        `${vsDark.toFixed(2)}:1 against Prizm dark (#0B0F19 — ${wcagLevel(vsDark)}), and ${vsPair.toFixed(2)}:1 vs ${secondaryHex}. ` +
        `Recommended text color on ${targetHex} surfaces is ${bestText}.`,
      swatches: [targetHex, bestText, secondaryHex],
      cssSnippet: null,
    };
  }

  // 4. Mood / Suggest / Warmer / Harmonize Request
  if (/(mood|palette|suggest|theme|harmon|warm|cool|pair|vibe)/i.test(lower)) {
    const synth = synthesizeMoodPalette(prompt);
    const turnNote = turnCount > 0 ? ` Building on our previous ${turnCount} turn(s):` : '';
    return {
      mode: 'palette',
      reply: `${synth.themeName}:${turnNote} ${synth.rationale} Top pair contrast reaches ${contrastRatio(synth.colors[0], synth.colors[4]).toFixed(2)}:1.`,
      swatches: synth.colors,
      cssSnippet: null,
    };
  }

  // 5. General Context-Aware Studio Guidance
  const info = describeColor(targetHex);
  const harmonies = suggestHarmoniesForBase(targetHex);
  const suggested = harmonies.suggestions[0].colors;
  return {
    mode: 'assistant',
    reply:
      `Inspecting your active color ${targetHex} (${info.summary}): recommended text color is ${recommendedTextColor(targetHex)}, ` +
      `with ${contrastRatio(targetHex, '#0B0F19').toFixed(2)}:1 contrast on dark backgrounds. ` +
      `Ask me to check WCAG contrast between two HEX codes, build a 3-step CSS gradient, convert to OKLCH/CMYK, or synthesize a mood palette.`,
    swatches: suggested,
    cssSnippet: null,
  };
}
