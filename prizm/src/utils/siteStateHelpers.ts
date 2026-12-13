import type {
  AccentPreset,
  AnnouncementLayout,
  AnnouncementRecord,
  AnnouncementStyleConfig,
  CvdMode,
  DmRetentionMode,
  RouteId,
  SiteControlsState,
  UserPreferences,
  UserProfile,
} from '../types/prizm.ts';
import { BUG_REPORT_EMAIL } from './contactEmails.ts';

export interface SiteSettings {
  theme: 'dark' | 'light';
  accent: AccentPreset;
  customAccentHex?: string;
  dmRetention?: DmRetentionMode;
  highContrast: boolean;
  cvdMode: CvdMode;
  cvdAssist: boolean;
  cvdSimulateScreen: boolean;
  bundleFormats?: string[];
  exportNaming?: 'semantic' | 'numbered';
}

export const DEFAULT_CUSTOM_ACCENT_HEX = '#8B75C9';
export const DEFAULT_DM_RETENTION_MODE: DmRetentionMode = 'never';

export const DEFAULT_ACTIVE_COLOR = '#8B75C9';

/** The Owner's favorite teal palette (bright aqua → deep sea → mint). */
export const DEFAULT_ACTIVE_PALETTE: readonly string[] = Object.freeze([
  '#43D6C5',
  '#2FAFA3',
  '#0D3B3D',
  '#071F22',
  '#E8FFFB',
]);

export const DEFAULT_SITE_SETTINGS: Readonly<SiteSettings> = Object.freeze({
  theme: 'dark',
  accent: 'purple',
  highContrast: false,
  cvdMode: 'normal',
  cvdAssist: true,
  cvdSimulateScreen: false,
});

const VALID_SESSION_ACCENTS: ReadonlySet<string> = new Set([
  'purple',
  'coral',
  'green',
  'blue',
  'gold',
  'active',
  'custom',
]);

const VALID_DM_RETENTION_MODES: ReadonlySet<string> = new Set([
  'never',
  '24h',
  'after_viewing',
]);

const HEX6_PATTERN = /^#?[0-9A-Fa-f]{6}$/;

export function sanitizePreferenceHex(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!HEX6_PATTERN.test(trimmed)) return undefined;
  return (trimmed.startsWith('#') ? trimmed : `#${trimmed}`).toUpperCase();
}

const VALID_CVD_MODES: ReadonlySet<string> = new Set([
  'normal',
  'protanopia',
  'deuteranopia',
  'tritanopia',
  'achromatopsia',
]);

/**
 * Resolves the clean session preferences for an incoming account or guest session,
 * falling back to DEFAULT_SITE_SETTINGS ('purple' accent) so previous user or
 * localStorage preferences never carry over.
 */
export function resolveNextSessionPreferences(
  preferences?: UserPreferences | null
): SiteSettings {
  if (!preferences || typeof preferences !== 'object') {
    return { ...DEFAULT_SITE_SETTINGS };
  }

  const theme: 'dark' | 'light' = preferences.theme === 'light' ? 'light' : 'dark';
  const accent: AccentPreset =
    typeof preferences.accent === 'string' && VALID_SESSION_ACCENTS.has(preferences.accent)
      ? (preferences.accent as AccentPreset)
      : DEFAULT_SITE_SETTINGS.accent;
  const highContrast =
    typeof preferences.highContrast === 'boolean'
      ? preferences.highContrast
      : DEFAULT_SITE_SETTINGS.highContrast;
  const cvdMode: CvdMode =
    typeof preferences.cvdMode === 'string' && VALID_CVD_MODES.has(preferences.cvdMode)
      ? (preferences.cvdMode as CvdMode)
      : DEFAULT_SITE_SETTINGS.cvdMode;
  const cvdAssist =
    typeof preferences.cvdAssist === 'boolean'
      ? preferences.cvdAssist
      : DEFAULT_SITE_SETTINGS.cvdAssist;
  const cvdSimulateScreen =
    typeof preferences.cvdSimulateScreen === 'boolean'
      ? preferences.cvdSimulateScreen
      : DEFAULT_SITE_SETTINGS.cvdSimulateScreen;
  const customAccentHex = sanitizePreferenceHex(preferences.customAccentHex);
  const dmRetention =
    typeof preferences.dmRetention === 'string' && VALID_DM_RETENTION_MODES.has(preferences.dmRetention)
      ? (preferences.dmRetention as DmRetentionMode)
      : undefined;
  const bundleFormats = Array.isArray(preferences.bundleFormats)
    ? preferences.bundleFormats.filter((id) => typeof id === 'string').slice(0, 40)
    : undefined;

  return {
    theme,
    accent,
    ...(bundleFormats && bundleFormats.length ? { bundleFormats } : {}),
    ...(preferences.exportNaming === 'numbered' || preferences.exportNaming === 'semantic' ? { exportNaming: preferences.exportNaming } : {}),
    ...(customAccentHex ? { customAccentHex } : {}),
    ...(dmRetention ? { dmRetention } : {}),
    highContrast,
    cvdMode,
    cvdAssist,
    cvdSimulateScreen,
  };
}

