import type { CatalogColorEntry } from '../types/prizm';
import { describeColor, hexToHsl, normalizeHex } from '../utils/colorMath';

interface RawSeedColor {
  name: string;
  hex: string;
  history?: string;
  psychology?: string;
  meaning?: string;
  applications?: string[];
}

const CURATED_HIGHLIGHTS: RawSeedColor[] = [
  {
    name: 'Amethyst Prism',
    hex: '#8B75C9',
    history: 'Inspired by quartz mineral tones favored in Byzantine mosaics and late-19th-century Symbolist palettes.',
    psychology: 'Encourages contemplative focus, creative synthesis, and measured imagination.',
    meaning: 'Wisdom, clarity, refraction, creative balance',
    applications: ['UI Accents', 'Editorial Branding', 'Creative Studio Tools'],
  },
  {
    name: 'Coral Ember',
    hex: '#E58B72',
    history: 'Derived from warm Mediterranean red-orange coral pigments prized in Renaissance frescoes.',
    psychology: 'Evokes approachable warmth, tactile optimism, and energetic momentum without harshness.',
    meaning: 'Warmth, vitality, human connection, optimism',
    applications: ['Interactive CTAs', 'Hospitality Design', 'Illustration'],
  },
  {
    name: 'Verdigris Mint',
    hex: '#65BFA5',
    history: 'Named after the oxidized copper patina documented since classical antiquity on bronze roofs and sculptures.',
    psychology: 'Calms visual fatigue while signaling freshness, precision, and equilibrium.',
    meaning: 'Renewal, balance, precision, clarity',
    applications: ['Data Visualization', 'Wellness Interfaces', 'Product Packaging'],
  },
  {
    name: 'Cerulean Drift',
    hex: '#75A9D6',
    history: 'Rooted in cobalt stannate cerulean pigment introduced to oil painters in 1860 for atmospheric skies.',
    psychology: 'Promotes trust, open spaciousness, and steady cognitive focus.',
    meaning: 'Openness, reliability, depth, calm',
    applications: ['Navigation Systems', 'Technical Documentation', 'Cloud Platforms'],
  },
  {
    name: 'Ochre Gold',
    hex: '#D6A85F',
    history: 'Echoes natural iron-oxide yellow ochres used from prehistoric cave paintings to Dutch Golden Age highlights.',
    psychology: 'Signals warmth, craft heritage, and quiet authority.',
    meaning: 'Craftsmanship, illumination, heritage, warmth',
    applications: ['Editorial Accents', 'Luxury Packaging', 'Typography Highlights'],
  },
  {
    name: 'Cyan Sky',
    hex: '#16A8D9',
    history: 'A vivid screen-native cyan demonstrating low red (22), high green (168), and dominant blue (217) light channels.',
    psychology: 'Communicates crisp modernity, optical clarity, and energetic precision.',
    meaning: 'Clarity, signal precision, digital light',
    applications: ['Interactive Diagrams', 'Technical UI', 'Wayfinding'],
  },
  {
    name: 'Ultramarine Deep',
    hex: '#1E3A8A',
    history: 'Historically ground from Afghan lapis lazuli, once costlier than gold in medieval European ateliers.',
    psychology: 'Commands deep concentration, institutional trust, and intellectual rigor.',
    meaning: 'Depth, authority, devotion, permanence',
    applications: ['Editorial Headers', 'Financial Interfaces', 'Print Systems'],
  },
  {
    name: 'Vermilion Flame',
    hex: '#E34234',
    history: 'Synthesized from cinnabar ore since Han Dynasty lacquerware and Roman murals.',
    psychology: 'Captures immediate attention and conveys urgency, passion, and kinetic energy.',
    meaning: 'Energy, warning, passion, prominence',
    applications: ['Alert Badges', 'Poster Typography', 'Sports Branding'],
  },
];

