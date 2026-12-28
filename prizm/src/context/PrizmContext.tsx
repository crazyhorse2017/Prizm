import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  AccentPreset,
  AdminRole,
  AiQuotaState,
  AnnouncementRecord,
  AuthSessionBundle,
  CookieConsentState,
  CvdMode,
  DmAttachment,
  DmRetentionMode,
  ExportFormat,
  FriendRecord,
  FriendRequestsBundle,
  PlanTier,
  SavedColorEntry,
  SavedPaymentMethod,
  SiteControlsState,
  SupportSessionInfo,
  SuspendedAccountNotice,
  ThemeMode,
  UserProfile,
  UsernameWarningInfo,
  WebpagePaletteRoles,
} from '../types/prizm.ts';
import { apiClient } from '../utils/apiClient.ts';
import { ensureUserE2EEKeys } from '../utils/e2ee.ts';
import {
  DEFAULT_ACTIVE_COLOR,
  DEFAULT_ACTIVE_PALETTE,
  DEFAULT_CUSTOM_ACCENT_HEX,
  DEFAULT_SITE_STATUS,
  normalizeRouteId,
  resolveNextSessionPreferences,
} from '../utils/siteStateHelpers.ts';
import {
  generateHarmony,
  hslToRgb,
  normalizeHex,
  rgbToHex,
  rgbToHsl,
  hexToRgb,
  recommendedTextColor,
  adjustContrastColor,
  PALETTE_MAX_COLORS,
} from '../utils/colorMath.ts';
import {
  clearGuestStateStorage,
  readGuestStateIfAllowed,
  persistGuestStateIfAllowed,
  getCookieConsent,
  shouldShowCookieBanner,
  acceptAllCookies as acceptAllCookiesUtil,
  declineCookies as declineCookiesUtil,
  saveCustomCookies as saveCustomCookiesUtil,
  reopenCookieBanner as reopenCookieBannerUtil,
  DEFAULT_GUEST_STATE,
} from '../utils/cookieConsent.ts';
import { readWorkingPalette, writeWorkingPalette } from '../utils/workingPalette.ts';
import { readSessionHint, writeSessionHint, clearSessionHint } from '../utils/sessionHint.ts';
import { getTierEntitlements, canUseExportFormat } from '../utils/plans.ts';
import { resolveKeyboardShortcut } from '../utils/keyboardShortcuts.ts';

export interface WorkspaceSettings {
  theme: ThemeMode;
  accent: AccentPreset;
  highContrast: boolean;
  cvdMode: CvdMode;
  cvdAssist: boolean;
  cvdSimulateScreen: boolean;
  customAccentHex?: string;
  dmRetention?: DmRetentionMode;
  bundleFormats?: string[];
  exportNaming?: 'semantic' | 'numbered';
}

export interface ToastItem {
  id: string;
  message: string;
  type: string;
}

export interface ConfirmDialogConfig {
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  danger?: boolean;
}

export interface ConfirmDialogState extends ConfirmDialogConfig {
  resolve: (accepted: boolean) => void;
}

export interface PickerModalState {
  initialHex: string;
  onApply?: (hex: string) => void;
}

export interface MixerModalState {
  open: boolean;
  initialColors: any;
}

export function isDeveloperPortalRoute(
  pathname: string = typeof window !== 'undefined' ? window.location.pathname : ''
): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  // The CSS Generator lives inside the portal at /dev/css-generator.
  return normalized === '/dev' || normalized === '/dev/css-generator' || normalized === '/developer-portal'; // old-path-ok: the portal's old address still opens it
}

const VALID_STUDIO_PAGES: ReadonlySet<string> = new Set([
  'color-home',
  'design-home',
  'palette-grader',
  'palette-export',
  'stylesheet-studio',
  'home',
  'explorer',
  'harmony',
  'pairing',
  'catalog',
  'daily-color',
  'daily-palette',
  'quick-create',
  'palette-maker',
  'gradient-generator',
  'eyedropper',
  'photo-editor',
  'photo-editor-pro',
  'contrast',
  'design-preview',
  'css-generator',
  'feed',
  'messages',
  'updates',
  'saved',
  'ai',
  'profile',
  'settings',
  'developer',
  'about',
  'privacy',
  'terms',
  'pricing',
  'faq',
  'credits',
]);

/**
 * Page id for URLs that match no Studio page. Not a route in App.tsx's switch: AppShell shows the
 * 404 screen for it, and the URL stays as typed (so the visitor can see the mistake).
 */
export const NOT_FOUND_PAGE = 'not-found';

export const STUDIO_PAGE_TO_PATH: Readonly<Record<string, string>> = Object.freeze({
  home: '/',
  'color-home': '/color',
  explorer: '/color/explorer',
  harmony: '/color/harmony',
  pairing: '/color/pairing',
  catalog: '/color/catalog',
  'daily-color': '/color/daily-color',
  'daily-palette': '/color/daily-palette',
  'quick-create': '/color/quick-create',
  'palette-maker': '/color/palette-maker',
  'gradient-generator': '/design/gradient-generator',
  eyedropper: '/color/eyedropper',
  'photo-editor': '/design/photo-editor',
  'photo-editor-pro': '/design/photo-editor-pro',
  contrast: '/design/contrast',
  'design-preview': '/design/preview',
  'design-home': '/design',
  'palette-grader': '/design/palette-grader',
  'palette-export': '/design/export',
  'stylesheet-studio': '/design/stylesheets',
  'css-generator': '/dev/css-generator',
  feed: '/feed',
  messages: '/messages',
  updates: '/updates',
  saved: '/saved',
  ai: '/prizm-ai',
  profile: '/profile',
  settings: '/settings',
  developer: '/administrator-tools',
  about: '/about',
  privacy: '/privacy',
  terms: '/terms',
  pricing: '/pricing',
  faq: '/faq',
  credits: '/credits',
});

export const STUDIO_PATH_TO_PAGE: Readonly<Record<string, string>> = Object.freeze({
  '/': 'home',
  '/home': 'home',
  '/color': 'color-home',
  '/design': 'design-home',
  '/design/palette-grader': 'palette-grader',
  '/design/export': 'palette-export',
  '/design/stylesheets': 'stylesheet-studio',
  '/color/explorer': 'explorer',
  '/explorer': 'explorer',
  '/color-explorer': 'explorer',
  '/color/harmony': 'harmony',
  '/harmony': 'harmony',
  '/color-harmony': 'harmony',
  '/color/pairing': 'pairing',
  '/pairing': 'pairing',
  '/color-pairing': 'pairing',
  '/color/catalog': 'catalog',
  '/catalog': 'catalog',
  '/color-catalog': 'catalog',
  '/color/daily-color': 'daily-color',
  '/daily-color': 'daily-color',
  '/color-of-the-day': 'daily-color',
  '/cotd': 'daily-color',
  '/color/daily-palette': 'daily-palette',
  '/daily-palette': 'daily-palette',
  '/palette-of-the-day': 'daily-palette',
  '/color/quick-create': 'quick-create',
  '/quick-create': 'quick-create',
  '/color/palette-maker': 'palette-maker',
  '/palette-maker': 'palette-maker',
  '/design/gradient-generator': 'gradient-generator',
  '/gradient-generator': 'gradient-generator',
  '/gradients': 'gradient-generator',
  '/color/eyedropper': 'eyedropper',
  '/eyedropper': 'eyedropper',
  '/image-eyedropper': 'eyedropper',
  '/design/photo-editor': 'photo-editor',
  '/design/photo-editor-pro': 'photo-editor-pro',
  '/photo-editor': 'photo-editor',
  '/image-editor': 'photo-editor',
  '/editor': 'photo-editor',
  '/design/contrast': 'contrast',
  '/contrast': 'contrast',
  '/contrast-checker': 'contrast',
  '/design/preview': 'design-preview',
  '/design-preview': 'design-preview',
  '/dev/css-generator': 'css-generator',
  '/css-generator': 'css-generator',
  '/feed': 'feed',
  '/community': 'feed',
  '/messages': 'messages',
  '/dm': 'messages',
  '/dms': 'messages',
  '/updates': 'updates',
  '/changelog': 'updates',
  '/saved': 'saved',
  '/saved-palettes': 'saved',
  '/prizm-ai': 'ai',
  '/ai': 'ai',
  '/profile': 'profile',
  '/settings': 'settings',
  '/administrator-tools': 'developer',
  '/admin': 'developer',
  '/developer': 'developer',
  '/about': 'about',
  '/about-us': 'about',
  '/privacy': 'privacy',
  '/privacy-policy': 'privacy',
  '/terms': 'terms',
  '/terms-of-service': 'terms',
  '/tos': 'terms',
  '/pricing': 'pricing',
  '/plans': 'pricing',
  '/faq': 'faq',
  '/questions': 'faq',
  '/credits': 'credits',
  '/acknowledgements': 'credits',
});