export const DISMISSED_ANNOUNCEMENTS_KEY = 'prizm_dismissed_announcements_v1';

export const ROUTE_ALIASES: Record<string, RouteId> = {
  saved: 'saved-palettes',
  'gradient-generator': 'gradients',
  ai: 'prizm-ai',
  'daily-color': 'cotd',
  theory: 'home',
};

/** Where bug reports go (Under Construction "Continue Anyway" notice + the top-bar bug button). */
export { BUG_REPORT_EMAIL };

export interface BugReportContext {
  /** Human-readable page name, e.g. "Color Explorer". */
  pageLabel?: string;
  /** Full page URL the report is about. */
  pageUrl?: string;
  /** Reporter's @username when signed in. */
  username?: string | null;
  /** Browser user agent string. */
  userAgent?: string;
  /** ISO timestamp of when the report was started. */
  timestampIso?: string;
}

export type BugReportProvider = 'gmail' | 'outlook' | 'default';

/** Recipient, subject, and template body shared by every bug-report link. */
export function buildBugReportDraft(ctx: BugReportContext = {}): { to: string; subject: string; body: string } {
  const pageLabel = String(ctx.pageLabel || '').trim() || 'Prizm';
  const subject = `Prizm Bug Report — ${pageLabel}`;
  const body = [
    'Hi Prizm team,',
    '',
    'I found a bug.',
    '',
    'What happened:',
    '',
    '',
    'What I expected to happen:',
    '',
    '',
    'Steps to reproduce:',
    '1. ',
    '2. ',
    '3. ',
    '',
    '— Details (filled in automatically) —',
    `Page: ${pageLabel}`,
    `URL: ${String(ctx.pageUrl || '').trim() || 'unknown'}`,
    `Account: ${ctx.username ? `@${String(ctx.username).replace(/^@/, '')}` : 'not signed in'}`,
    `Time: ${String(ctx.timestampIso || '').trim() || new Date().toISOString()}`,
    `Browser: ${String(ctx.userAgent || '').trim() || 'unknown'}`,
  ].join('\n');
  return { to: BUG_REPORT_EMAIL, subject, body };
}

/**
 * `mailto:` link for the computer's default email app. (No email link can set the sender —
 * the visitor's own account always fills in "From".)
 */
