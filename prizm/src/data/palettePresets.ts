/**
 * Palette Maker presets: six ready-made palettes, each in a different style. All six earn an A
 * from the Palette Grader (checked in tests), so a preset is always a good starting point.
 */

export interface PalettePreset {
  id: string;
  name: string;
  /** One short line describing the look. */
  vibe: string;
  bestFor: string;
  colors: string[];
  /** Swatch names, in the same order as colors. */
  colorNames: string[];
}

export const PALETTE_PRESETS: readonly PalettePreset[] = [
  {
    id: 'prismarine',
    name: 'Prismarine',
    vibe: 'Bright aqua into deep-sea teals, finished with a seafoam mist.',
    bestFor: 'Fresh modern brands, wellness, travel and ocean-inspired interfaces.',
    // Also Prizm's default palette.
    colors: ['#43D6C5', '#2FAFA3', '#0D3B3D', '#071F22', '#E8FFFB'],
    colorNames: ['Aqua', 'Lagoon', 'Deep Sea', 'Abyss', 'Seafoam'],
  },
  {
    id: 'nord',
    name: 'Nord',
    vibe: 'Arctic slate blues and frosty teals with muted aurora accents.',
    bestFor: 'Minimal SaaS, productivity tools and calm, trustworthy interfaces.',
    colors: ['#2E3440', '#ECEFF4', '#88C0D0', '#BF616A', '#A3BE8C'],
    colorNames: ['Polar Night', 'Snow Storm', 'Frost', 'Aurora Red', 'Aurora Green'],
  },
  {
    id: 'dracula',
    name: 'Dracula',
    vibe: 'High-contrast charcoal with electric purple, pink and cyan.',
    bestFor: 'Bold dark-mode apps where data and interactive states need to pop.',
    colors: ['#282A36', '#F8F8F2', '#BD93F9', '#FF79C6', '#8BE9FD'],
    colorNames: ['Background', 'Foreground', 'Purple', 'Pink', 'Cyan'],
  },
  {
    id: 'bauhaus-primary',
    name: 'Bauhaus Primary',
    vibe: 'Geometric modernism: pure primaries with off-white and charcoal.',
    bestFor: 'Posters, editorial spreads, brutalist web design and bold storytelling.',
    colors: ['#BE1E2D', '#FFDE17', '#21409A', '#F4F1EA', '#111111'],
    colorNames: ['Bauhaus Red', 'Bauhaus Yellow', 'Bauhaus Blue', 'Off-White', 'Black'],
  },
  {
    id: 'velvet-burgundy',
    name: 'Velvet Burgundy',
    vibe: 'Deep wine with espresso blacks, muted gold and warm ivory.',
    bestFor: 'Fashion, hospitality, heritage brands and editorial portfolios.',
    colors: ['#120E0E', '#1F1718', '#8E1B24', '#C9A96E', '#FAF6F0'],
    colorNames: ['Espresso Black', 'Dark Mahogany', 'Velvet Burgundy', 'Champagne Gold', 'Warm Ivory'],
  },
  {
    id: 'saltwater-sunset',
    name: 'Saltwater Sunset',
    vibe: 'Harbor teal at dusk warming through saffron and sand to an ember glow.',
    bestFor: 'Travel, food, outdoor brands and friendly illustration-led sites.',
    colors: ['#264653', '#2A9D8F', '#E9C46A', '#F4A261', '#E76F51'],
    colorNames: ['Harbor Night', 'Tidepool', 'Saffron', 'Sandbar', 'Ember'],
  },
];

/** The preset the current palette matches exactly (same colors, same order), if any. */
export function matchingPresetId(colors: readonly string[]): string | null {
  const norm = colors.map((c) => String(c || '').toUpperCase());
  const hit = PALETTE_PRESETS.find(
    (p) => p.colors.length === norm.length && p.colors.every((c, i) => c === norm[i])
  );
  return hit ? hit.id : null;
}
