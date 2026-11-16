/**
 * Signed-in "session hint": remembers that this browser was signed in and which display settings
 * (theme, contrast, accent…) the account uses, so the next visit can paint the right theme
 * immediately and show "restoring session" instead of flashing Guest Mode while /api/auth/me loads.
 *
 * Holds no secrets or personal data (no username, email, or token). It is an optional preference,
 * so it is only written with "preferences" cookie consent and is purged when cookies are declined
 * (the `prizm_` prefix is not on the essential-key allowlist in cookieConsent.ts).
 */
import { getCookieConsent } from './cookieConsent.ts';

export const SESSION_HINT_KEY = 'prizm_session_hint_v1';

export interface SessionHint {
  signedIn: true;
  settings: Record<string, unknown>;
}

function getStore(customStorage: any): Storage | null {
  if (customStorage) return customStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // storage blocked
  }
  return null;
}

export function readSessionHint(customStorage: any = null): SessionHint | null {
  const store = getStore(customStorage);
  if (!store) return null;
  try {
    const raw = store.getItem(SESSION_HINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.signedIn !== true || !parsed.settings || typeof parsed.settings !== 'object') {
      return null;
    }
    return { signedIn: true, settings: parsed.settings };
  } catch {
    return null;
  }
}

export function writeSessionHint(settings: Record<string, unknown>, customStorage: any = null): boolean {
  const store = getStore(customStorage);
  if (!store) return false;
  if (!getCookieConsent(store).preferences) {
    clearSessionHint(store);
    return false;
  }
  try {
    const { theme, accent, customAccentHex, highContrast, cvdMode, cvdAssist, cvdSimulateScreen } = settings as any;
    store.setItem(
      SESSION_HINT_KEY,
      JSON.stringify({
        signedIn: true,
        settings: { theme, accent, customAccentHex, highContrast, cvdMode, cvdAssist, cvdSimulateScreen },
      })
    );
    return true;
  } catch {
    return false;
  }
}

export function clearSessionHint(customStorage: any = null): void {
  const store = getStore(customStorage);
  if (!store) return;
  try {
    store.removeItem(SESSION_HINT_KEY);
  } catch {
    // ignore
  }
}
