import { PALETTE_MAX_COLORS, normalizeHex } from './colorMath.ts';
import type { CookieConsentState } from '../types/prizm.ts';

export const COOKIE_CONSENT_KEY = 'prizm_cookie_consent';
export const GUEST_STORAGE_KEY = 'prizm_v1_guest_state';
export const PORTAL_IDE_DRAFT_KEY_PREFIX = 'prizm_portal_ide_draft_';
export const E2EE_STORAGE_KEY_PREFIX = 'prizm_e2ee_';

export interface GuestState {
  activeColor: string;
  activePalette: string[];
  /** Custom Palette Maker swatch names by position ("" = default "Color N"). */
  paletteColorNames?: string[];
  theme: string;
  accent: string;
  customAccentHex?: string;
  highContrast: boolean;
  cvdMode: string;
  cvdAssist: boolean;
  cvdSimulateScreen: boolean;
}

export const DEFAULT_GUEST_STATE: GuestState = Object.freeze({
  activeColor: '#8B75C9',
  activePalette: Object.freeze(['#43D6C5', '#2FAFA3', '#0D3B3D', '#071F22', '#E8FFFB']) as unknown as string[],
  theme: 'dark',
  accent: 'purple',
  highContrast: false,
  cvdMode: 'normal',
  cvdAssist: true,
  cvdSimulateScreen: false,
});

function getStorage(customStorage: any): Storage | null {
  if (customStorage) return customStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore access errors
  }
  return null;
}

/**
 * Checks whether a localStorage key stores essential consent or signed-in workspace draft state
 * that must be preserved when optional cookie preferences are declined.
 */
export function isEssentialAccountStorageKey(key: string | null | undefined): boolean {
  if (!key) return false;
  return (
    key === COOKIE_CONSENT_KEY ||
    // Only whether Prizm AI's greeting was read this visit; without it the badge would come back after declining.
    key === 'prizm_ai_greeting' ||
    key.startsWith(PORTAL_IDE_DRAFT_KEY_PREFIX) ||
    key.startsWith(E2EE_STORAGE_KEY_PREFIX)
  );
}

/**
 * Builds the consent-exempt localStorage key for an account's portal IDE draft.
 */
export function getPortalIdeDraftStorageKey(userScope: string = '__scratch__'): string {
  const safeScope = String(userScope || '__scratch__').trim() || '__scratch__';
  return `${PORTAL_IDE_DRAFT_KEY_PREFIX}${safeScope}`;
}

/**
 * Persists a Developer Portal IDE draft directly without requiring optional preference cookies.
 */
