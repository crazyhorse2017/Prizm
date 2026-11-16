import React, { useId } from 'react';
import {
  Anchor,
  Anvil,
  Aperture,
  Apple,
  Atom,
  Award,
  Axe,
  BadgeCheck,
  BadgeDollarSign,
  BadgePlus,
  Beaker,
  Bell,
  Bird,
  Blend,
  Bone,
  Bot,
  Brain,
  Brush,
  Bug,
  Cake,
  Camera,
  Candy,
  Cat,
  Cherry,
  ChessKing,
  ChessKnight,
  ChessQueen,
  CircleDot,
  Citrus,
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSun,
  CodeXml,
  Compass,
  Contrast,
  Coffee,
  Cookie,
  Cpu,
  Croissant,
  Crosshair,
  Crown,
  CupSoda,
  Database,
  Diamond,
  Dices,
  Disc,
  Dog,
  Donut,
  DraftingCompass,
  Droplets,
  Drum,
  Dna,
  Eye,
  Feather,
  Film,
  Fish,
  Flag,
  Flame,
  FlameKindling,
  Flashlight,
  FlaskConical,
  Flower,
  Flower2,
  Gamepad,
  Gem,
  Ghost,
  Gift,
  Glasses,
  Globe,
  Guitar,
  Hammer,
  HardDrive,
  Headphones,
  Heart,
  Hexagon,
  Hourglass,
  IceCreamCone,
  Joystick,
  Key,
  KeyRound,
  Layers,
  Leaf,
  Lightbulb,
  Lock,
  Map as MapIcon,
  Medal,
  Mic,
  Microscope,
  Moon,
  Mountain,
  Octagon,
  Orbit,
  Origami,
  Paintbrush,
  Palette,
  Panda,
  PartyPopper,
  PawPrint,
  PenTool,
  Pentagon,
  Pickaxe,
  Pipette,
  Plane,
  Puzzle,
  Pyramid,
  Radar,
  Radio,
  Rat,
  Ribbon,
  Rocket,
  Scissors,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Ship,
  Skull,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Sprout,
  Squirrel,
  Stamp,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Sword,
  Swords,
  Target,
  Telescope,
  Tent,
  Terminal,
  Ticket,
  Tornado,
  Trees,
  Trophy,
  Turtle,
  Unlock,
  Utensils,
  VenetianMask,
  Wand,
  WandSparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { PRESET_EMBLEM_ICON_NAMES } from '../../utils/badgeIcons.ts';
import { parseBadgeSvgSpec } from '../../utils/svgBadge.ts';
import { MaggieSharkGlyph } from './MaggieSharkBadge.tsx';
import { OwnerGemGlyph } from './OwnerGemBadge.tsx';
import { AdminShieldGlyph } from './AdminShieldBadge.tsx';

export const BADGE_ICON_COMPONENTS: Record<string, any> = {
  award: Award,
  crown: Crown,
  gem: Gem,
  shield: Shield,
  'shield-check': ShieldCheck,
  'shield-alert': ShieldAlert,
  sparkles: Sparkles,
  star: Star,
  flame: Flame,
  trophy: Trophy,
  medal: Medal,
  ribbon: Ribbon,
  'badge-check': BadgeCheck,
  'badge-plus': BadgePlus,
  'badge-dollar-sign': BadgeDollarSign,
  heart: Heart,
  zap: Zap,
  diamond: Diamond,
  sword: Sword,
  swords: Swords,
  wand: Wand,
  'wand-sparkles': WandSparkles,
  target: Target,
  crosshair: Crosshair,
  flag: Flag,
  anchor: Anchor,
  compass: Compass,
  cat: Cat,
  dog: Dog,
  bird: Bird,
  fish: Fish,
  turtle: Turtle,
  squirrel: Squirrel,
  rat: Rat,
  panda: Panda,
  bug: Bug,
  'paw-print': PawPrint,
  bone: Bone,
  feather: Feather,
  ghost: Ghost,
  skull: Skull,
  bot: Bot,
  'venetian-mask': VenetianMask,
  glasses: Glasses,
  eye: Eye,
  leaf: Leaf,
  sprout: Sprout,
  flower: Flower,
  'flower-2': Flower2,
  trees: Trees,
  mountain: Mountain,
  droplets: Droplets,
  snowflake: Snowflake,
  tornado: Tornado,
  sun: Sun,
  sunrise: Sunrise,
  sunset: Sunset,
  moon: Moon,
  cloud: Cloud,
  'cloud-sun': CloudSun,
  'cloud-rain': CloudRain,
  'cloud-lightning': CloudLightning,
  tent: Tent,
  rocket: Rocket,
  orbit: Orbit,
  atom: Atom,
  dna: Dna,
  brain: Brain,
  telescope: Telescope,
  microscope: Microscope,
  beaker: Beaker,
  'flask-conical': FlaskConical,
  palette: Palette,
  pipette: Pipette,
  paintbrush: Paintbrush,
  brush: Brush,
  'pen-tool': PenTool,
  layers: Layers,
  blend: Blend,
  contrast: Contrast,
  origami: Origami,
  guitar: Guitar,
  drum: Drum,
  mic: Mic,
  headphones: Headphones,
  disc: Disc,
  radio: Radio,
  camera: Camera,
  aperture: Aperture,
  film: Film,
  gamepad: Gamepad,
  joystick: Joystick,
  dices: Dices,
  puzzle: Puzzle,
  'chess-king': ChessKing,
  'chess-queen': ChessQueen,
  'chess-knight': ChessKnight,
  'party-popper': PartyPopper,
  gift: Gift,
  coffee: Coffee,
  cake: Cake,
  cherry: Cherry,
  apple: Apple,
  citrus: Citrus,
  cookie: Cookie,
  candy: Candy,
  croissant: Croissant,
  donut: Donut,
  'cup-soda': CupSoda,
  'ice-cream-cone': IceCreamCone,
  utensils: Utensils,
  'flame-kindling': FlameKindling,
  hammer: Hammer,
  axe: Axe,
  pickaxe: Pickaxe,
  anvil: Anvil,
  wrench: Wrench,
  scissors: Scissors,
  stamp: Stamp,
  'drafting-compass': DraftingCompass,
  'sliders-horizontal': SlidersHorizontal,
  terminal: Terminal,
  'code-xml': CodeXml,
  cpu: Cpu,
  database: Database,
  'hard-drive': HardDrive,
  'key-round': KeyRound,
  key: Key,
  lock: Lock,
  unlock: Unlock,
  map: MapIcon,
  globe: Globe,
  ship: Ship,
  plane: Plane,
  lightbulb: Lightbulb,
  flashlight: Flashlight,
  radar: Radar,
  pyramid: Pyramid,
  hexagon: Hexagon,
  pentagon: Pentagon,
  octagon: Octagon,
  'circle-dot': CircleDot,
  hourglass: Hourglass,
  ticket: Ticket,
  // Backwards-compatible aliases mapped safely onto canonical icons
  'wand-2': WandSparkles,
  'code-2': CodeXml,
  'gamepad-2': Gamepad,
  sliders: SlidersHorizontal,
  music: Disc,
  'music-2': Disc,
  waves: Droplets,
  smile: Sparkles,
  laugh: PartyPopper,
  bell: Bell,
  timer: Hourglass,
};

function SafeParsedSvgGlyph({
  svgMarkup,
  size,
  color,
}: {
  svgMarkup: string;
  size: number;
  color?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const spec = parseBadgeSvgSpec(svgMarkup);
  if (!spec) return null;

  const gradIdMap = new Map<string, string>();
  if (spec.gradients) {
    spec.gradients.forEach((g, idx) => {
      gradIdMap.set(g.id, `prizm-badge-grad-${uid}-${idx}`);
    });
  }

  const remapPaint = (val: string | undefined): string | undefined => {
    if (!val) return val;
    const match = /^url\(\s*#([a-zA-Z_][\w-]*)\s*\)$/i.exec(val);
    if (!match) return val;
    const scoped = gradIdMap.get(match[1]);
    return scoped ? `url(#${scoped})` : 'none';
  };

  const resolvedRootProps = {
    ...spec.rootProps,
    ...(spec.rootProps.fill ? { fill: remapPaint(spec.rootProps.fill) } : {}),
    ...(spec.rootProps.stroke ? { stroke: remapPaint(spec.rootProps.stroke) } : {}),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox={spec.viewBox}
      {...resolvedRootProps}
      aria-hidden="true"
      className="shrink-0"
      style={color ? { color } : undefined}
    >
      {spec.gradients && spec.gradients.length > 0 ? (
        <defs>
          {spec.gradients.map((grad) => {
            const scopedId = gradIdMap.get(grad.id) || grad.id;
            return React.createElement(
              grad.tag,
              { key: scopedId, id: scopedId, ...grad.props },
              grad.stops.map((stop, sIdx) =>
                React.createElement('stop', {
                  key: sIdx,
                  offset: stop.offset,
                  ...(stop.stopColor ? { stopColor: stop.stopColor } : {}),
                  ...(stop.stopOpacity ? { stopOpacity: stop.stopOpacity } : {}),
                })
              )
            );
          })}
        </defs>
      ) : null}
      {spec.shapes.map((shape, idx) => {
        const mappedProps = {
          ...shape.props,
          ...(shape.props.fill ? { fill: remapPaint(shape.props.fill) } : {}),
          ...(shape.props.stroke ? { stroke: remapPaint(shape.props.stroke) } : {}),
        };
        return React.createElement(shape.tag, { key: idx, ...mappedProps });
      })}
    </svg>
  );
}

export interface BadgeGlyphRenderOptions {
  svgMarkup?: string | null;
  iconName?: string | null;
  colorHex?: string | null;
  size: number;
  strokeWidth?: number;
}

/**
 * Unified simple-icon renderer used across public badges, Badge Catalog rows,
 * User Assignment cards, and Badge Studio preview.
 */
export function BadgeGlyphIcon({
  svgMarkup,
  iconName,
  colorHex,
  size,
  strokeWidth = 2.0,
}: BadgeGlyphRenderOptions) {
  const color = typeof colorHex === 'string' && colorHex.trim() ? colorHex.trim() : undefined;
  const trimmedSvg = String(svgMarkup || '').trim();
  if (trimmedSvg && parseBadgeSvgSpec(trimmedSvg)) {
    return <SafeParsedSvgGlyph svgMarkup={trimmedSvg} size={size} color={color} />;
  }

  const key = String(iconName || 'award').trim().toLowerCase();
  if (key === PRESET_EMBLEM_ICON_NAMES.MAGGIE_SHARK) {
    return <MaggieSharkGlyph size={size} color={color} />;
  }
  if (key === PRESET_EMBLEM_ICON_NAMES.OWNER_GEM) {
    return <OwnerGemGlyph size={size} color={color || '#07AEF5'} />;
  }
  if (key === PRESET_EMBLEM_ICON_NAMES.ADMIN_SHIELD) {
    return <AdminShieldGlyph size={size} variant="admin" color={color || '#EF4444'} />;
  }
  if (key === PRESET_EMBLEM_ICON_NAMES.MOD_SHIELD) {
    return <AdminShieldGlyph size={size} variant="moderator" color={color || '#34D399'} />;
  }

  const IconComp = BADGE_ICON_COMPONENTS[key] || Award;
  return (
    <IconComp
      size={size}
      strokeWidth={strokeWidth}
      style={color ? { color } : undefined}
      className="shrink-0"
    />
  );
}
