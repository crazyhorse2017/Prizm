import { normalizeHex } from './colorMath.ts';
import type { CookieConsentState } from '../types/prizm.ts';

export const COOKIE_CONSENT_KEY = 'prizm_cookie_consent';
export const GUEST_STORAGE_KEY = 'prizm_v1_guest_state';

export interface GuestState {
  activeColor: string;
  activePalette: string[];
  theme: string;
  accent: string;
  highContrast: boolean;
  cvdMode: string;
  cvdAssist: boolean;
  cvdSimulateScreen: boolean;
}

export const DEFAULT_GUEST_STATE: GuestState = Object.freeze({
  activeColor: '#8B75C9',
  activePalette: Object.freeze(['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68']) as unknown as string[],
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

function removeAllGuestKeys(store: any): void {
  if (!store) return;
  try {
    store.removeItem(GUEST_STORAGE_KEY);
    if (typeof store.key === 'function' && typeof store.length === 'number') {
      const keys: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (k && k.startsWith('prizm_') && k !== COOKIE_CONSENT_KEY) {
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
  return { decided: false, preferences: false, analytics: false };
}

export const reopenCookieBanner = resetCookieBanner;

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

    const validAccents = ['purple', 'coral', 'green', 'blue', 'gold', 'active'];
    const validCvdModes = ['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'];

    const cleanedPalette =
      Array.isArray(parsed?.activePalette)
        ? parsed.activePalette.map((c: string) => normalizeHex(c)).filter(Boolean).slice(0, 5)
        : [];

    return {
      activeColor: normalizeHex(parsed?.activeColor) || fallbackDefault.activeColor,
      activePalette:
        cleanedPalette.length >= 2 ? cleanedPalette : fallbackDefault.activePalette,
      theme: parsed?.theme === 'light' ? 'light' : 'dark',
      accent: validAccents.includes(parsed?.accent) ? parsed.accent : fallbackDefault.accent,
      highContrast: Boolean(parsed?.highContrast),
      cvdMode: validCvdModes.includes(parsed?.cvdMode) ? parsed.cvdMode : fallbackDefault.cvdMode,
      cvdAssist: typeof parsed?.cvdAssist === 'boolean' ? parsed.cvdAssist : fallbackDefault.cvdAssist,
      cvdSimulateScreen: Boolean(parsed?.cvdSimulateScreen),
    };
  } catch {
    return { ...fallbackDefault };
  }
}
