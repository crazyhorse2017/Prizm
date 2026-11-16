export const PRESET_BADGE_IDS = {
  MAGGIE_SHARK: 'preset_badge_maggie_shark',
  OWNER: 'preset_badge_owner',
  ADMIN: 'preset_badge_admin',
  MODERATOR: 'preset_badge_moderator',
} as const;

export const PRESET_EMBLEM_ICON_NAMES = {
  MAGGIE_SHARK: 'preset-shark',
  OWNER_GEM: 'preset-owner-gem',
  ADMIN_SHIELD: 'preset-admin-shield',
  MOD_SHIELD: 'preset-mod-shield',
} as const;

export const PRESET_BADGE_OPT_OUTS_SETTING_KEY = 'preset_badge_opt_outs_v1';

export interface PresetBadgeSeedDefinition {
  id: string;
  slug: string;
  name: string;
  description: string;
  iconName: string;
  colorHex: string;
  bgHex: string;
  rank: number;
  isSystem: boolean;
}

export const PRESET_BADGE_DEFINITIONS: readonly PresetBadgeSeedDefinition[] = [
  {
    id: PRESET_BADGE_IDS.MAGGIE_SHARK,
    slug: 'maggie-shark',
    name: "Maggie's Shark",
    description: 'Maggie',
    iconName: PRESET_EMBLEM_ICON_NAMES.MAGGIE_SHARK,
    colorHex: '#97AFBD',
    bgHex: '#1A242B',
    rank: 1,
    isSystem: true,
  },
  {
    id: PRESET_BADGE_IDS.OWNER,
    slug: 'owner',
    name: 'Owner',
    description: 'Owner',
    iconName: PRESET_EMBLEM_ICON_NAMES.OWNER_GEM,
    colorHex: '#07AEF5',
    bgHex: '#0D2235',
    rank: 2,
    isSystem: true,
  },
  {
    id: PRESET_BADGE_IDS.ADMIN,
    slug: 'admin',
    name: 'Admin',
    description: 'Admin',
    iconName: PRESET_EMBLEM_ICON_NAMES.ADMIN_SHIELD,
    colorHex: '#EF4444',
    bgHex: '#2E1114',
    rank: 3,
    isSystem: true,
  },
  {
    id: PRESET_BADGE_IDS.MODERATOR,
    slug: 'moderator',
    name: 'Moderator',
    description: 'Moderator',
    iconName: PRESET_EMBLEM_ICON_NAMES.MOD_SHIELD,
    colorHex: '#34D399',
    bgHex: '#0F2920',
    rank: 4,
    isSystem: true,
  },
] as const;

const PRESET_BADGE_ID_SET = new Set<string>(Object.values(PRESET_BADGE_IDS));

export function isPresetBadgeId(badgeId: unknown): boolean {
  return typeof badgeId === 'string' && PRESET_BADGE_ID_SET.has(badgeId);
}

export function getPresetBadgeDefinition(badgeId: unknown): PresetBadgeSeedDefinition | null {
  if (typeof badgeId !== 'string') return null;
  return PRESET_BADGE_DEFINITIONS.find((def) => def.id === badgeId) || null;
}

export interface PresetBadgeUserEligibilityInput {
  role?: unknown;
  isOwner?: unknown;
  isAdmin?: unknown;
  isCoOwner?: unknown;
  isModerator?: unknown;
  customBadge?: unknown;
}

/**
 * Format a compact badge rank (1, 2, 3...) as a place label: 1st, 2nd, 3rd, 4th, 11th, 21st...
 */