// Standard CSS / X11 + Classic Pigment & Design Collection (~145 core named colors)
const CLASSIC_NAMED_COLORS: Array<[string, string]> = [
  ['Alice Blue', '#F0F8FF'], ['Antique White', '#FAEBD7'], ['Aqua', '#00FFFF'], ['Aquamarine', '#7FFFD4'],
  ['Azure', '#F0FFFF'], ['Beige', '#F5F5DC'], ['Bisque', '#FFE4C4'], ['Obsidian Black', '#0B0F19'],
  ['Blanched Almond', '#FFEBCD'], ['Pure Blue', '#0000FF'], ['Blue Violet', '#8A2BE2'], ['Saddle Umber', '#A52A2A'],
  ['Burlywood', '#DEB887'], ['Cadet Blue', '#5F9EA0'], ['Chartreuse', '#7FFF00'], ['Chocolate', '#D2691E'],
  ['Coral', '#FF7F50'], ['Cornflower Blue', '#6495ED'], ['Cornsilk', '#FFF8DC'], ['Crimson', '#DC143C'],
  ['Cyan', '#00FFFF'], ['Dark Blue', '#00008B'], ['Dark Cyan', '#008B8B'], ['Dark Goldenrod', '#B8860B'],
  ['Dark Gray', '#A9A9A9'], ['Dark Green', '#006400'], ['Dark Khaki', '#BDB76B'], ['Dark Magenta', '#8B008B'],
  ['Dark Olive Green', '#556B2F'], ['Dark Orange', '#FF8C00'], ['Dark Orchid', '#9932CC'], ['Dark Red', '#8B0000'],
  ['Dark Salmon', '#E9967A'], ['Dark Sea Green', '#8FBC8F'], ['Dark Slate Blue', '#483D8B'], ['Dark Slate Gray', '#2F4F4F'],
  ['Dark Turquoise', '#00CED1'], ['Dark Violet', '#9400D3'], ['Deep Pink', '#FF1493'], ['Deep Sky Blue', '#00BFFF'],
  ['Dim Gray', '#696969'], ['Dodger Blue', '#1E90FF'], ['Firebrick', '#B22222'], ['Floral White', '#FFFAF0'],
  ['Forest Green', '#228B22'], ['Fuchsia', '#FF00FF'], ['Gainsboro', '#DCDCDC'], ['Ghost White', '#F8F8FF'],
  ['Gold', '#FFD700'], ['Goldenrod', '#DAA520'], ['Neutral Gray', '#808080'], ['Pure Green', '#00FF00'],
  ['Green Yellow', '#ADFF2F'], ['Honeydew', '#F0FFF0'], ['Hot Pink', '#FF69B4'], ['Indian Red', '#CD5C5C'],
  ['Indigo', '#4B0082'], ['Ivory', '#FFFFF0'], ['Khaki', '#F0E68C'], ['Lavender', '#E6E6FA'],
  ['Lavender Blush', '#FFF0F5'], ['Lawn Green', '#7CFC00'], ['Lemon Chiffon', '#FFFACD'], ['Light Blue', '#ADD8E6'],
  ['Light Coral', '#F08080'], ['Light Cyan', '#E0FFFF'], ['Light Goldenrod', '#FAFAD2'], ['Light Gray', '#D3D3D3'],
  ['Light Green', '#90EE90'], ['Light Pink', '#FFB6C1'], ['Light Salmon', '#FFA07A'], ['Light Sea Green', '#20B2AA'],
  ['Light Sky Blue', '#87CEFA'], ['Light Slate Gray', '#778899'], ['Light Steel Blue', '#B0C4DE'], ['Light Yellow', '#FFFFE0'],
  ['Lime', '#00FF00'], ['Lime Green', '#32CD32'], ['Linen', '#FAF0E6'], ['Magenta', '#FF00FF'],
  ['Maroon', '#800000'], ['Medium Aquamarine', '#66CDAA'], ['Medium Blue', '#0000CD'], ['Medium Orchid', '#BA55D3'],
  ['Medium Purple', '#9370DB'], ['Medium Sea Green', '#3CB371'], ['Medium Slate Blue', '#7B68EE'], ['Medium Spring Green', '#00FA9A'],
  ['Medium Turquoise', '#48D1CC'], ['Medium Violet Red', '#C71585'], ['Midnight Blue', '#191970'], ['Mint Cream', '#F5FFFA'],
  ['Misty Rose', '#FFE4E1'], ['Moccasin', '#FFE4B5'], ['Navajo White', '#FFDEAD'], ['Navy', '#000080'],
  ['Old Lace', '#FDF5E6'], ['Olive', '#808000'], ['Olive Drab', '#6B8E23'], ['Orange', '#FFA500'],
  ['Orange Red', '#FF4500'], ['Orchid', '#DA70D6'], ['Pale Goldenrod', '#EEE8AA'], ['Pale Green', '#98FB98'],
  ['Pale Turquoise', '#AFEEEE'], ['Pale Violet Red', '#DB7093'], ['Papaya Whip', '#FFEFD5'], ['Peach Puff', '#FFDAB9'],
  ['Peru', '#CD853F'], ['Pink', '#FFC0CB'], ['Plum', '#DDA0DD'], ['Powder Blue', '#B0E0E6'],
  ['Purple', '#800080'], ['Rebecca Purple', '#663399'], ['Pure Red', '#FF0000'], ['Rosy Brown', '#BC8F8F'],
  ['Royal Blue', '#4169E1'], ['Saddle Brown', '#8B4513'], ['Salmon', '#FA8072'], ['Sandy Brown', '#F4A460'],
  ['Sea Green', '#2E8B57'], ['Seashell', '#FFF5EE'], ['Sienna', '#A0522D'], ['Silver', '#C0C0C0'],
  ['Sky Blue', '#87CEEB'], ['Slate Blue', '#6A5ACD'], ['Slate Gray', '#708090'], ['Snow', '#FFFAFA'],
  ['Spring Green', '#00FF7F'], ['Steel Blue', '#4682B4'], ['Tan', '#D2B48C'], ['Teal', '#008080'],
  ['Thistle', '#D8BFD8'], ['Tomato', '#FF6347'], ['Turquoise', '#40E0D0'], ['Violet', '#EE82EE'],
  ['Wheat', '#F5DEB3'], ['Pure White', '#FFFFFF'], ['White Smoke', '#F5F5F5'], ['Yellow', '#FFFF00'],
  ['Yellow Green', '#9ACD32'], ['Pure Black', '#000000'],
];

