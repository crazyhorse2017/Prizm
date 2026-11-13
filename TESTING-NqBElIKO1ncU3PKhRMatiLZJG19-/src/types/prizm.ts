export type PrizmPage =
  | 'home'
  | 'explorer'
  | 'harmony'
  | 'pairing'
  | 'theory'
  | 'catalog'
  | 'color-of-the-day'
  | 'quick-create'
  | 'palette-maker'
  | 'image-extractor'
  | 'gradient-generator'
  | 'contrast'
  | 'gamut-inspector'
  | 'design-preview'
  | 'css-generator'
  | 'saved'
  | 'settings'
  | 'profile'
  | 'prizm-ai';

export type AccentPresetId = 'purple' | 'coral' | 'green' | 'blue' | 'gold';

export type ThemeMode = 'dark' | 'light';

export type HarmonyType =
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'split-complementary'
  | 'triadic'
  | 'tetradic';

export type ColorblindnessType =
  | 'normal'
  | 'deuteranopia'
  | 'protanopia'
  | 'tritanopia'
  | 'achromatopsia';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface HsvColor {
  h: number;
  s: number;
  v: number;
}

export interface HwbColor {
  h: number;
  w: number;
  b: number;
}

export interface CmykColor {
  c: number;
  m: number;
  y: number;
  k: number;
}

export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

export interface SavedColorItem {
  id: string;
  hex: string;
  name?: string;
  family?: string;
  tags?: string[];
  createdAt: number;
}

export interface HarmonyMoodSwatch {
  hex: string;
  name: string;
  role: string;
  reason: string;
}

export interface HarmonyMoodSuggestion {
  baseColor: string;
  moodTitle: string;
  trendInsight: string;
  recommendedHarmony: HarmonyType;
  colors: HarmonyMoodSwatch[];
  source: 'gemini' | 'math';
}

export interface SavedPaletteItem {
  id: string;
  name: string;
  colors: string[];
  harmony?: string;
  createdAt: number;
}

export interface GradientStop {
  id: string;
  color: string;
  position: number;
}

export type GradientType = 'linear' | 'radial' | 'conic' | 'mesh';

export type GradientMotionPreset = 'none' | 'slow-rotate' | 'aura-drift' | 'prism-shimmer';

export interface MeshPoint {
  id: string;
  color: string;
  x: number;
  y: number;
}

export interface TrendingPalette {
  id: string;
  name: string;
  community: string;
  trendTag: string;
  description: string;
  colors: string[];
}

export interface PrizmSettings {
  theme: ThemeMode;
  accent: AccentPresetId;
}

export interface SocialLinks {
  instagram: string;
  dribbble: string;
  twitter: string;
  website: string;
}

export interface UserProfile {
  signedIn: boolean;
  username: string;
  displayName: string;
  email: string;
  phone: string;
  authProvider: 'email' | 'google' | 'apple' | 'microsoft';
  emailVerified: boolean;
  smsVerified: boolean;
  bio: string;
  avatarUrl: string;
  socials: SocialLinks;
  friends: string[];
}

export interface ProfilePost {
  id: string;
  authorUsername: string;
  authorName: string;
  authorAvatar: string;
  title: string;
  caption: string;
  type: 'color' | 'palette';
  colors: string[];
  createdAt: number;
  likes: number;
}

export interface CatalogColorEntry {
  name: string;
  hex: string;
  family: string;
  description: string;
  history: string;
  psychology: string;
  meaning: string;
  applications: string[];
  tags?: string[];
  isSaved?: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}
