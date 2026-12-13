/**
 * Design Preview presets: every Palette Maker preset, expanded to six colors, one per webpage role
 * (background, surface, primary, secondary, accent, text). Each keeps its preset's colors and adds
 * one that fills the role the five didn't cover. Saltwater Sunset is the exception: no two of its
 * colors reach 7:1, so it adds a dark background and a light text color and leaves out Tidepool,
 * which blurs into Ember for color-blind viewers.
 *
 * Checked in tests: every set earns an A from the Palette Grader, body text reads at ≥ 7:1 on both
 * the background and the surface, and the accent reads at ≥ 4.5:1 on the surface.
 */

import type { PaletteRoles } from '../utils/colorMath.ts';

export interface DesignPreviewPreset {
  /** Same id as the matching Palette Maker preset. */
  id: string;
  name: string;
  vibe: string;
  roles: PaletteRoles;
  /** Color names per role (shown in the role pickers). */
  roleNames: Record<keyof PaletteRoles, string>;
  /** The roles holding colors added to the palette preset's own. */
  addedRoles: (keyof PaletteRoles)[];
}

export const DESIGN_PREVIEW_PRESETS: readonly DesignPreviewPreset[] = [
  {
    id: 'prismarine',
    name: 'Prismarine',
    vibe: 'Deep-sea dark mode with aqua actions and a sunlit-sand accent.',
    roles: {
      background: '#071F22',
      surface: '#0D3B3D',
      primary: '#43D6C5',
      secondary: '#2FAFA3',
      accent: '#FFC86B',
      text: '#E8FFFB',
    },
    roleNames: {
      background: 'Abyss',
      surface: 'Deep Sea',
      primary: 'Aqua',
      secondary: 'Lagoon',
      accent: 'Sunlit Sand',
      text: 'Seafoam',
    },
    addedRoles: ['accent'],
  },
  {
    id: 'nord',
    name: 'Nord',
    vibe: 'Calm arctic slate with frost-blue actions and aurora accents.',
    roles: {
      background: '#2E3440',
      surface: '#3B4252',
      primary: '#88C0D0',
      secondary: '#BF616A',
      accent: '#A3BE8C',
      text: '#ECEFF4',
    },
    roleNames: {
      background: 'Polar Night',
      surface: 'Slate Night',
      primary: 'Frost',
      secondary: 'Aurora Red',
      accent: 'Aurora Green',
      text: 'Snow Storm',
    },
    addedRoles: ['surface'],
  },
  {
    id: 'dracula',
    name: 'Dracula',
    vibe: 'High-contrast charcoal with electric purple, pink and cyan.',
    roles: {
      background: '#282A36',
      surface: '#44475A',
      primary: '#BD93F9',
      secondary: '#FF79C6',
      accent: '#8BE9FD',
      text: '#F8F8F2',
    },
    roleNames: {
      background: 'Background',
      surface: 'Current Line',
      primary: 'Purple',
      secondary: 'Pink',
      accent: 'Cyan',
      text: 'Foreground',
    },
    addedRoles: ['surface'],
  },
  {
    id: 'bauhaus-primary',
    name: 'Bauhaus Primary',
    vibe: 'Light editorial layout with red actions, yellow panels and blue accents.',
    roles: {
      background: '#F4F1EA',
      surface: '#FFFFFF',
      primary: '#BE1E2D',
      secondary: '#FFDE17',
      accent: '#21409A',
      text: '#111111',
    },
    roleNames: {
      background: 'Off-White',
      surface: 'Paper White',
      primary: 'Bauhaus Red',
      secondary: 'Bauhaus Yellow',
      accent: 'Bauhaus Blue',
      text: 'Black',
    },
    addedRoles: ['surface'],
  },
  {
    id: 'velvet-burgundy',
    name: 'Velvet Burgundy',
    vibe: 'Espresso darks, burgundy actions and champagne-gold details.',
    roles: {
      background: '#120E0E',
      surface: '#1F1718',
      primary: '#8E1B24',
      secondary: '#5C4348',
      accent: '#C9A96E',
      text: '#FAF6F0',
    },
    roleNames: {
      background: 'Espresso Black',
      surface: 'Dark Mahogany',
      primary: 'Velvet Burgundy',
      secondary: 'Smoked Rosewood',
      accent: 'Champagne Gold',
      text: 'Warm Ivory',
    },
    addedRoles: ['secondary'],
  },
  {
    id: 'saltwater-sunset',
    name: 'Saltwater Sunset',
    vibe: 'Harbor-teal dark mode with ember actions and saffron and sand details.',
    roles: {
      background: '#142A33',
      surface: '#264653',
      primary: '#E76F51',
      secondary: '#E9C46A',
      accent: '#F4A261',
      text: '#FDF6E9',
    },
    roleNames: {
      background: 'Deep Harbor',
      surface: 'Harbor Night',
      primary: 'Ember',
      secondary: 'Saffron',
      accent: 'Sandbar',
      text: 'Sea Salt',
    },
    addedRoles: ['background', 'text'],
  },
];

/** Role order used for preset color strips (matches the Design Preview role controls). */
export const DESIGN_ROLE_ORDER: (keyof PaletteRoles)[] = ['background', 'surface', 'primary', 'secondary', 'accent', 'text'];

/** The design preset whose six roles match exactly, if any. */
export function matchingDesignPresetId(roles: PaletteRoles): string | null {
  const hit = DESIGN_PREVIEW_PRESETS.find((p) =>
    DESIGN_ROLE_ORDER.every((k) => String(roles[k] || '').toUpperCase() === p.roles[k])
  );
  return hit ? hit.id : null;
}