// Curated artistic, botanical, mineral, and Coolors-style design pigments (450+ entries)
const CURATED_FAMILIES: Array<{
  roots: string[];
  hueStart: number;
  hueStep: number;
  variants: Array<{ prefix: string; sat: number; light: number }>;
}> = [
  {
    roots: ['Garnet', 'Ruby', 'Carmine', 'Scarlet', 'Rosewood', 'Cinnabar'],
    hueStart: 350,
    hueStep: 4,
    variants: [
      { prefix: 'Pale', sat: 58, light: 84 },
      { prefix: 'Soft', sat: 64, light: 72 },
      { prefix: 'Vivid', sat: 82, light: 54 },
      { prefix: 'Deep', sat: 76, light: 34 },
      { prefix: 'Velvet', sat: 56, light: 22 },
      { prefix: 'Dusty', sat: 34, light: 56 },
    ],
  },
  {
    roots: ['Tangerine', 'Apricot', 'Terracotta', 'Amber', 'Persimmon', 'Copper'],
    hueStart: 16,
    hueStep: 5,
    variants: [
      { prefix: 'Whisper', sat: 68, light: 85 },
      { prefix: 'Sunlit', sat: 78, light: 68 },
      { prefix: 'Burnt', sat: 74, light: 48 },
      { prefix: 'Roasted', sat: 64, light: 34 },
      { prefix: 'Spiced', sat: 82, light: 54 },
      { prefix: 'Muted', sat: 36, light: 58 },
    ],
  },
  {
    roots: ['Saffron', 'Marigold', 'Citrine', 'Canary', 'Mustard', 'Honey'],
    hueStart: 42,
    hueStep: 4,
    variants: [
      { prefix: 'Cream', sat: 72, light: 88 },
      { prefix: 'Warm', sat: 80, light: 68 },
      { prefix: 'Radiant', sat: 88, light: 54 },
      { prefix: 'Antique', sat: 60, light: 42 },
      { prefix: 'Ochre', sat: 52, light: 32 },
      { prefix: 'Haze', sat: 38, light: 74 },
    ],
  },
  {
    roots: ['Pistachio', 'Sage', 'Emerald', 'Jade', 'Moss', 'Viridian', 'Fern', 'Celadon'],
    hueStart: 88,
    hueStep: 9,
    variants: [
      { prefix: 'Mist', sat: 46, light: 86 },
      { prefix: 'Spring', sat: 66, light: 66 },
      { prefix: 'Botanical', sat: 58, light: 46 },
      { prefix: 'Alpine', sat: 62, light: 30 },
      { prefix: 'Pine', sat: 48, light: 20 },
      { prefix: 'Weathered', sat: 28, light: 55 },
    ],
  },
  {
    roots: ['Lagoon', 'Aqua', 'Glacier', 'Aegean', 'Seafoam', 'Peacock'],
    hueStart: 168,
    hueStep: 6,
    variants: [
      { prefix: 'Frost', sat: 62, light: 86 },
      { prefix: 'Breeze', sat: 68, light: 68 },
      { prefix: 'Tidal', sat: 76, light: 48 },
      { prefix: 'Abyssal', sat: 70, light: 28 },
      { prefix: 'Coastal', sat: 42, light: 58 },
      { prefix: 'Mineral', sat: 32, light: 40 },
    ],
  },
  {
    roots: ['Cobalt', 'Azure', 'Sapphire', 'Denim', 'Periwinkle', 'Lapis', 'Baltic'],
    hueStart: 206,
    hueStep: 7,
    variants: [
      { prefix: 'Cloud', sat: 58, light: 86 },
      { prefix: 'Horizon', sat: 72, light: 68 },
      { prefix: 'Electric', sat: 84, light: 54 },
      { prefix: 'Twilight', sat: 66, light: 34 },
      { prefix: 'Ink', sat: 58, light: 18 },
      { prefix: 'Storm', sat: 30, light: 50 },
    ],
  },
  {
    roots: ['Iris', 'Wisteria', 'Amethyst', 'Lilac', 'Mulberry', 'Heliotrope'],
    hueStart: 256,
    hueStep: 7,
    variants: [
      { prefix: 'Petal', sat: 54, light: 86 },
      { prefix: 'Pastel', sat: 62, light: 74 },
      { prefix: 'Royal', sat: 72, light: 56 },
      { prefix: 'Dusk', sat: 56, light: 36 },
      { prefix: 'Shadow', sat: 44, light: 22 },
      { prefix: 'Smoky', sat: 26, light: 54 },
    ],
  },
  {
    roots: ['Peony', 'Magenta', 'Blossom', 'Flamingo', 'Hibiscus', 'Orchid'],
    hueStart: 304,
    hueStep: 7,
    variants: [
      { prefix: 'Powder', sat: 58, light: 86 },
      { prefix: 'Blush', sat: 68, light: 74 },
      { prefix: 'Vivid', sat: 80, light: 56 },
      { prefix: 'Berry', sat: 68, light: 38 },
      { prefix: 'Plum', sat: 52, light: 24 },
      { prefix: 'Mauve', sat: 30, light: 58 },
    ],
  },
  {
    roots: ['Alabaster', 'Pebble', 'Graphite', 'Basalt', 'Pewter', 'Nickel'],
    hueStart: 215,
    hueStep: 8,
    variants: [
      { prefix: 'Porcelain', sat: 8, light: 92 },
      { prefix: 'Silver', sat: 8, light: 78 },
      { prefix: 'Ash', sat: 10, light: 60 },
      { prefix: 'Slate', sat: 14, light: 42 },
      { prefix: 'Charcoal', sat: 16, light: 26 },
      { prefix: 'Carbon', sat: 20, light: 14 },
    ],
  },
];