export function persistPortalIdeDraft(
  userScope: string,
  draft: Record<string, any>,
  customStorage: any = null
): boolean {
  const store = getStorage(customStorage);
  if (!store || !draft || typeof draft !== 'object') return false;
  try {
    store.setItem(getPortalIdeDraftStorageKey(userScope), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

/**
 * Reads a persisted Developer Portal IDE draft regardless of optional cookie consent flags.
 */
export function readPortalIdeDraft(userScope: string, customStorage: any = null): any | null {
  const store = getStorage(customStorage);
  if (!store) return null;
  try {
    const raw = store.getItem(getPortalIdeDraftStorageKey(userScope));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Clears a specific user's local Developer Portal IDE draft key.
 */
export function clearPortalIdeDraft(userScope: string, customStorage: any = null): void {
  const store = getStorage(customStorage);
  if (!store) return;
  try {
    store.removeItem(getPortalIdeDraftStorageKey(userScope));
  } catch {
    // ignore storage removal errors
  }
}

function removeAllGuestKeys(store: any): void {
  if (!store) return;
  try {
    store.removeItem(GUEST_STORAGE_KEY);
    if (typeof store.key === 'function' && typeof store.length === 'number') {
      const keys: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (k && k.startsWith('prizm_') && !isEssentialAccountStorageKey(k)) {
          keys.push(k);
        }
      }
      for (const k of keys) {
        store.removeItem(k);
      }
    }
  } catch {
    // ignore
  }
}

/**
 * Applies the visitor's analytics choice to the analytics tools in index.html: Google Tag Manager
 * (via Google Consent Mode; ad storage is always denied) and Microsoft Clarity (loaded only with
 * consent, stopped when it's withdrawn). Turning analytics off also removes their cookies.
 */
export function syncGoogleConsent(consent: Pick<CookieConsentState, 'analytics'>): void {
  if (typeof window === 'undefined') return;
  const w = window as unknown as {
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
    __prizmLoadClarity?: () => void;
  };
  // Microsoft Clarity (index.html): start it once analytics is accepted; stop recording if withdrawn.
  try {
    if (consent.analytics) w.__prizmLoadClarity?.();
    else w.clarity?.('stop');
  } catch {
    // Clarity not loaded or blocked: nothing to do.
  }
  try {
    w.gtag?.('consent', 'update', {
      analytics_storage: consent.analytics ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  } catch {
    // Tag manager not loaded (e.g. blocked by an extension): nothing to update.
  }
  if (!consent.analytics && typeof document !== 'undefined') {
    try {
      const host = window.location.hostname;
      const parts = host.split('.');
      const domains = ['', host, parts.length > 1 ? `.${parts.slice(-2).join('.')}` : ''];
      document.cookie.split(';').forEach((c) => {
        const name = c.split('=')[0].trim();
        // Google Analytics (_ga, _gid, _gat) and Microsoft Clarity (_clck, _clsk) cookies.
        if (!/^(_ga|_gid|_gat|_clck|_clsk)/.test(name)) return;
        for (const d of domains) {
          document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`;
        }
      });
    } catch {
      // ignore
    }
  }
}

export function getCookieConsent(customStorage: any = null): CookieConsentState {
  const store = getStorage(customStorage);
  if (!store) {
    return { decided: false, preferences: false, analytics: false };
  }
  try {
    const raw = store.getItem(COOKIE_CONSENT_KEY);
    if (!raw) {
      return { decided: false, preferences: false, analytics: false };
    }
    const parsed = JSON.parse(raw);
    return {
      decided: Boolean(parsed?.decided),
      preferences: Boolean(parsed?.preferences),
      analytics: Boolean(parsed?.analytics),
    };
  } catch {
    return { decided: false, preferences: false, analytics: false };
  }
}

export function shouldShowCookieBanner(customStorage: any = null): boolean {
  const consent = getCookieConsent(customStorage);
  return !consent.decided;
}

export function acceptAllCookies(customStorage: any = null): CookieConsentState {
  const store = getStorage(customStorage);
  const consent: CookieConsentState = { decided: true, preferences: true, analytics: true };
  if (store) {
    try {
      store.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent));
    } catch {
      // ignore quota errors
    }
  }
  syncGoogleConsent(consent);
  return consent;
}

export function declineCookies(customStorage: any = null): CookieConsentState {
  const store = getStorage(customStorage);
  const consent: CookieConsentState = { decided: true, preferences: false, analytics: false };
  if (store) {
    try {
      removeAllGuestKeys(store);
      store.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent));
    } catch {
      // ignore
    }
  }
  syncGoogleConsent(consent);
  return consent;
}

export function saveCustomCookies(
  { preferences = false, analytics = false }: { preferences?: boolean; analytics?: boolean } = {},
  customStorage: any = null
): CookieConsentState {
  const store = getStorage(customStorage);
  const consent: CookieConsentState = {
    decided: true,
    preferences: Boolean(preferences),
    analytics: Boolean(analytics),
  };
  if (store) {
    try {
      if (!consent.preferences) {
        removeAllGuestKeys(store);
      }
      store.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent));
    } catch {
      // ignore
    }
  }
  syncGoogleConsent(consent);
  return consent;
}

export function resetCookieBanner(customStorage: any = null): CookieConsentState {
  const store = getStorage(customStorage);
  if (store) {
    try {
      store.removeItem(COOKIE_CONSENT_KEY);
    } catch {
      // ignore
    }
  }
  // Back to "not decided": analytics off until the visitor chooses again.
  syncGoogleConsent({ analytics: false });
  return { decided: false, preferences: false, analytics: false };
}

export const reopenCookieBanner = resetCookieBanner;

export function clearGuestStateStorage(customStorage: any = null): void {
  const store = getStorage(customStorage);
  if (!store) return;
  try {
    store.removeItem(GUEST_STORAGE_KEY);
  } catch {
    // ignore storage access errors
  }
}

export function persistGuestStateIfAllowed(state: any, customStorage: any = null): boolean {
  const store = getStorage(customStorage);
  if (!store) return false;
  const consent = getCookieConsent(store);
  if (!consent.preferences) {
    removeAllGuestKeys(store);
    return false;
  }
  try {
    store.setItem(GUEST_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function readGuestStateIfAllowed(
  customStorage: any = null,
  fallbackDefault: GuestState = DEFAULT_GUEST_STATE
): GuestState {
  const store = getStorage(customStorage);
  if (!store) return { ...fallbackDefault };
  const consent = getCookieConsent(store);
  if (!consent.preferences) {
    return { ...fallbackDefault };
  }
  try {
    const raw = store.getItem(GUEST_STORAGE_KEY);
    if (!raw) return { ...fallbackDefault };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...fallbackDefault };

    const validAccents = ['purple', 'coral', 'green', 'blue', 'gold', 'active', 'custom'];
    const validCvdModes = ['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'];

    const cleanedPalette =
      Array.isArray(parsed?.activePalette)
        ? parsed.activePalette.map((c: string) => normalizeHex(c)).filter(Boolean).slice(0, PALETTE_MAX_COLORS)
        : [];
    const customAccentHex = normalizeHex(parsed?.customAccentHex) || undefined;
    const cleanedNames = Array.isArray(parsed?.paletteColorNames)
      ? parsed.paletteColorNames
          .slice(0, PALETTE_MAX_COLORS)
          .map((n: unknown) => (typeof n === 'string' ? n.slice(0, 32) : ''))
      : [];

    return {
      activeColor: normalizeHex(parsed?.activeColor) || fallbackDefault.activeColor,
      activePalette:
        cleanedPalette.length >= 2 ? cleanedPalette : fallbackDefault.activePalette,
      ...(cleanedNames.some((n: string) => n.trim()) ? { paletteColorNames: cleanedNames } : {}),
      theme: parsed?.theme === 'light' ? 'light' : 'dark',
      accent: validAccents.includes(parsed?.accent) ? parsed.accent : fallbackDefault.accent,
      ...(customAccentHex ? { customAccentHex } : {}),
      highContrast: Boolean(parsed?.highContrast),
      cvdMode: validCvdModes.includes(parsed?.cvdMode) ? parsed.cvdMode : fallbackDefault.cvdMode,
      cvdAssist: typeof parsed?.cvdAssist === 'boolean' ? parsed.cvdAssist : fallbackDefault.cvdAssist,
      cvdSimulateScreen: Boolean(parsed?.cvdSimulateScreen),
    };
  } catch {
    return { ...fallbackDefault };
  }
}