export function formatBadgeRank(rank: unknown): string {
  const n = Math.max(1, Math.round(Number(rank) || 1));
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function resolveEligiblePresetBadgeId(
  user: PresetBadgeUserEligibilityInput | null | undefined,
): string | null {
  if (!user) return null;
  const customBadge = String(user.customBadge ?? '').trim().toLowerCase();
  if (customBadge === 'maggie_rose' || customBadge === 'custom_shark') {
    return PRESET_BADGE_IDS.MAGGIE_SHARK;
  }

  const role = String(user.role ?? '').trim().toLowerCase();
  if (Boolean(user.isOwner) || role === 'owner') {
    return PRESET_BADGE_IDS.OWNER;
  }
  if (Boolean(user.isAdmin) || role === 'admin' || role === 'co_owner') {
    return PRESET_BADGE_IDS.ADMIN;
  }
  if (Boolean(user.isModerator) || role === 'moderator') {
    return PRESET_BADGE_IDS.MODERATOR;
  }
  return null;
}

export interface BadgeIconCatalogItem {
  id: string;
  defaultTooltip: string;
}

export const BADGE_ICON_CATALOG: readonly BadgeIconCatalogItem[] = [
  // Row 1 (8 primary icons shown when collapsed + expand toggle in column 9)
  { id: 'award', defaultTooltip: 'Award Ribbon' },
  { id: 'crown', defaultTooltip: 'Royal Crown' },
  { id: 'gem', defaultTooltip: 'Precious Gem' },
  { id: 'shield', defaultTooltip: 'Shield' },
  { id: 'shield-check', defaultTooltip: 'Verified Shield' },
  { id: 'shield-alert', defaultTooltip: 'Alert Shield' },
  { id: 'sparkles', defaultTooltip: 'Sparkles' },
  { id: 'star', defaultTooltip: 'Star' },
  { id: 'flame', defaultTooltip: 'Flame' },

  // Row 2
  { id: 'trophy', defaultTooltip: 'Trophy' },
  { id: 'medal', defaultTooltip: 'Medal' },
  { id: 'ribbon', defaultTooltip: 'Ribbon' },
  { id: 'badge-check', defaultTooltip: 'Verified Badge' },
  { id: 'badge-plus', defaultTooltip: 'Plus Badge' },
  { id: 'badge-dollar-sign', defaultTooltip: 'Patron Badge' },
  { id: 'heart', defaultTooltip: 'Heart' },
  { id: 'zap', defaultTooltip: 'Lightning Bolt' },
  { id: 'diamond', defaultTooltip: 'Diamond' },

  // Row 3
  { id: 'sword', defaultTooltip: 'Sword' },
  { id: 'swords', defaultTooltip: 'Crossed Swords' },
  { id: 'wand', defaultTooltip: 'Magic Wand' },
  { id: 'wand-sparkles', defaultTooltip: 'Sparkle Wand' },
  { id: 'target', defaultTooltip: 'Target' },
  { id: 'crosshair', defaultTooltip: 'Crosshair' },
  { id: 'flag', defaultTooltip: 'Flag' },
  { id: 'anchor', defaultTooltip: 'Anchor' },
  { id: 'compass', defaultTooltip: 'Compass' },

  // Row 4
  { id: 'cat', defaultTooltip: 'Cat' },
  { id: 'dog', defaultTooltip: 'Dog' },
  { id: 'bird', defaultTooltip: 'Bird' },
  { id: 'fish', defaultTooltip: 'Fish' },
  { id: 'turtle', defaultTooltip: 'Turtle' },
  { id: 'squirrel', defaultTooltip: 'Squirrel' },
  { id: 'rat', defaultTooltip: 'Rat' },
  { id: 'panda', defaultTooltip: 'Panda' },
  { id: 'bug', defaultTooltip: 'Bug' },

  // Row 5
  { id: 'paw-print', defaultTooltip: 'Paw Print' },
  { id: 'bone', defaultTooltip: 'Bone' },
  { id: 'feather', defaultTooltip: 'Feather' },
  { id: 'ghost', defaultTooltip: 'Ghost' },
  { id: 'skull', defaultTooltip: 'Skull' },
  { id: 'bot', defaultTooltip: 'Bot' },
  { id: 'venetian-mask', defaultTooltip: 'Mask' },
  { id: 'glasses', defaultTooltip: 'Glasses' },
  { id: 'eye', defaultTooltip: 'Eye' },

  // Row 6
  { id: 'leaf', defaultTooltip: 'Leaf' },
  { id: 'sprout', defaultTooltip: 'Sprout' },
  { id: 'flower', defaultTooltip: 'Flower' },
  { id: 'flower-2', defaultTooltip: 'Blossom' },
  { id: 'trees', defaultTooltip: 'Forest' },
  { id: 'mountain', defaultTooltip: 'Mountain' },
  { id: 'droplets', defaultTooltip: 'Droplets' },
  { id: 'snowflake', defaultTooltip: 'Snowflake' },
  { id: 'tornado', defaultTooltip: 'Tornado' },

  // Row 7
  { id: 'sun', defaultTooltip: 'Sun' },
  { id: 'sunrise', defaultTooltip: 'Sunrise' },
  { id: 'sunset', defaultTooltip: 'Sunset' },
  { id: 'moon', defaultTooltip: 'Moon' },
  { id: 'cloud', defaultTooltip: 'Cloud' },
  { id: 'cloud-sun', defaultTooltip: 'Partly Sunny' },
  { id: 'cloud-rain', defaultTooltip: 'Rain Cloud' },
  { id: 'cloud-lightning', defaultTooltip: 'Storm Cloud' },
  { id: 'tent', defaultTooltip: 'Camp' },

  // Row 8
  { id: 'rocket', defaultTooltip: 'Rocket' },
  { id: 'orbit', defaultTooltip: 'Orbit' },
  { id: 'atom', defaultTooltip: 'Atom' },
  { id: 'dna', defaultTooltip: 'DNA' },
  { id: 'brain', defaultTooltip: 'Brain' },
  { id: 'telescope', defaultTooltip: 'Telescope' },
  { id: 'microscope', defaultTooltip: 'Microscope' },
  { id: 'beaker', defaultTooltip: 'Beaker' },
  { id: 'flask-conical', defaultTooltip: 'Alchemist Flask' },

  // Row 9
  { id: 'palette', defaultTooltip: 'Palette' },
  { id: 'pipette', defaultTooltip: 'Eyedropper' },
  { id: 'paintbrush', defaultTooltip: 'Paintbrush' },
  { id: 'brush', defaultTooltip: 'Brush' },
  { id: 'pen-tool', defaultTooltip: 'Pen Tool' },
  { id: 'layers', defaultTooltip: 'Layers' },
  { id: 'blend', defaultTooltip: 'Blend' },
  { id: 'contrast', defaultTooltip: 'Contrast' },
  { id: 'origami', defaultTooltip: 'Origami' },

  // Row 10
  { id: 'guitar', defaultTooltip: 'Guitar' },
  { id: 'drum', defaultTooltip: 'Drum' },
  { id: 'mic', defaultTooltip: 'Microphone' },
  { id: 'headphones', defaultTooltip: 'Headphones' },
  { id: 'disc', defaultTooltip: 'Vinyl Disc' },
  { id: 'radio', defaultTooltip: 'Radio' },
  { id: 'camera', defaultTooltip: 'Camera' },
  { id: 'aperture', defaultTooltip: 'Aperture' },
  { id: 'film', defaultTooltip: 'Film' },

  // Row 11
  { id: 'gamepad', defaultTooltip: 'Gamepad' },
  { id: 'joystick', defaultTooltip: 'Joystick' },
  { id: 'dices', defaultTooltip: 'Dice' },
  { id: 'puzzle', defaultTooltip: 'Puzzle Piece' },
  { id: 'chess-king', defaultTooltip: 'King' },
  { id: 'chess-queen', defaultTooltip: 'Queen' },
  { id: 'chess-knight', defaultTooltip: 'Knight' },
  { id: 'party-popper', defaultTooltip: 'Celebration' },
  { id: 'gift', defaultTooltip: 'Gift' },

  // Row 12
  { id: 'coffee', defaultTooltip: 'Coffee' },
  { id: 'cake', defaultTooltip: 'Cake' },
  { id: 'cherry', defaultTooltip: 'Cherry' },
  { id: 'apple', defaultTooltip: 'Apple' },
  { id: 'citrus', defaultTooltip: 'Citrus' },
  { id: 'cookie', defaultTooltip: 'Cookie' },
  { id: 'candy', defaultTooltip: 'Candy' },
  { id: 'croissant', defaultTooltip: 'Croissant' },
  { id: 'donut', defaultTooltip: 'Donut' },

  // Row 13
  { id: 'cup-soda', defaultTooltip: 'Soda Cup' },
  { id: 'ice-cream-cone', defaultTooltip: 'Ice Cream' },
  { id: 'utensils', defaultTooltip: 'Utensils' },
  { id: 'flame-kindling', defaultTooltip: 'Campfire' },
  { id: 'hammer', defaultTooltip: 'Hammer' },
  { id: 'axe', defaultTooltip: 'Axe' },
  { id: 'pickaxe', defaultTooltip: 'Pickaxe' },
  { id: 'anvil', defaultTooltip: 'Anvil' },
  { id: 'wrench', defaultTooltip: 'Wrench' },

  // Row 14
  { id: 'scissors', defaultTooltip: 'Scissors' },
  { id: 'stamp', defaultTooltip: 'Stamp' },
  { id: 'drafting-compass', defaultTooltip: 'Architect' },
  { id: 'sliders-horizontal', defaultTooltip: 'Sliders' },
  { id: 'terminal', defaultTooltip: 'Terminal' },
  { id: 'code-xml', defaultTooltip: 'Code' },
  { id: 'cpu', defaultTooltip: 'Processor' },
  { id: 'database', defaultTooltip: 'Database' },
  { id: 'hard-drive', defaultTooltip: 'Storage' },

  // Row 15
  { id: 'key-round', defaultTooltip: 'Passkey' },
  { id: 'key', defaultTooltip: 'Key' },
  { id: 'lock', defaultTooltip: 'Lock' },
  { id: 'unlock', defaultTooltip: 'Unlock' },
  { id: 'map', defaultTooltip: 'Map' },
  { id: 'globe', defaultTooltip: 'Globe' },
  { id: 'ship', defaultTooltip: 'Ship' },
  { id: 'plane', defaultTooltip: 'Plane' },
  { id: 'lightbulb', defaultTooltip: 'Lightbulb' },

  // Row 16
  { id: 'flashlight', defaultTooltip: 'Flashlight' },
  { id: 'radar', defaultTooltip: 'Radar' },
  { id: 'pyramid', defaultTooltip: 'Pyramid' },
  { id: 'hexagon', defaultTooltip: 'Hexagon' },
  { id: 'pentagon', defaultTooltip: 'Pentagon' },
  { id: 'octagon', defaultTooltip: 'Octagon' },
  { id: 'circle-dot', defaultTooltip: 'Bullseye' },
  { id: 'hourglass', defaultTooltip: 'Hourglass' },
  { id: 'ticket', defaultTooltip: 'Ticket' },
] as const;

export function getBadgeIconTooltip(iconName: unknown): string {
  const key = String(iconName || '').trim().toLowerCase();
  if (key === PRESET_EMBLEM_ICON_NAMES.MAGGIE_SHARK) return 'Maggie';
  if (key === PRESET_EMBLEM_ICON_NAMES.OWNER_GEM) return 'Owner';
  if (key === PRESET_EMBLEM_ICON_NAMES.ADMIN_SHIELD) return 'Admin';
  if (key === PRESET_EMBLEM_ICON_NAMES.MOD_SHIELD) return 'Moderator';
  const match = BADGE_ICON_CATALOG.find((item) => item.id === key);
  return match?.defaultTooltip || 'Badge';
}

/**
 * Resolves the public hover tooltip for an assigned badge.
 * Never exposes the admin documentation `name` when `description` and `customLabel` are blank.
 */
export function getPublicBadgeTooltip(
  badge: { customLabel?: string | null; description?: string | null } | null | undefined
): string {
  if (!badge) return '';
  const custom = typeof badge.customLabel === 'string' ? badge.customLabel.trim() : '';
  if (custom) return custom;
  return typeof badge.description === 'string' ? badge.description.trim() : '';
}