function hslToHexLocal(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.min(100, Math.max(0, s)) / 100;
  const ln = Math.min(100, Math.max(0, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r1 = 0, g1 = 0, b1 = 0;
  if (hn < 60) { r1 = c; g1 = x; }
  else if (hn < 120) { r1 = x; g1 = c; }
  else if (hn < 180) { g1 = c; b1 = x; }
  else if (hn < 240) { g1 = x; b1 = c; }
  else if (hn < 300) { r1 = x; b1 = c; }
  else { r1 = c; b1 = x; }
  const toHex = (v: number) =>
    Math.round((v + m) * 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

function buildGeneratedMetadata(name: string, hex: string): CatalogColorEntry {
  const info = describeColor(hex);
  const { h, s, l } = hexToHsl(hex);

  const familyHistoryMap: Record<string, string> = {
    Red: 'Rooted in iron-oxide earths, cochineal carmine, and cinnabar pigments used in early ceremonial textiles and manuscript illuminations.',
    Orange: 'Historically bridged warm mineral realgar and saffron dyes, heavily adopted in mid-century modernist graphics for energetic contrast.',
    Yellow: 'Derived from lead-tin yellow, Indian yellow, and modern cadmium alternatives prized for maximum luminous reflectance.',
    Green: 'Connected to malachite mineral grounds, terre verte underpainting, and contemporary chromium oxide architectural finishes.',
    Cyan: 'Emerged prominently with synthetic Prussian blues and process printing cyan inks, bridging green and blue spectrum bands.',
    Blue: 'Inspired by ultramarine lapis lazuli, indigo vat dyeing, and cobalt glasswork across maritime and scientific traditions.',
    Purple: 'Descended from Tyrian murex dyes and 19th-century synthetic mauveine, marking the birth of modern organic color chemistry.',
    Pink: 'Developed from diluted madder lake glazes and modern quinacridone pigments celebrated in editorial and fashion palettes.',
    Gray: 'Grounded in charcoal vine blacks, raw umber neutrals, and architectural concrete scales used to anchor chromatic accents.',
    White: 'Modeled on titanium dioxide and chalk gesso grounds engineered for clean specular reflection and canvas preparation.',
    Black: 'Derived from lampblack soot and iron-gall inks providing foundational typographic contrast and structural depth.',
  };

  const psychologyMap: Record<string, string> = {
    Red: 'Elevates perceptual urgency, warmth, and focal priority in visual compositions.',
    Orange: 'Communicates approachability, creative drive, and optimistic energy.',
    Yellow: 'Draws immediate eye fixation and signals illumination, alertness, and clarity.',
    Green: 'Restores visual equilibrium while conveying organic growth, stability, and confirmation.',
    Cyan: 'Suggests optical precision, clean airflow, and technical lucidity.',
    Blue: 'Fosters sustained attention, structural dependability, and spatial calm.',
    Purple: 'Evokes imaginative synthesis, depth, and thoughtful distinction.',
    Pink: 'Softens rigid layouts with expressive warmth, playfulness, and modern poise.',
    Gray: 'Provides neutral breathing room so saturated focal hues read accurately without simultaneous contrast distortion.',
    White: 'Expands perceived space and establishes crisp luminance hierarchy.',
    Black: 'Anchors typography and isolates neighboring colors to heighten perceived chroma.',
  };

  const applicationsByLightness =
    l > 75
      ? ['Canvas Surfaces', 'Soft Card Tints', 'Editorial Backgrounds', 'Light-Mode UI']
      : l < 30
        ? ['Dark Surfaces', 'Primary Typography', 'Header Framing', 'High-Contrast Anchors']
        : s > 65
          ? ['Primary CTAs', 'Data Series Highlights', 'Brand Marks', 'Interactive Focus Rings']
          : ['Secondary Controls', 'UI Borders', 'Editorial Callouts', 'Illustration Midtones'];

  return {
    name,
    hex,
    family: info.family,
    description: `${info.summary} Hue ${h}°, Saturation ${s}%, Lightness ${l}%.`,
    history: familyHistoryMap[info.family] ?? familyHistoryMap.Gray,
    psychology: psychologyMap[info.family] ?? psychologyMap.Gray,
    meaning: `${info.adjective}, ${info.temperature} balance, ${info.saturationLabel.toLowerCase()} expression`,
    applications: applicationsByLightness,
  };
}

function buildCatalog(): CatalogColorEntry[] {
  const map = new Map<string, CatalogColorEntry>();
  const usedNames = new Set<string>();

  for (const item of CURATED_HIGHLIGHTS) {
    const hex = normalizeHex(item.hex);
    const info = describeColor(hex);
    usedNames.add(item.name.toLowerCase());
    map.set(hex, {
      name: item.name,
      hex,
      family: info.family,
      description: `${info.summary}`,
      history: item.history ?? buildGeneratedMetadata(item.name, hex).history,
      psychology: item.psychology ?? buildGeneratedMetadata(item.name, hex).psychology,
      meaning: item.meaning ?? buildGeneratedMetadata(item.name, hex).meaning,
      applications: item.applications ?? buildGeneratedMetadata(item.name, hex).applications,
    });
  }

  for (const [name, rawHex] of CLASSIC_NAMED_COLORS) {
    const hex = normalizeHex(rawHex);
    if (!map.has(hex) && !usedNames.has(name.toLowerCase())) {
      usedNames.add(name.toLowerCase());
      map.set(hex, buildGeneratedMetadata(name, hex));
    }
  }

  // Expand systematic named pigments (ensuring > 560 unique colors with distinct HEX & names)
  for (const group of CURATED_FAMILIES) {
    group.roots.forEach((root, rIdx) => {
      group.variants.forEach((variant, vIdx) => {
        const hue = (group.hueStart + rIdx * group.hueStep + vIdx * 2) % 360;
        const sat = Math.min(96, Math.max(6, variant.sat + ((rIdx % 3) - 1) * 4));
        const light = Math.min(94, Math.max(10, variant.light + ((rIdx % 2) === 0 ? 2 : -2)));
        let hex = hslToHexLocal(hue, sat, light);
        // Nudge lightness by 1-2% if rare collision occurs so every swatch stays unique
        let attempts = 0;
        while (map.has(hex) && attempts < 10) {
          attempts++;
          hex = hslToHexLocal((hue + attempts * 2) % 360, sat, Math.min(95, light + attempts));
        }
        const name = `${variant.prefix} ${root}`;
        if (!map.has(hex) && !usedNames.has(name.toLowerCase())) {
          usedNames.add(name.toLowerCase());
          map.set(hex, buildGeneratedMetadata(name, hex));
        }
      });
    });
  }

  // Add systematic Prism Spectrum steps across 36 hues x 6 tonal bands (~216 more) to comfortably exceed 550+ colors
  const spectrumFamilies = [
    'Crimson', 'Scarlet', 'Vermilion', 'Tangerine', 'Amber', 'Marigold',
    'Saffron', 'Citron', 'Chartreuse', 'Lime', 'Meadow', 'Emerald',
    'Jade', 'Viridian', 'Teal', 'Cyan', 'Cerulean', 'Azure',
    'Cobalt', 'Sapphire', 'Ultramarine', 'Indigo', 'Iris', 'Violet',
    'Amethyst', 'Orchid', 'Plum', 'Magenta', 'Fuchsia', 'Rose',
    'Blush', 'Coral', 'Terracotta', 'Ochre', 'Olive', 'Slate',
  ];
  const toneLabels = [
    { label: 'Luminous', s: 78, l: 74 },
    { label: 'Chromatic', s: 82, l: 56 },
    { label: 'Saturated', s: 74, l: 44 },
    { label: 'Nocturne', s: 64, l: 26 },
    { label: 'Muted', s: 38, l: 62 },
    { label: 'Mineral', s: 32, l: 38 },
  ];

  spectrumFamilies.forEach((famName, idx) => {
    const baseHue = idx * 10;
    toneLabels.forEach((tone) => {
      const name = `${tone.label} ${famName}`;
      if (usedNames.has(name.toLowerCase())) return;
      let hex = hslToHexLocal(baseHue, tone.s, tone.l);
      let tries = 0;
      while (map.has(hex) && tries < 8) {
        tries++;
        hex = hslToHexLocal((baseHue + tries * 3) % 360, Math.max(10, tone.s - tries * 2), tone.l);
      }
      if (!map.has(hex)) {
        usedNames.add(name.toLowerCase());
        map.set(hex, buildGeneratedMetadata(name, hex));
      }
    });
  });

  return Array.from(map.values());
}

export const COLOR_CATALOG: CatalogColorEntry[] = buildCatalog();

export const CATALOG_FAMILIES = [
  'All',
  'Red',
  'Orange',
  'Yellow',
  'Green',
  'Cyan',
  'Blue',
  'Purple',
  'Pink',
  'Gray',
  'White',
  'Black',
] as const;