/**
 * Pages switched off without deleting them: their data and code stay, and every way in lands on Home.
 * The community feed was hidden on 2026-12-12; remove it from this set to bring it back.
 */
export const HIDDEN_STUDIO_PAGES: ReadonlySet<string> = new Set(['feed']);

const unhidePage = (page: string): string => (HIDDEN_STUDIO_PAGES.has(page) ? 'home' : page);

export function resolveStudioTargetPage(pageId: string | null | undefined): string {
  const trimmed = String(pageId || '').trim().toLowerCase();
  if (!trimmed || trimmed === 'theory') return 'home';
  const asPath = trimmed.startsWith('/') ? trimmed.replace(/\/+$/, '') || '/' : `/${trimmed}`;
  if (STUDIO_PATH_TO_PAGE[asPath]) {
    return unhidePage(STUDIO_PATH_TO_PAGE[asPath]);
  }
  return VALID_STUDIO_PAGES.has(trimmed) ? unhidePage(trimmed) : 'home';
}

export function getStudioPagePath(pageId: string | null | undefined): string {
  const resolved = resolveStudioTargetPage(pageId);
  return STUDIO_PAGE_TO_PATH[resolved] || '/';
}

export function resolveViewedUsernameFromLocation(
  pathname: string = typeof window !== 'undefined' ? window.location.pathname : '/'
): string | null {
  const raw = String(pathname || '/').trim().replace(/\/+$/, '');
  const match = raw.match(/^\/u\/([a-zA-Z0-9_]{3,24})$/i);
  return match ? match[1] : null;
}

export function resolveStudioPageFromLocation(
  pathname: string = typeof window !== 'undefined' ? window.location.pathname : '/',
  search: string = typeof window !== 'undefined' ? window.location.search : ''
): string {
  if (resolveViewedUsernameFromLocation(pathname)) {
    return 'profile';
  }
  const normalizedPath = (String(pathname || '/').trim().toLowerCase().replace(/\/+$/, '')) || '/';
  if (normalizedPath !== '/' && STUDIO_PATH_TO_PAGE[normalizedPath]) {
    return unhidePage(STUDIO_PATH_TO_PAGE[normalizedPath]);
  }
  if (search) {
    const pageParam = new URLSearchParams(search).get('page');
    if (pageParam) {
      return resolveStudioTargetPage(pageParam);
    }
  }
  // A path that matches nothing gets the 404 screen instead of silently showing the home page.
  return STUDIO_PATH_TO_PAGE[normalizedPath] || NOT_FOUND_PAGE;
}

export interface ModalReasonState {
  open: boolean;
  reason: string;
  initialMode?: 'login' | 'register';
}

export interface CheckoutModalState extends ModalReasonState {
  initialTier?: PlanTier;
  returnPath?: '/' | '/dev';
}

export interface PrizmContextValue {
  currentPage: string;
  viewedProfileUsername: string | null;
  openUserProfile: (username: string) => void;
  clearViewedProfile: () => void;
  navigate: (pageId: string) => void;
  activeColor: string;
  setActiveColor: (hex: string) => void;
  activePalette: string[];
  setActivePalette: (colors: string[]) => void;
  /** Custom swatch names by position ("" = default "Color N"). May be shorter than the palette. */
  paletteColorNames: string[];
  setPaletteColorNames: (names: string[]) => void;
  applyHarmonyToPalette: (mode: string) => void;
  settings: WorkspaceSettings;
  setSettings: (updater: Partial<WorkspaceSettings> | ((prev: WorkspaceSettings) => WorkspaceSettings)) => void;
  toggleTheme: () => void;
  randomizeActiveColor: () => void;
  backendStatus: { checked: boolean; d1Bound: boolean };
  /** True on load while a previously signed-in session is being restored (avoids a Guest Mode flash). */
  sessionRestoring: boolean;
  /** True once the first announcements load finished (or timed out). */
  announcementsReady: boolean;
  user: UserProfile | null;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  planTier: PlanTier;
  isAdmin: boolean;
  isModerator: boolean;
  adminRole: AdminRole | null;
  entitlements: ReturnType<typeof getTierEntitlements>;
  aiQuota: AiQuotaState;
  setAiQuota: React.Dispatch<React.SetStateAction<AiQuotaState>>;
  savedPaymentMethods: SavedPaymentMethod[];
  setSavedPaymentMethods: React.Dispatch<React.SetStateAction<SavedPaymentMethod[]>>;
  deletePaymentMethod: (id: string) => Promise<boolean>;
  canUseExport: (format: string | ExportFormat) => boolean;
  checkoutModal: CheckoutModalState;
  openCheckoutModal: (
    reason?: string,
    options?: { initialTier?: PlanTier; returnPath?: '/' | '/dev' }
  ) => void;
  closeCheckoutModal: () => void;
  cookieConsent: CookieConsentState;
  cookieBannerOpen: boolean;
  acceptAllCookies: () => CookieConsentState;
  declineCookies: () => CookieConsentState;
  saveCustomCookies: (options?: { preferences?: boolean; analytics?: boolean }) => CookieConsentState;
  reopenCookieBanner: () => CookieConsentState;
  closeCookieBanner: () => void;
  savedColors: SavedColorEntry[];
  setSavedColors: React.Dispatch<React.SetStateAction<SavedColorEntry[]>>;
  savedPalettes: any[];
  setSavedPalettes: React.Dispatch<React.SetStateAction<any[]>>;
  friends: FriendRecord[];
  setFriends: React.Dispatch<React.SetStateAction<FriendRecord[]>>;
  friendRequests: FriendRequestsBundle;
  setFriendRequests: React.Dispatch<React.SetStateAction<FriendRequestsBundle>>;
  sendFriendRequest: (username: string) => Promise<{ ok: boolean; status: number; data: any }>;
  acceptFriendRequest: (requestId: string) => Promise<{ ok: boolean; status: number; data: any }>;
  denyFriendRequest: (requestId: string) => Promise<{ ok: boolean; status: number; data: any }>;
  cancelFriendRequest: (requestId: string) => Promise<{ ok: boolean; status: number; data: any }>;
  removeFriend: (friendId: string) => Promise<{ ok: boolean; status: number; data: any }>;
  applyAuthSessionBundle: (
    bundle: Partial<AuthSessionBundle> | null | undefined,
    opts?: { previousUserId?: string | null; forceReset?: boolean }
  ) => void;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  siteStatus: SiteControlsState;
  setSiteStatus: React.Dispatch<React.SetStateAction<SiteControlsState>>;
  refreshSiteStatus: () => Promise<void>;
  announcements: AnnouncementRecord[];
  setAnnouncements: React.Dispatch<React.SetStateAction<AnnouncementRecord[]>>;
  refreshAnnouncements: () => Promise<void>;
  requireAuth: (reason?: string) => boolean;
  saveColorToAccount: (hexInput?: string, customName?: string) => Promise<boolean>;
  savePaletteToAccount: (colorsInput?: string[], name?: string) => Promise<boolean>;
  toasts: ToastItem[];
  showToast: (message: string, type?: string) => void;
  dismissToast: (id: string) => void;
  confirmState: ConfirmDialogState | null;
  openConfirm: (config: ConfirmDialogConfig) => Promise<boolean>;
  pickerState: PickerModalState | null;
  setPickerState: React.Dispatch<React.SetStateAction<PickerModalState | null>>;
  openColorPicker: (initialHex: string, onApply?: (hex: string) => void) => void;
  mixerState: MixerModalState;
  openColorMixer: (initialColors?: any) => void;
  closeColorMixer: () => void;
  authModal: ModalReasonState;
  setAuthModal: React.Dispatch<React.SetStateAction<ModalReasonState>>;
  shortcutsOpen: boolean;
  setShortcutsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  /** The floating Prizm AI chat (bottom right). navigate('ai') opens it instead of a page. */
  aiChatOpen: boolean;
  setAiChatOpen: React.Dispatch<React.SetStateAction<boolean>>;
  webpagePostDraft: WebpagePaletteRoles | null;
  setWebpagePostDraft: React.Dispatch<React.SetStateAction<WebpagePaletteRoles | null>>;
  designPreviewRoles: WebpagePaletteRoles | null;
  setDesignPreviewRoles: React.Dispatch<React.SetStateAction<WebpagePaletteRoles | null>>;
  shareWebpagePaletteToFeed: (roles: WebpagePaletteRoles) => void;
  openWebpagePaletteInPreview: (roles: WebpagePaletteRoles) => void;
  suspendedLock: SuspendedAccountNotice | null;
  setSuspendedLock: (notice: SuspendedAccountNotice | null) => void;
  clearSuspendedLock: () => void;
  supportSession: SupportSessionInfo | null;
  exitSupportSession: () => Promise<void>;
  usernameWarning: UsernameWarningInfo | null;
  setUsernameWarning: React.Dispatch<React.SetStateAction<UsernameWarningInfo | null>>;
  unreadMessagesCount: number;
  setUnreadMessagesCount: React.Dispatch<React.SetStateAction<number>>;
  pendingMessageRequestsCount: number;
  setPendingMessageRequestsCount: React.Dispatch<React.SetStateAction<number>>;
  dmShareDraft: DmAttachment | null;
  setDmShareDraft: React.Dispatch<React.SetStateAction<DmAttachment | null>>;
  openDmShare: (attachment: DmAttachment) => void;
  /** Username whose DM thread the Messages page should open next (set via openDirectMessage). */
  /** Canonical route ids whose Under Construction screen the visitor chose to skip ("Continue Anyway"). */
  constructionBypassedPages: string[];
  continueToConstructionPage: (routeId: string) => void;
  dmOpenPeerUsername: string | null;
  setDmOpenPeerUsername: React.Dispatch<React.SetStateAction<string | null>>;
  openDirectMessage: (username: string) => void;
  badgeRevision: number;
  notifyBadgesChanged: () => Promise<void>;
}