export function buildBugReportMailto(ctx: BugReportContext = {}): string {
  const { to, subject, body } = buildBugReportDraft(ctx);
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Gmail web compose window with To / Subject / Body pre-filled. */
export function buildBugReportGmailUrl(ctx: BugReportContext = {}): string {
  const { to, subject, body } = buildBugReportDraft(ctx);
  return (
    'https://mail.google.com/mail/?view=cm&fs=1' +
    `&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  );
}

/** Outlook on the web compose window with To / Subject / Body pre-filled. */
export function buildBugReportOutlookUrl(ctx: BugReportContext = {}): string {
  const { to, subject, body } = buildBugReportDraft(ctx);
  return (
    'https://outlook.live.com/mail/0/deeplink/compose' +
    `?to=${encodeURIComponent(to)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  );
}

/** Link for the chosen email provider. */
export function buildBugReportUrl(provider: BugReportProvider, ctx: BugReportContext = {}): string {
  if (provider === 'gmail') return buildBugReportGmailUrl(ctx);
  if (provider === 'outlook') return buildBugReportOutlookUrl(ctx);
  return buildBugReportMailto(ctx);
}

/** Defaults for the full-page Global Site Freeze screen (editable in Administrator Tools). */
export const DEFAULT_FREEZE_TITLE = 'Site Temporarily Frozen';
export const DEFAULT_FREEZE_MESSAGE =
  'Prizm is temporarily down while our team of developers fixes an issue. Check back soon.';

export const DEFAULT_SITE_STATUS: SiteControlsState = {
  siteFrozen: false,
  freezeMessage: DEFAULT_FREEZE_MESSAGE,
  underConstructionAll: false,
  underConstructionPages: [],
  comingSoonPages: [],
  comingSoonLockAccess: true,
  comingSoonTitle: 'Coming Soon',
  comingSoonMessage:
    'This studio page is currently in the works and will launch soon. Check back shortly.',
  comingSoonEta: '',
  constructionTitle: 'Under Construction',
  constructionMessage:
    'This studio workspace is currently undergoing scheduled maintenance. Check back shortly.',
  constructionEta: '',
  pageConstructionLockAccess: true,
  pageConstructionTitle: 'Under Construction',
  pageConstructionMessage: 'This page is being worked on and will be back soon. Check back shortly.',
  pageConstructionEta: '',
  freezeTitle: DEFAULT_FREEZE_TITLE,
  freezeEta: '',
  allowAdminBypass: true,
  disableRegistrations: false,
  disablePosting: false,
  disableAiStudio: false,
  updatedAt: null,
  updatedBy: null,
};

export interface ConstructionRouteOption {
  id: RouteId;
  label: string;
  group: string;
}

export const CONSTRUCTION_ROUTE_OPTIONS: ConstructionRouteOption[] = [
  { id: 'home', label: 'Home', group: 'Workspace' },
  { id: 'feed', label: 'Community Feed', group: 'Workspace' },
  { id: 'updates', label: 'Updates Log', group: 'Workspace' },
  { id: 'messages', label: 'Messages', group: 'Account' },
  { id: 'color-home', label: 'Prizm Color home', group: 'Discover' },
  { id: 'explorer', label: 'Color Explorer', group: 'Discover' },
  { id: 'harmony', label: 'Color Harmony', group: 'Discover' },
  { id: 'pairing', label: 'Smart Pairing', group: 'Discover' },
  { id: 'catalog', label: 'Hex Catalog', group: 'Discover' },
  { id: 'cotd', label: 'Color of the Day', group: 'Discover' },
  { id: 'daily-palette', label: 'Palette of the Day', group: 'Discover' },
  { id: 'eyedropper', label: 'Image Eyedropper', group: 'Create' },
  { id: 'photo-editor', label: 'Photo Editor', group: 'Create' },
  { id: 'photo-editor-pro', label: 'Photo Editor Pro', group: 'Create' },
  { id: 'quick-create', label: 'Quick Palette', group: 'Create' },
  { id: 'palette-maker', label: 'Palette Maker', group: 'Create' },
  { id: 'saved-palettes', label: 'Saved Palettes', group: 'Create' },
  { id: 'gradients', label: 'Gradient Studio', group: 'Create' },
  { id: 'contrast', label: 'Contrast Checker', group: 'Analyze & Export' },
  { id: 'design-preview', label: 'Design Preview', group: 'Analyze & Export' },
  { id: 'design-home', label: 'Design Studio home', group: 'Analyze & Export' },
  { id: 'palette-grader', label: 'Palette Grader', group: 'Analyze & Export' },
  { id: 'palette-export', label: 'Palette Export', group: 'Analyze & Export' },
  { id: 'css-generator', label: 'CSS Generator', group: 'Analyze & Export' },
  { id: 'prizm-ai', label: 'Prizm AI Studio', group: 'Analyze & Export' },
  { id: 'profile', label: 'Profile', group: 'Account' },
  { id: 'settings', label: 'Settings', group: 'Account' },
  { id: 'developer-portal', label: 'Developer Portal', group: 'Developer' },
];

export interface AnnouncementStylePreset {
  name: string;
  description: string;
  ownerOnly?: boolean;
  style: AnnouncementStyleConfig & {
    layout: AnnouncementLayout;
    surfaceBg: string;
    gradientEnd: string;
    borderColor: string;
    accentColor: string;
    textColor: string;
    mutedTextColor: string;
  };
  colors: string[];
}

export const ANNOUNCEMENT_STYLE_PRESETS: AnnouncementStylePreset[] = [
  {
    name: 'Editorial Violet',
    description: 'Studio banner gradient with soft violet glow and crisp contrast',
    style: {
      layout: 'hero_banner',
      surfaceBg: '#19142B',
      gradientEnd: '#2B1F4A',
      borderColor: '#6D4AFF',
      accentColor: '#9B82FF',
      textColor: '#F7F5FF',
      mutedTextColor: '#C9C0E8',
      titleScale: 'lg',
      showAuthor: true,
    },
    colors: ['#9B82FF', '#6D4AFF', '#19142B', '#E5DCFF'],
  },
  {
    name: 'Oceanic Glass',
    description: 'Deep teal accent card suited for feature launches and tools',
    style: {
      layout: 'accent_card',
      surfaceBg: '#0E1F28',
      gradientEnd: '#153442',
      borderColor: '#2596BE',
      accentColor: '#38BDF8',
      textColor: '#F0F9FF',
      mutedTextColor: '#94C5DB',
      titleScale: 'md',
      showAuthor: true,
    },
    colors: ['#38BDF8', '#2596BE', '#0E1F28', '#BAE6FD'],
  },
  {
    name: 'Ember Alert',
    description: 'High-visibility amber strip for maintenance windows and urgent notices',
    style: {
      layout: 'alert_strip',
      surfaceBg: '#27170C',
      gradientEnd: '#3B1F0E',
      borderColor: '#F59E0B',
      accentColor: '#FBBF24',
      textColor: '#FFFBEB',
      mutedTextColor: '#FDE68A',
      titleScale: 'sm',
      showAuthor: false,
    },
    colors: ['#FBBF24', '#F59E0B', '#27170C', '#FEF3C7'],
  },
  {
    name: 'Mono Slate',
    description: 'Minimalist graphite changelog block with neutral silver accents',
    style: {
      layout: 'changelog',
      surfaceBg: '#141519',
      gradientEnd: '#1E2026',
      borderColor: '#3E424D',
      accentColor: '#A1A8B8',
      textColor: '#F4F5F7',
      mutedTextColor: '#A1A8B8',
      titleScale: 'md',
      showAuthor: true,
    },
    colors: ['#A1A8B8', '#5B6270', '#141519', '#E5E7EB'],
  },
  {
    name: 'Prizmarine',
    description: 'Owner signature deep sea prismarine & luminous aqua accents',
    ownerOnly: true,
    style: {
      layout: 'hero_banner',
      surfaceBg: '#071F22',
      gradientEnd: '#0D3B3D',
      borderColor: '#2FAFA3',
      accentColor: '#43D6C5',
      textColor: '#E8FFFB',
      mutedTextColor: '#8BC9C1',
      titleScale: 'lg',
      showAuthor: true,
    },
    colors: ['#43D6C5', '#2FAFA3', '#0D3B3D', '#071F22', '#E8FFFB'],
  },
];

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Normalizes UI navigation route IDs (including sidebar aliases) to canonical RouteId strings.
 */
export function normalizeRouteId(route: string): string {
  const normalized = String(route || '').trim().toLowerCase();
  return ROUTE_ALIASES[normalized] || normalized;
}

/**
 * Evaluates whether the target route should show the Under Construction view for the given user.
 */
export function isRouteUnderConstruction(
  route: string,
  siteStatus: SiteControlsState | null | undefined,
  user: UserProfile | null | undefined
): boolean {
  if (!siteStatus) return false;

  const canonical = normalizeRouteId(route);
  const isAdmin = Boolean(user?.adminAccess);

  // Admins always retain access to Administrator Tools to recover site controls
  if (canonical === 'developer' && isAdmin) {
    return false;
  }

  // Global Site Freeze = every page under construction for non-admins. The freeze itself never
  // locks staff out (regardless of the preview-bypass toggle) so the site can always be recovered.
  if (siteStatus.siteFrozen && !isAdmin) {
    return true;
  }

  if (isAdmin && siteStatus.allowAdminBypass) {
    return false;
  }

  if (siteStatus.underConstructionAll) {
    return true;
  }

  const lockedPages = Array.isArray(siteStatus.underConstructionPages)
    ? siteStatus.underConstructionPages
    : [];
  return lockedPages.some((page) => normalizeRouteId(page) === canonical);
}

/**
 * True when the Global Site Freeze is what is locking this visitor out (non-admins only).
 * The Under Construction screen then shows the freeze title / message / ETA.
 */
export function isSiteFreezeLocked(
  siteStatus: SiteControlsState | null | undefined,
  user: UserProfile | null | undefined
): boolean {
  return Boolean(siteStatus?.siteFrozen) && !user?.adminAccess;
}

/**
 * Resolves the human-readable Studio page label for a route ID or alias.
 */
export function getRouteOptionLabel(route: string): string {
  const canonical = normalizeRouteId(route);
  const found = CONSTRUCTION_ROUTE_OPTIONS.find(
    (opt) => normalizeRouteId(opt.id) === canonical
  );
  if (found) return found.label;
  if (canonical === 'developer') return 'Administrator Tools';
  return 'This Page';
}

/**
 * Evaluates whether a Studio route currently carries the configurable "Coming Soon" flag.
 * 'developer' is never marked Coming Soon so administrators retain recovery access.
 */
export function isRouteMarkedComingSoon(
  route: string,
  siteStatus: SiteControlsState | null | undefined
): boolean {
  if (!siteStatus) return false;
  const canonical = normalizeRouteId(route);
  if (canonical === 'developer') return false;
  const comingSoonPages = Array.isArray(siteStatus.comingSoonPages)
    ? siteStatus.comingSoonPages
    : [];
  return comingSoonPages.some((page) => normalizeRouteId(page) === canonical);
}

/**
 * Evaluates whether navigating to the target route should show the locked Coming Soon screen.
 * Admins retain preview access when allowAdminBypass is enabled, and Administrator Tools stays unlocked.
 */
export function isRouteComingSoonLocked(
  route: string,
  siteStatus: SiteControlsState | null | undefined,
  user: UserProfile | null | undefined
): boolean {
  if (!siteStatus) return false;
  if (isRouteUnderConstruction(route, siteStatus, user)) return false;

  const canonical = normalizeRouteId(route);
  const isAdmin = Boolean(user?.adminAccess);
  if (canonical === 'developer' && isAdmin) {
    return false;
  }
  if (isAdmin && siteStatus.allowAdminBypass) {
    return false;
  }
  if (siteStatus.comingSoonLockAccess === false) {
    return false;
  }
  return isRouteMarkedComingSoon(canonical, siteStatus);
}

/**
 * Validates announcement CTA URLs, permitting empty, relative paths, anchors, and http(s) URLs.
 */
export function isSafeAnnouncementUrl(url: string | null | undefined): boolean {
  const trimmed = String(url ?? '').trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('//')) return false;
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;

  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getAnnouncementDismissKey(
  announcement: Pick<AnnouncementRecord, 'id' | 'updatedAt'>
): string {
  return `${announcement.id}:${announcement.updatedAt || ''}`;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return null;
}

export function readDismissedAnnouncementMap(storage?: StorageLike | null): Record<string, string> {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) return {};
  try {
    const raw = target.getItem(DISMISSED_ANNOUNCEMENTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string') {
        result[key] = value;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function markAnnouncementDismissed(
  id: string,
  updatedAt: string,
  storage?: StorageLike | null
): Record<string, string> {
  const target = storage === undefined ? getDefaultStorage() : storage;
  const current = readDismissedAnnouncementMap(target);
  const next: Record<string, string> = {
    ...current,
    [id]: String(updatedAt || ''),
  };
  if (target) {
    try {
      target.setItem(DISMISSED_ANNOUNCEMENTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota / storage write failures
    }
  }
  return next;
}

export function filterVisibleAnnouncements(
  announcements: AnnouncementRecord[],
  dismissedMap: Record<string, string>
): AnnouncementRecord[] {
  const map = dismissedMap || {};
  return (announcements || []).filter((item) => {
    if (!item || !item.active) return false;
    if (!item.dismissible) return true;
    if (!Object.prototype.hasOwnProperty.call(map, item.id)) return true;
    return map[item.id] !== String(item.updatedAt || '');
  });
}