const PrizmContext = createContext<PrizmContextValue | null>(null);

const DEFAULT_GUEST_AI_QUOTA: AiQuotaState = Object.freeze({
  usageDate: new Date().toISOString().slice(0, 10),
  creditsUsed: 0,
  creditsRemaining: 300,
  dailyLimit: 300,
  freeMoodUsesRemaining: 3,
  moodUses: 0,
  unlimited: false,
});

export function PrizmProvider({ children }: { children: ReactNode }) {
  const initialGuest = readGuestStateIfAllowed(null, DEFAULT_GUEST_STATE);
  // Signed-in last time? Start with that account's theme instead of the dark default.
  const [initialSessionHint] = useState(() => readSessionHint());

  const [currentPage, setCurrentPage] = useState<string>(() => {
    if (typeof window === 'undefined' || isDeveloperPortalRoute()) {
      return 'home';
    }
    return resolveStudioPageFromLocation(window.location.pathname, window.location.search);
  });
  // Prizm AI is a floating chat, not a page: /prizm-ai and ?chat=open land on Home with the chat open.
  const [aiChatOpen, setAiChatOpen] = useState<boolean>(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('chat') === 'open'
  );
  useEffect(() => {
    if (currentPage !== 'ai') return;
    setCurrentPage('home');
    setAiChatOpen(true);
    window.history?.replaceState?.({ page: 'home' }, '', '/');
  }, [currentPage]);
  const [viewedProfileUsername, setViewedProfileUsername] = useState<string | null>(() => {
    if (typeof window === 'undefined' || isDeveloperPortalRoute()) {
      return null;
    }
    return resolveViewedUsernameFromLocation(window.location.pathname);
  });
  // A guest's working palette from earlier in this tab wins over the saved guest defaults.
  const [initialWorking] = useState(() => readWorkingPalette('guest'));
  const [activeColor, setActiveColorState] = useState<string>(initialWorking?.color || initialGuest.activeColor);
  const [activePalette, setActivePaletteState] = useState<string[]>(initialWorking?.palette || initialGuest.activePalette);
  const [paletteColorNames, setPaletteColorNamesState] = useState<string[]>(
    initialGuest.paletteColorNames || []
  );
  const setPaletteColorNames = useCallback((names: string[]) => {
    setPaletteColorNamesState(
      (Array.isArray(names) ? names : [])
        .slice(0, PALETTE_MAX_COLORS)
        .map((n) => (typeof n === 'string' ? n.slice(0, 32) : ''))
    );
  }, []);
  const [settings, setSettingsState] = useState<WorkspaceSettings>(() =>
    resolveNextSessionPreferences(
      initialSessionHint ? (initialSessionHint.settings as any) : initialGuest
    )
  );
  const [sessionRestoring, setSessionRestoring] = useState<boolean>(() => Boolean(initialSessionHint));
  const previousUserIdRef = useRef<string | null>(null);
  // Whose working palette this tab is keeping: null until the session is known, so nothing is
  // written under the wrong owner while it loads.
  const workingOwnerRef = useRef<string | null>(null);

  // Cookie Consent State
  const [cookieConsent, setCookieConsent] = useState<CookieConsentState>(() => getCookieConsent());
  const [cookieBannerOpen, setCookieBannerOpen] = useState<boolean>(() => shouldShowCookieBanner());

  // Backend & Account State
  const [backendStatus, setBackendStatus] = useState<{ checked: boolean; d1Bound: boolean }>({
    checked: false,
    d1Bound: false,
  });
  const [user, setUser] = useState<UserProfile | null>(null);
  const [savedColors, setSavedColors] = useState<SavedColorEntry[]>([]);
  const [savedPalettes, setSavedPalettes] = useState<any[]>([]);
  const [friends, setFriends] = useState<FriendRecord[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequestsBundle>({
    incoming: [],
    outgoing: [],
  });
  const [savedPaymentMethods, setSavedPaymentMethods] = useState<SavedPaymentMethod[]>([]);
  const [aiQuota, setAiQuota] = useState<AiQuotaState>(DEFAULT_GUEST_AI_QUOTA);
  const [siteStatus, setSiteStatus] = useState<SiteControlsState>(DEFAULT_SITE_STATUS);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  // False until the first announcements response (or a short timeout): pages wait for it so the
  // banner and the page appear together, with no layout jump.
  const [announcementsReady, setAnnouncementsReady] = useState<boolean>(false);

  // Global UI Modals & Notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);
  const [pickerState, setPickerState] = useState<PickerModalState | null>(null);
  const [mixerState, setMixerState] = useState<MixerModalState>({ open: false, initialColors: null });
  const [authModal, setAuthModal] = useState<ModalReasonState>({ open: false, reason: '' });
  const [checkoutModal, setCheckoutModal] = useState<CheckoutModalState>({ open: false, reason: '' });
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [webpagePostDraft, setWebpagePostDraft] = useState<WebpagePaletteRoles | null>(null);
  const [designPreviewRoles, setDesignPreviewRoles] = useState<WebpagePaletteRoles | null>(null);
  const [isPortalRoute, setIsPortalRoute] = useState<boolean>(() => isDeveloperPortalRoute());
  const [suspendedLock, setSuspendedLockState] = useState<SuspendedAccountNotice | null>(() => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      const raw = window.localStorage.getItem('prizm_suspended_lock_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.suspended ? parsed : null;
    } catch {
      return null;
    }
  });
  const [usernameWarning, setUsernameWarning] = useState<UsernameWarningInfo | null>(null);
  const [supportSession, setSupportSession] = useState<SupportSessionInfo | null>(null);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState<number>(0);
  const [pendingMessageRequestsCount, setPendingMessageRequestsCount] = useState<number>(0);
  const [dmShareDraft, setDmShareDraft] = useState<DmAttachment | null>(null);
  const [dmOpenPeerUsername, setDmOpenPeerUsername] = useState<string | null>(null);
  // "Continue Anyway" past Under Construction screens. Kept in memory only (no cookies/storage),
  // so it lasts until the page is reloaded.
  const [constructionBypassedPages, setConstructionBypassedPages] = useState<string[]>([]);
  const continueToConstructionPage = useCallback((routeId: string) => {
    const canonical = normalizeRouteId(routeId);
    if (!canonical) return;
    setConstructionBypassedPages((prev) => (prev.includes(canonical) ? prev : [...prev, canonical]));
  }, []);
  const [badgeRevision, setBadgeRevision] = useState<number>(0);

  const setSuspendedLock = useCallback((notice: SuspendedAccountNotice | null) => {
    setSuspendedLockState(notice);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        if (notice && notice.suspended) {
          window.localStorage.setItem('prizm_suspended_lock_v1', JSON.stringify(notice));
        } else {
          window.localStorage.removeItem('prizm_suspended_lock_v1');
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const clearSuspendedLock = useCallback(() => {
    setSuspendedLock(null);
  }, [setSuspendedLock]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isDeveloperPortalRoute() && !resolveViewedUsernameFromLocation(window.location.pathname)) {
      const targetPath = getStudioPagePath(currentPage);
      const params = new URLSearchParams(window.location.search || '');
      if (params.has('page')) {
        params.delete('page');
        const nextSearch = params.toString();
        window.history?.replaceState?.(
          { page: currentPage },
          '',
          `${targetPath}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash || ''}`
        );
      }
    }
    const syncPortalAndStudioRoute = () => {
      const portal = isDeveloperPortalRoute();
      setIsPortalRoute(portal);
      if (!portal) {
        setCurrentPage(resolveStudioPageFromLocation(window.location.pathname, window.location.search));
        setViewedProfileUsername(resolveViewedUsernameFromLocation(window.location.pathname));
      }
    };
    window.addEventListener('popstate', syncPortalAndStudioRoute);
    return () => window.removeEventListener('popstate', syncPortalAndStudioRoute);
  }, []);

  // Derive resolved plan tier & exact entitlements (with real Infinity quotas)
  const planTier: PlanTier = user?.planTier || 'free';
  const adminRole: AdminRole | null = user?.isOwner
    ? 'owner'
    : (user?.adminAccess?.role ?? (user?.isModerator ? 'moderator' : user?.isAdmin ? 'admin' : null));
  const isModerator = Boolean(user && !user.isOwner && adminRole === 'moderator');
  const isAdmin = Boolean(
    user && !user.isOwner && !isModerator && (user.isAdmin || adminRole === 'admin')
  );
  const lifetimeTier = user?.lifetimeTier || null;
  const entitlements = getTierEntitlements(planTier, { isAdmin, adminRole, lifetimeTier });

  const openCheckoutModal = useCallback(
    (
      reason: string = '',
      options?: { initialTier?: PlanTier; returnPath?: '/' | '/dev' }
    ) => {
      setCheckoutModal({
        open: true,
        reason,
        initialTier: options?.initialTier,
        returnPath: options?.returnPath,
      });
    },
    []
  );

  const closeCheckoutModal = useCallback(() => {
    setCheckoutModal({ open: false, reason: '' });
  }, []);

  const canUseExport = useCallback(
    (format: string | ExportFormat) => canUseExportFormat(planTier, format, { isAdmin, adminRole, lifetimeTier }),
    [planTier, isAdmin, adminRole, lifetimeTier]
  );

  const showToast = useCallback((message: string, type: string = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    // ToastContainer removes it when its countdown bar runs out (hover or focus pauses it).
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Synchronize settings with authenticated account or persist guest state (StrictMode-safe)
  const setSettings = useCallback(
    (updater: Partial<WorkspaceSettings> | ((prev: WorkspaceSettings) => WorkspaceSettings)) => {
      setSettingsState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
        if (user) {
          apiClient.updatePreferences(next).catch(() => {});
        }
        return next;
      });
    },
    [user]
  );

  // Cookie consent actions
  const acceptAllCookies = useCallback(() => {
    const consent = acceptAllCookiesUtil();
    setCookieConsent(consent);
    setCookieBannerOpen(false);
    // Persist current session state ONLY in unauthenticated Guest Mode
    if (!user) {
      persistGuestStateIfAllowed({
        activeColor,
        activePalette,
        paletteColorNames,
        theme: settings.theme,
        accent: settings.accent,
        customAccentHex: settings.customAccentHex,
        highContrast: settings.highContrast,
        cvdMode: settings.cvdMode,
        cvdAssist: settings.cvdAssist,
        cvdSimulateScreen: settings.cvdSimulateScreen,
      });
    }
    return consent;
  }, [user, activeColor, activePalette, paletteColorNames, settings]);

  const declineCookies = useCallback(() => {
    const consent = declineCookiesUtil();
    setCookieConsent(consent);
    setCookieBannerOpen(false);
    return consent;
  }, []);

  const saveCustomCookies = useCallback(
    (options?: { preferences?: boolean; analytics?: boolean }) => {
      const consent = saveCustomCookiesUtil(options);
      setCookieConsent(consent);
      setCookieBannerOpen(false);
      if (consent.preferences && !user) {
        persistGuestStateIfAllowed({
          activeColor,
          activePalette,
          paletteColorNames,
          theme: settings.theme,
          accent: settings.accent,
          customAccentHex: settings.customAccentHex,
          highContrast: settings.highContrast,
          cvdMode: settings.cvdMode,
          cvdAssist: settings.cvdAssist,
          cvdSimulateScreen: settings.cvdSimulateScreen,
        });
      }
      return consent;
    },
    [user, activeColor, activePalette, paletteColorNames, settings]
  );

  const reopenCookieBanner = useCallback(() => {
    const consent = reopenCookieBannerUtil();
    setCookieConsent(consent);
    setCookieBannerOpen(true);
    return consent;
  }, []);

  const closeCookieBanner = useCallback(() => {
    setCookieBannerOpen(false);
  }, []);

  // Keep this tab's working color and palette for the next full page load (Studio <-> portal).
  useEffect(() => {
    const owner = workingOwnerRef.current;
    if (owner) writeWorkingPalette(owner, { color: activeColor, palette: activePalette });
    // backendStatus.checked: also save once the owner is known, for changes made while it loaded.
  }, [activeColor, activePalette, user, backendStatus.checked]);

  // Persist guest state locally ONLY in unauthenticated Guest Mode when allowed by cookie consent
  useEffect(() => {
    if (!backendStatus.checked || user) return;
    persistGuestStateIfAllowed({
      activeColor,
      activePalette,
      paletteColorNames,
      theme: settings.theme,
      accent: settings.accent,
      customAccentHex: settings.customAccentHex,
      highContrast: settings.highContrast,
      cvdMode: settings.cvdMode,
      cvdAssist: settings.cvdAssist,
      cvdSimulateScreen: settings.cvdSimulateScreen,
    });
  }, [backendStatus.checked, user, activeColor, activePalette, paletteColorNames, settings]);

  // Handle active accent dynamic CSS custom properties (with High Contrast AAA polarity enforcement)
  useEffect(() => {
    const html = document.documentElement;
    if (isPortalRoute) {
      html.style.removeProperty('--accent');
      html.style.removeProperty('--accent-contrast');
      html.style.removeProperty('--accent-soft');
      return;
    }
    if (settings.accent === 'active' || settings.accent === 'custom') {
      // The custom accent is static and account-bound: it never follows the live Active Color.
      // Legacy 'active' preferences are treated as the saved static custom accent.
      const sourceHex =
        normalizeHex(settings.customAccentHex || DEFAULT_CUSTOM_ACCENT_HEX) ||
        DEFAULT_CUSTOM_ACCENT_HEX;
      let appliedAccent = sourceHex;

      if (settings.highContrast) {
        const targetBg = settings.theme === 'light' ? '#FFFFFF' : '#000000';
        appliedAccent = adjustContrastColor(sourceHex, targetBg, 7.0);
      }

      const contrast = recommendedTextColor(appliedAccent);
      const rgb = hexToRgb(appliedAccent) || { r: 139, g: 117, b: 201 };

      html.style.setProperty('--accent', appliedAccent);
      html.style.setProperty('--accent-contrast', contrast);
      html.style.setProperty('--accent-soft', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`);
    } else {
      html.style.removeProperty('--accent');
      html.style.removeProperty('--accent-contrast');
      html.style.removeProperty('--accent-soft');
    }
  }, [isPortalRoute, settings.accent, settings.customAccentHex, settings.highContrast, settings.theme]);

  // Sync HTML theme, accent, high-contrast, and CVD attributes
  useEffect(() => {
    const html = document.documentElement;
    if (isPortalRoute) {
      html.classList.remove('dark');
      html.setAttribute('data-theme', 'light');
      html.removeAttribute('data-accent');
      html.setAttribute('data-high-contrast', 'false');
      html.removeAttribute('data-cvd-mode');
      html.removeAttribute('data-cvd-assist');
      return;
    }
    if (settings.theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    html.setAttribute('data-theme', settings.theme);
    html.setAttribute('data-accent', settings.accent);
    html.setAttribute('data-high-contrast', String(Boolean(settings.highContrast)));

    if (settings.cvdMode && settings.cvdMode !== 'normal') {
      html.setAttribute('data-cvd-mode', settings.cvdMode);
    } else {
      html.removeAttribute('data-cvd-mode');
    }

    if (settings.cvdAssist && settings.cvdMode && settings.cvdMode !== 'normal') {
      html.setAttribute('data-cvd-assist', settings.cvdMode);
    } else {
      html.removeAttribute('data-cvd-assist');
    }
  }, [isPortalRoute, settings]);

  const refreshSiteStatus = useCallback(async () => {
    try {
      const res = await apiClient.getSiteStatus();
      if (res.ok && res.data?.siteStatus) {
        setSiteStatus({ ...DEFAULT_SITE_STATUS, ...res.data.siteStatus });
      }
    } catch {
      // Keep current siteStatus if backend is unreachable
    }
  }, []);

  const refreshAnnouncements = useCallback(async () => {
    try {
      // First load: use the request index.html already started (see __prizmAnnouncements there).
      const early = typeof window !== 'undefined' ? (window as any).__prizmAnnouncements : null;
      if (early) {
        (window as any).__prizmAnnouncements = null;
        const data = await early;
        if (data && Array.isArray(data.announcements)) {
          setAnnouncements(data.announcements);
          return;
        }
      }
      const res = await apiClient.getAnnouncements();
      if (res.ok && Array.isArray(res.data?.announcements)) {
        setAnnouncements(res.data.announcements);
      }
    } catch {
      // Keep current announcements if backend is unreachable
    } finally {
      setAnnouncementsReady(true);
    }
  }, []);

  // Never hold the page for the banner longer than this (slow or offline network).
  useEffect(() => {
    if (announcementsReady) return;
    const t = window.setTimeout(() => setAnnouncementsReady(true), 1500);
    return () => window.clearTimeout(t);
  }, [announcementsReady]);

  const applyAuthSessionBundle = useCallback(
    (
      bundle: Partial<AuthSessionBundle> | null | undefined,
      opts?: { previousUserId?: string | null; forceReset?: boolean }
    ) => {
      const prevUserId =
        opts && opts.previousUserId !== undefined
          ? opts.previousUserId
          : previousUserIdRef.current;

      const isAuthenticated = Boolean(
        bundle && bundle.user && bundle.authenticated !== false
      );
      const nextUser = isAuthenticated ? bundle!.user! : null;
      const nextUserId = nextUser?.id ?? null;
      workingOwnerRef.current = nextUserId || 'guest';

      if (bundle?.siteStatus) {
        setSiteStatus({ ...DEFAULT_SITE_STATUS, ...bundle.siteStatus });
      }

      if (!nextUser) {
        const wasAuthenticated = Boolean(prevUserId) || Boolean(opts?.forceReset);
        previousUserIdRef.current = null;
        setUser(null);
        setSupportSession(null);
        setSavedColors([]);
        setSavedPalettes([]);
        setFriends([]);
        setFriendRequests({ incoming: [], outgoing: [] });
        setSavedPaymentMethods([]);
        setAiQuota(DEFAULT_GUEST_AI_QUOTA);
        setUnreadMessagesCount(0);
        setPendingMessageRequestsCount(0);

        if ((bundle as any)?.suspendedAccount?.suspended) {
          setSuspendedLock((bundle as any).suspendedAccount);
        }

        if (wasAuthenticated) {
          clearGuestStateStorage();
          setActiveColorState(DEFAULT_ACTIVE_COLOR);
          setActivePaletteState([...DEFAULT_ACTIVE_PALETTE]);
          setSettingsState(resolveNextSessionPreferences(null));
        }
        return;
      }

      setSuspendedLock(null);
      const activeSupport = bundle?.supportSession?.active ? bundle.supportSession : null;
      setSupportSession(activeSupport);
      if (bundle?.supportSessionEnded) {
        showToast('Support session ended because the user session is no longer active.', 'info');
      }
      if (bundle && typeof bundle.unreadMessagesCount === 'number') {
        setUnreadMessagesCount(bundle.unreadMessagesCount);
      }
      if (bundle && typeof bundle.pendingMessageRequestsCount === 'number') {
        setPendingMessageRequestsCount(bundle.pendingMessageRequestsCount);
      }

      const isAccountTransition = nextUserId !== prevUserId || Boolean(opts?.forceReset);
      previousUserIdRef.current = nextUserId;

      if (isAccountTransition) {
        clearGuestStateStorage();
        // A page load of the same account (e.g. Studio to Developer Portal) keeps the palette it was
        // working with; a different account, or signing in fresh, starts from the defaults.
        const kept = opts?.forceReset ? null : readWorkingPalette(nextUserId || 'guest');
        setActiveColorState(kept?.color || DEFAULT_ACTIVE_COLOR);
        setActivePaletteState(kept ? kept.palette : [...DEFAULT_ACTIVE_PALETTE]);
      }

      setUser(nextUser);
      setSavedColors(Array.isArray(bundle?.savedColors) ? bundle!.savedColors! : []);
      setSavedPalettes(Array.isArray(bundle?.savedPalettes) ? bundle!.savedPalettes! : []);
      setFriends(Array.isArray(bundle?.friends) ? bundle!.friends! : []);
      setFriendRequests({
        incoming: Array.isArray(bundle?.friendRequests?.incoming)
          ? bundle!.friendRequests!.incoming
          : [],
        outgoing: Array.isArray(bundle?.friendRequests?.outgoing)
          ? bundle!.friendRequests!.outgoing
          : [],
      });
      setSavedPaymentMethods(
        bundle?.savedPaymentMethods || nextUser.savedPaymentMethods || []
      );
      if (bundle?.aiQuota) {
        setAiQuota(bundle.aiQuota);
      } else if (isAccountTransition) {
        setAiQuota(DEFAULT_GUEST_AI_QUOTA);
      }
      setSettingsState(resolveNextSessionPreferences(nextUser.preferences ?? null));

      // Ensure client ECDH E2EE keypair exists and public JWK is published to server.
      // Never auto-sync E2EE keys during an admin support session so the target user's key is never touched.
      if (!activeSupport) {
        void ensureUserE2EEKeys(nextUser.id, nextUser.e2eePublicKey || null)
          .then(async ({ bundle: keyBundle, needsServerSync }) => {
            if (keyBundle && needsServerSync) {
              const syncRes = await apiClient.updateE2EEKey(keyBundle.publicJwk);
              if (syncRes.ok) {
                setUser((prev) =>
                  prev && prev.id === nextUser.id
                    ? { ...prev, e2eePublicKey: keyBundle.publicJwk }
                    : prev
                );
              }
            }
          })
          .catch(() => {
            // SubtleCrypto may be unavailable in restricted non-secure origins
          });
      }
    },
    [setSuspendedLock, showToast]
  );

  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
    } finally {
      clearSuspendedLock();
      setSupportSession(null);
      applyAuthSessionBundle(null, { forceReset: true });
    }
  }, [applyAuthSessionBundle, clearSuspendedLock]);

  const exitSupportSession = useCallback(async () => {
    const res = await apiClient.exitSupportSession();
    if (res.ok && res.data?.authenticated && res.data?.user) {
      applyAuthSessionBundle(res.data, { forceReset: true });
      showToast('Exited support session.', 'info');
      setViewedProfileUsername(null);
      setCurrentPage('developer');
      if (typeof window !== 'undefined') {
        const nextUrl = getStudioPagePath('developer');
        window.history?.pushState?.({ page: 'developer' }, '', nextUrl);
      }
    } else {
      showToast(res.data?.error || 'Could not exit support session.', 'error');
    }
  }, [applyAuthSessionBundle, showToast]);

  const refreshSession = useCallback(async () => {
    try {
      // Health, account, and announcements load side by side (sign-in used to wait for health).
      const mePromise = apiClient.getMe().catch(() => null);
      void refreshAnnouncements();
      const h = await apiClient.health();
      if (h?.data?.d1Bound) {
        const me = await mePromise;
        setBackendStatus({ checked: true, d1Bound: true });
        if (me && me.ok && me.data?.authenticated && me.data?.user) {
          applyAuthSessionBundle(me.data);
        } else {
          applyAuthSessionBundle({
            authenticated: false,
            user: null,
            siteStatus: me?.data?.siteStatus,
            suspendedAccount: me?.data?.suspendedAccount,
          } as any);
        }
      } else {
        setBackendStatus({ checked: true, d1Bound: false });
      }
    } catch {
      setBackendStatus({ checked: true, d1Bound: false });
    } finally {
      setSessionRestoring(false);
    }
  }, [applyAuthSessionBundle, refreshAnnouncements]);

  // Keep the session hint in sync: remember the signed-in account's display settings; forget
  // them once the visit is confirmed to be a guest.
  useEffect(() => {
    if (user) {
      writeSessionHint(settings as any);
    } else if (backendStatus.checked && !sessionRestoring) {
      clearSessionHint();
    }
  }, [user, settings, backendStatus.checked, sessionRestoring, cookieConsent]);

  // Never leave the "restoring" state up forever (e.g. offline).
  useEffect(() => {
    if (!sessionRestoring) return;
    const t = window.setTimeout(() => setSessionRestoring(false), 10000);
    return () => window.clearTimeout(t);
  }, [sessionRestoring]);

  // Live badge sync: refresh own badges + friend badges and bump `badgeRevision`
  // so feeds, DMs, comments & admin tools re-fetch without a page reload.
  const refreshBadgeData = useCallback(async () => {
    try {
      const me = await apiClient.getMe();
      if (me.ok && me.data?.authenticated && me.data?.user) {
        // Keep the same object when nothing changed so pages don't re-render or re-fetch.
        setUser((prev) => {
          if (!prev || prev.id !== me.data.user.id) return prev;
          const merged = { ...prev, ...me.data.user, preferences: prev.preferences };
          return JSON.stringify(merged) === JSON.stringify(prev) ? prev : merged;
        });
        if (Array.isArray(me.data.friends)) {
          const nextFriends = me.data.friends;
          setFriends((prev) =>
            JSON.stringify(prev) === JSON.stringify(nextFriends) ? prev : nextFriends
          );
        }
      }
    } catch {
      // keep current badge data when offline
    }
    void refreshAnnouncements();
    setBadgeRevision((n) => n + 1);
  }, [refreshAnnouncements]);

  // Called by admin tools right after a badge change is saved.
  const notifyBadgesChanged = useCallback(async () => {
    await refreshBadgeData();
  }, [refreshBadgeData]);

  // No background badge polling: badge data refreshes only when an admin saves a badge change
  // (notifyBadgesChanged) or the page is loaded/refreshed. Polling every 10s caused visible reloads.

  // Unread messages, on every page: a tiny counts-only request every 20s while the tab is visible
  // (and right away when the tab regains focus). It only touches two numbers, and React skips the
  // update when they haven't changed, so nothing re-renders or jumps. A toast announces messages
  // that arrive while the user is somewhere other than Messages.
  const lastUnreadIdRef = useRef<string | null | undefined>(undefined);
  const currentPageRef = useRef(currentPage);
  currentPageRef.current = currentPage;
  useEffect(() => {
    if (!user?.id) {
      lastUnreadIdRef.current = undefined;
      return;
    }
    let cancelled = false;
    let inFlight = false;
    const check = async () => {
      if (cancelled || inFlight || document.visibilityState === 'hidden') return;
      inFlight = true;
      try {
        const res = await apiClient.getUnreadMessages();
        if (cancelled || !res.ok) return;
        setUnreadMessagesCount(Number(res.data?.unreadMessagesCount || 0));
        setPendingMessageRequestsCount(Number(res.data?.pendingMessageRequestsCount || 0));
        const latest = res.data?.latest || null;
        const latestId: string | null = latest?.id || null;
        const isFirstCheck = lastUnreadIdRef.current === undefined;
        if (!isFirstCheck && latestId && latestId !== lastUnreadIdRef.current && currentPageRef.current !== 'messages') {
          showToast(
            latest.isRequest
              ? `New message request from @${latest.username}`
              : `New message from @${latest.username}`,
            'info'
          );
        }
        lastUnreadIdRef.current = latestId;
      } catch {
        // Offline: try again on the next tick
      } finally {
        inFlight = false;
      }
    };
    void check();
    const timer = window.setInterval(check, 20000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void check();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [user?.id, showToast]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search || '');

    if (!isDeveloperPortalRoute() && params.has('page')) {
      const targetPage = resolveStudioTargetPage(params.get('page'));
      setCurrentPage(targetPage);
      params.delete('page');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash || ''}`;
      window.history?.replaceState?.({}, '', nextUrl);
    }

    const checkoutState = params.get('checkout');
    const sessionId = params.get('session_id');
    const portalItemId = params.get('item');

    // Standalone /dev (the Developer Portal) handles its own portal & Pro checkout redirects cleanly
    if (
      (checkoutState === 'success' || checkoutState === 'canceled') &&
      (isDeveloperPortalRoute() || portalItemId)
    ) {
      refreshSession();
      return;
    }

    if (checkoutState === 'success' && sessionId) {
      params.delete('checkout');
      params.delete('session_id');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash || ''}`;
      window.history?.replaceState?.({}, '', nextUrl);

      (async () => {
        const res = await apiClient.verifyCheckoutSession(sessionId);
        await refreshSession();
        if (res.ok) {
          showToast('Stripe payment verified — your Prizm upgrade and Gold Crown are now active!', 'success');
        } else {
          showToast(res.error?.message || 'Could not verify Stripe Checkout session.', 'error');
        }
      })();
      return;
    }

    if (checkoutState === 'canceled') {
      params.delete('checkout');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash || ''}`;
      window.history?.replaceState?.({}, '', nextUrl);
      showToast('Checkout canceled — no charges were made.', 'info');
    }

    refreshSession();
  }, [refreshSession, showToast]);

  const setActiveColor = useCallback((hex: string) => {
    const norm = normalizeHex(hex);
    if (norm) setActiveColorState(norm);
  }, []);

  const setActivePalette = useCallback((colors: string[]) => {
    const clean = (Array.isArray(colors) ? colors : [])
      .map((c) => normalizeHex(c))
      .filter(Boolean)
      .slice(0, PALETTE_MAX_COLORS) as string[];
    if (clean.length >= 2) setActivePaletteState(clean);
  }, []);

  const navigate = useCallback((pageId: string) => {
    // The portal renders outside the Studio shell, so reaching it is a full page load.
    if (pageId === 'developer-portal') {
      window.location.assign('/dev');
      return;
    }
    const target = resolveStudioTargetPage(pageId);
    if (target === 'ai' && !isDeveloperPortalRoute()) {
      setAiChatOpen(true);
      setMobileDrawerOpen(false);
      return;
    }
    const targetPath = getStudioPagePath(target);
    if (isDeveloperPortalRoute() || isDeveloperPortalRoute(targetPath)) {
      window.location.assign(targetPath);
      return;
    }
    setViewedProfileUsername(null);
    setCurrentPage(target);
    if (typeof window !== 'undefined') {
      const currentNormalized = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
      if (currentNormalized !== targetPath || window.location.search) {
        window.history?.pushState?.({ page: target }, '', targetPath);
      }
    }
    setMobileDrawerOpen(false);
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }, []);

  const openUserProfile = useCallback((username: string) => {
    const clean = String(username || '').trim().replace(/^@/, '');
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(clean)) return;
    const targetPath = `/u/${encodeURIComponent(clean)}`;
    if (isDeveloperPortalRoute()) {
      window.location.assign(targetPath);
      return;
    }
    setViewedProfileUsername(clean);
    setCurrentPage('profile');
    if (typeof window !== 'undefined') {
      const currentNormalized = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
      if (currentNormalized.toLowerCase() !== targetPath.toLowerCase() || window.location.search) {
        window.history?.pushState?.({ page: 'profile', username: clean }, '', targetPath);
      }
    }
    setMobileDrawerOpen(false);
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }, []);

  const clearViewedProfile = useCallback(() => {
    setViewedProfileUsername(null);
    if (typeof window !== 'undefined' && !isDeveloperPortalRoute()) {
      if (resolveViewedUsernameFromLocation(window.location.pathname)) {
        window.history?.pushState?.({ page: 'profile' }, '', '/profile');
      }
    }
  }, []);

  const shareWebpagePaletteToFeed = useCallback(
    (roles: WebpagePaletteRoles) => {
      setWebpagePostDraft(roles);
      navigate('feed');
    },
    [navigate]
  );

  const openWebpagePaletteInPreview = useCallback(
    (roles: WebpagePaletteRoles) => {
      setDesignPreviewRoles(roles);
      navigate('design-preview');
    },
    [navigate]
  );

  const openConfirm = useCallback((config: ConfirmDialogConfig): Promise<boolean> => {
    return new Promise((resolve) => {
      setConfirmState({
        ...config,
        resolve: (accepted: boolean) => {
          setConfirmState(null);
          resolve(accepted);
        },
      });
    });
  }, []);

  const openColorPicker = useCallback(
    (initialHex: string, onApply?: (hex: string) => void) => {
      setPickerState({
        initialHex: normalizeHex(initialHex) || activeColor,
        onApply,
      });
    },
    [activeColor]
  );

  const openColorMixer = useCallback((initialColors: any = null) => {
    setMixerState({ open: true, initialColors });
  }, []);

  const closeColorMixer = useCallback(() => {
    setMixerState({ open: false, initialColors: null });
  }, []);

  const requireAuth = useCallback(
    (reason: string = 'Sign in or create a free Prizm account to unlock saving and community actions.') => {
      if (user) return true;
      setAuthModal({ open: true, reason });
      return false;
    },
    [user]
  );

  // Account Actions
  const saveColorToAccount = useCallback(
    async (hexInput?: string, customName: string = ''): Promise<boolean> => {
      const hex = normalizeHex(hexInput || activeColor);
      if (!hex) return false;
      if (!requireAuth('Save individual colors to your personal Prizm library.')) return false;
      const res = await apiClient.saveColor({ hex, name: customName || hex });
      if (!res.ok) {
        if (res.code === 'STORAGE_LIMIT_REACHED' || res.data?.code === 'STORAGE_LIMIT_REACHED') {
          showToast(res.data?.error || 'Storage limit reached.', 'warning');
          openCheckoutModal(res.data?.error || 'Storage limit reached.');
        } else {
          showToast(res.data?.error || 'Could not save color.', 'error');
        }
        return false;
      }
      setSavedColors(res.data.savedColors || []);
      showToast(`Saved ${hex} to account`, 'success');
      return true;
    },
    [activeColor, openCheckoutModal, requireAuth, showToast]
  );

  const savePaletteToAccount = useCallback(
    async (colorsInput?: string[], name: string = 'Custom Palette'): Promise<boolean> => {
      const clean = (Array.isArray(colorsInput) ? colorsInput : activePalette)
        .map((c) => normalizeHex(c))
        .filter(Boolean)
        .slice(0, PALETTE_MAX_COLORS) as string[];
      if (clean.length < 2) {
        showToast('Palettes need at least 2 colors.', 'error');
        return false;
      }
      if (!requireAuth('Save palettes to access, export, and share them anytime.')) return false;
      const res = await apiClient.savePalette({ name, colors: clean });
      if (!res.ok) {
        if (res.code === 'STORAGE_LIMIT_REACHED' || res.data?.code === 'STORAGE_LIMIT_REACHED') {
          showToast(res.data?.error || 'Storage limit reached.', 'warning');
          openCheckoutModal(res.data?.error || 'Storage limit reached.');
        } else {
          showToast(res.data?.error || 'Could not save palette.', 'error');
        }
        return false;
      }
      setSavedPalettes(res.data.savedPalettes || []);
      showToast(`Saved "${name}" palette`, 'success');
      return true;
    },
    [activePalette, openCheckoutModal, requireAuth, showToast]
  );

  const deletePaymentMethod = useCallback(
    async (id: string): Promise<boolean> => {
      const res = await apiClient.deletePaymentMethod(id);
      if (res.ok) {
        setSavedPaymentMethods(res.data?.savedPaymentMethods || []);
        showToast('Payment method removed', 'success');
        return true;
      }
      showToast(res.data?.error || 'Could not remove payment method', 'error');
      return false;
    },
    [showToast]
  );

  const syncFriendResponse = useCallback((res: { ok: boolean; status: number; data: any }) => {
    if (res.ok && res.data) {
      if (Array.isArray(res.data.friends)) {
        setFriends(res.data.friends);
      }
      if (res.data.friendRequests) {
        setFriendRequests({
          incoming: Array.isArray(res.data.friendRequests.incoming) ? res.data.friendRequests.incoming : [],
          outgoing: Array.isArray(res.data.friendRequests.outgoing) ? res.data.friendRequests.outgoing : [],
        });
      }
    }
    return res;
  }, []);

  const sendFriendRequest = useCallback(
    async (username: string) => syncFriendResponse(await apiClient.sendFriendRequest(username)),
    [syncFriendResponse]
  );

  const acceptFriendRequest = useCallback(
    async (requestId: string) => syncFriendResponse(await apiClient.acceptFriendRequest(requestId)),
    [syncFriendResponse]
  );

  const denyFriendRequest = useCallback(
    async (requestId: string) => syncFriendResponse(await apiClient.denyFriendRequest(requestId)),
    [syncFriendResponse]
  );

  const cancelFriendRequest = useCallback(
    async (requestId: string) => syncFriendResponse(await apiClient.cancelFriendRequest(requestId)),
    [syncFriendResponse]
  );

  const removeFriend = useCallback(
    async (friendId: string) => syncFriendResponse(await apiClient.removeFriend(friendId)),
    [syncFriendResponse]
  );

  // StrictMode-safe toggleTheme
  const toggleTheme = useCallback(() => {
    const next: ThemeMode = settings.theme === 'dark' ? 'light' : 'dark';
    setSettings((prev) => ({ ...prev, theme: next }));
    showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} mode`);
  }, [settings.theme, setSettings, showToast]);

  const randomizeActiveColor = useCallback(() => {
    const h = Math.floor(Math.random() * 360);
    const s = 55 + Math.floor(Math.random() * 35);
    const l = 42 + Math.floor(Math.random() * 28);
    const hex = rgbToHex(hslToRgb({ h, s, l }));
    setActiveColorState(hex);
    showToast(`Active color -> ${hex}`);
  }, [showToast]);

  // Global Keyboard Shortcut Listener
  useEffect(() => {
    const isAnyOverlayOpen = Boolean(
      confirmState ||
        pickerState ||
        mixerState.open ||
        authModal.open ||
        checkoutModal.open ||
        shortcutsOpen ||
        mobileDrawerOpen
    );

    const onKeyDown = (e: KeyboardEvent) => {
      // Component-owned modals (e.g. the topbar's quick Messages modal) mark themselves with
      // data-prizm-blocks-shortcuts so single-key shortcuts don't navigate away underneath them.
      const blockedByModal =
        typeof document !== 'undefined' && Boolean(document.querySelector('[data-prizm-blocks-shortcuts]'));
      const cmd = resolveKeyboardShortcut(e, isAnyOverlayOpen || blockedByModal);
      if (!cmd) return;

      if (isPortalRoute && cmd.action !== 'CLOSE_OVERLAY') {
        return;
      }

      switch (cmd.action) {
        case 'CLOSE_OVERLAY':
          if (confirmState) confirmState.resolve(false);
          else if (pickerState) setPickerState(null);
          else if (mixerState.open) closeColorMixer();
          else if (authModal.open) setAuthModal({ open: false, reason: '' });
          else if (checkoutModal.open) closeCheckoutModal();
          else if (shortcutsOpen) setShortcutsOpen(false);
          else if (mobileDrawerOpen) setMobileDrawerOpen(false);
          break;
        case 'NAVIGATE':
          e.preventDefault();
          if (cmd.pageId) navigate(cmd.pageId);
          break;
        case 'OPEN_SHORTCUTS':
          e.preventDefault();
          setShortcutsOpen((prev) => !prev);
          break;
        case 'COPY_HEX':
          e.preventDefault();
          navigator.clipboard?.writeText?.(activeColor).catch(() => {});
          showToast(`Copied ${activeColor}`);
          break;
        case 'SAVE_COLOR':
          e.preventDefault();
          saveColorToAccount(activeColor);
          break;
        case 'OPEN_PICKER':
          e.preventDefault();
          openColorPicker(activeColor, (chosen) => setActiveColor(chosen));
          break;
        case 'OPEN_MIXER':
          e.preventDefault();
          openColorMixer();
          break;
        case 'RANDOM_COLOR':
          e.preventDefault();
          randomizeActiveColor();
          break;
        case 'TOGGLE_THEME':
          e.preventDefault();
          toggleTheme();
          break;
        case 'HUE_DOWN':
        case 'HUE_UP': {
          e.preventDefault();
          const hsl = rgbToHsl(hexToRgb(activeColor) || { r: 139, g: 117, b: 201 });
          const nextH = (hsl.h + (cmd.action === 'HUE_UP' ? 5 : -5) + 360) % 360;
          setActiveColorState(rgbToHex(hslToRgb({ ...hsl, h: nextH })));
          break;
        }
        case 'LIGHTNESS_DOWN':
        case 'LIGHTNESS_UP': {
          e.preventDefault();
          const hsl = rgbToHsl(hexToRgb(activeColor) || { r: 139, g: 117, b: 201 });
          const nextL = Math.min(96, Math.max(4, hsl.l + (cmd.action === 'LIGHTNESS_UP' ? 4 : -4)));
          setActiveColorState(rgbToHex(hslToRgb({ ...hsl, l: nextL })));
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    confirmState,
    pickerState,
    mixerState.open,
    authModal.open,
    checkoutModal.open,
    shortcutsOpen,
    mobileDrawerOpen,
    activeColor,
    navigate,
    showToast,
    saveColorToAccount,
    openColorPicker,
    setActiveColor,
    openColorMixer,
    closeColorMixer,
    closeCheckoutModal,
    randomizeActiveColor,
    toggleTheme,
    isPortalRoute,
  ]);

  const applyHarmonyToPalette = useCallback(
    (mode: string) => {
      const generated = generateHarmony(activeColor, mode);
      const next = generated.length >= 2 ? generated.slice(0, 5) : [activeColor, '#65BFA5'];
      setActivePaletteState(next);
      showToast('Applied harmony swatches to Palette Maker');
    },
    [activeColor, showToast]
  );

  const openDirectMessage = useCallback(
    (username: string) => {
      const clean = String(username || '').trim().replace(/^@/, '');
      if (!clean) return;
      if (!requireAuth('Sign in to send encrypted direct messages.')) return;
      setDmOpenPeerUsername(clean);
      navigate('messages');
    },
    [navigate, requireAuth]
  );

  const openDmShare = useCallback(
    (attachment: DmAttachment) => {
      if (attachment.type === 'profile') {
        const targetId = String(attachment.userId || '').trim();
        const targetUsername = String(attachment.username || '')
          .trim()
          .replace(/^@/, '')
          .toLowerCase();
        if (user && (targetId === user.id || targetUsername === user.username.toLowerCase())) {
          showToast('You cannot share your own profile in DMs.', 'warning');
          return;
        }
        const isMutualFriend = friends.some(
          (f) => f.id === targetId || f.username.toLowerCase() === targetUsername
        );
        if (!isMutualFriend) {
          showToast('You can only share profiles of accepted friends.', 'warning');
          return;
        }
      }
      setDmShareDraft(attachment);
      navigate('messages');
    },
    [friends, navigate, showToast, user]
  );

  const value: PrizmContextValue = {
    currentPage,
    viewedProfileUsername,
    openUserProfile,
    clearViewedProfile,
    navigate,
    activeColor,
    setActiveColor,
    activePalette,
    setActivePalette,
    paletteColorNames,
    setPaletteColorNames,
    applyHarmonyToPalette,
    settings,
    setSettings,
    toggleTheme,
    randomizeActiveColor,
    backendStatus,
    sessionRestoring,
    announcementsReady,
    user,
    setUser,
    planTier,
    isAdmin,
    isModerator,
    adminRole,
    entitlements,
    aiQuota,
    setAiQuota,
    savedPaymentMethods,
    setSavedPaymentMethods,
    deletePaymentMethod,
    canUseExport,
    checkoutModal,
    openCheckoutModal,
    closeCheckoutModal,
    cookieConsent,
    cookieBannerOpen,
    acceptAllCookies,
    declineCookies,
    saveCustomCookies,
    reopenCookieBanner,
    closeCookieBanner,
    savedColors,
    setSavedColors,
    savedPalettes,
    setSavedPalettes,
    friends,
    setFriends,
    friendRequests,
    setFriendRequests,
    sendFriendRequest,
    acceptFriendRequest,
    denyFriendRequest,
    cancelFriendRequest,
    removeFriend,
    applyAuthSessionBundle,
    logout,
    refreshSession,
    siteStatus,
    setSiteStatus,
    refreshSiteStatus,
    announcements,
    setAnnouncements,
    refreshAnnouncements,
    requireAuth,
    saveColorToAccount,
    savePaletteToAccount,
    toasts,
    showToast,
    dismissToast,
    confirmState,
    openConfirm,
    pickerState,
    setPickerState,
    openColorPicker,
    mixerState,
    openColorMixer,
    closeColorMixer,
    authModal,
    setAuthModal,
    shortcutsOpen,
    setShortcutsOpen,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    aiChatOpen,
    setAiChatOpen,
    webpagePostDraft,
    setWebpagePostDraft,
    designPreviewRoles,
    setDesignPreviewRoles,
    shareWebpagePaletteToFeed,
    openWebpagePaletteInPreview,
    suspendedLock,
    setSuspendedLock,
    clearSuspendedLock,
    supportSession,
    exitSupportSession,
    usernameWarning,
    setUsernameWarning,
    unreadMessagesCount,
    setUnreadMessagesCount,
    pendingMessageRequestsCount,
    setPendingMessageRequestsCount,
    dmShareDraft,
    setDmShareDraft,
    openDmShare,
    constructionBypassedPages,
    continueToConstructionPage,
    dmOpenPeerUsername,
    setDmOpenPeerUsername,
    openDirectMessage,
    badgeRevision,
    notifyBadgesChanged,
  };

  return <PrizmContext.Provider value={value}>{children}</PrizmContext.Provider>;
}

export function usePrizm(): PrizmContextValue {
  const ctx = useContext(PrizmContext);
  if (!ctx) throw new Error('usePrizm must be used within PrizmProvider');
  return ctx;
}
