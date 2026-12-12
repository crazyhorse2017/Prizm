import { readWorkingPalette, writeWorkingPalette } from '../../src/utils/workingPalette.ts';
import {
  acceptAllCookies,
  declineCookies,
  saveCustomCookies,
  resetCookieBanner,
  reopenCookieBanner,
  getCookieConsent,
  shouldShowCookieBanner,
  persistGuestStateIfAllowed,
  readGuestStateIfAllowed,
  clearGuestStateStorage,
  COOKIE_CONSENT_KEY,
  GUEST_STORAGE_KEY,
  DEFAULT_GUEST_STATE,
  PORTAL_IDE_DRAFT_KEY_PREFIX,
  isEssentialAccountStorageKey,
  persistPortalIdeDraft,
  readPortalIdeDraft,
} from '../../src/utils/cookieConsent.ts';
import {
  SESSION_HINT_KEY,
  clearSessionHint,
  readSessionHint,
  writeSessionHint,
} from '../../src/utils/sessionHint.ts';

function createMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    has(key) {
      return store.has(key);
    },
    get length() {
      return store.size;
    },
    key(index) {
      return Array.from(store.keys())[index] || null;
    },
  };
}

export function register(test: any, assert: any): void {
  test('working palette carries over a page load only for the same owner', () => {
    const data: Record<string, string> = {};
    const mem: any = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } };
    writeWorkingPalette('user-1', { color: '#8b75c9', palette: ['#111111', '#eeeeee'] }, mem);
    assert.deepEqual(readWorkingPalette('user-1', mem), { color: '#8B75C9', palette: ['#111111', '#EEEEEE'] });
    assert.equal(readWorkingPalette('user-2', mem), null);
    assert.equal(readWorkingPalette('guest', mem), null);
  });

  test('Google Tag Manager consent follows the cookie banner (analytics only when accepted, never ads)', () => {
    const w = window as any;
    const realGtag = w.gtag;
    const calls: any[] = [];
    w.gtag = (...args: any[]) => calls.push(args);
    try {
      const storage = createMockStorage();
      acceptAllCookies(storage);
      declineCookies(storage);
      saveCustomCookies({ preferences: true, analytics: true }, storage);
      saveCustomCookies({ preferences: true, analytics: false }, storage);
      resetCookieBanner(storage);
      const states = calls
        .filter((c) => c[0] === 'consent' && c[1] === 'update')
        .map((c) => c[2].analytics_storage);
      assert.deepEqual(states, ['granted', 'denied', 'granted', 'denied', 'denied']);
      for (const c of calls) {
        assert.equal(c[2].ad_storage, 'denied');
        assert.equal(c[2].ad_user_data, 'denied');
        assert.equal(c[2].ad_personalization, 'denied');
      }
      // No tag manager on the page: still safe.
      delete w.gtag;
      acceptAllCookies(storage);
    } finally {
      if (realGtag) w.gtag = realGtag;
      else delete w.gtag;
    }
  });

  test('Microsoft Clarity loads only after analytics consent and stops when it is withdrawn', () => {
    const w = window as any;
    const saved = { load: w.__prizmLoadClarity, clarity: w.clarity };
    const events: string[] = [];
    w.__prizmLoadClarity = () => events.push('load');
    w.clarity = (cmd: string) => events.push(cmd);
    try {
      const storage = createMockStorage();
      declineCookies(storage);
      acceptAllCookies(storage);
      saveCustomCookies({ preferences: true, analytics: false }, storage);
      saveCustomCookies({ preferences: false, analytics: true }, storage);
      assert.deepEqual(events, ['stop', 'load', 'stop', 'load']);
    } finally {
      if (saved.load) w.__prizmLoadClarity = saved.load;
      else delete w.__prizmLoadClarity;
      if (saved.clarity) w.clarity = saved.clarity;
      else delete w.clarity;
    }
  });

  test('constants COOKIE_CONSENT_KEY and GUEST_STORAGE_KEY are defined correctly', () => {
    assert.equal(COOKIE_CONSENT_KEY, 'prizm_cookie_consent');
    assert.equal(GUEST_STORAGE_KEY, 'prizm_v1_guest_state');
    assert.ok(DEFAULT_GUEST_STATE && typeof DEFAULT_GUEST_STATE === 'object');
  });

  test('initial unconfigured storage shows cookie banner and blocks guest persistence', () => {
    const storage = createMockStorage();
    assert.equal(shouldShowCookieBanner(storage), true);
    const consent = getCookieConsent(storage);
    assert.equal(consent.decided, false);
    assert.equal(consent.preferences, false);
    assert.equal(consent.analytics, false);

    // Without consent, persistGuestStateIfAllowed does not write
    const writeOk = persistGuestStateIfAllowed({ activeColor: '#8B75C9' }, storage);
    assert.equal(writeOk, false);
    assert.equal(storage.has(GUEST_STORAGE_KEY), false);

    // Read returns default state
    const read = readGuestStateIfAllowed(storage);
    assert.equal(read.activeColor, DEFAULT_GUEST_STATE.activeColor);
  });

  test('acceptAllCookies sets full consent, hides banner, and allows guest state persistence', () => {
    const storage = createMockStorage();
    acceptAllCookies(storage);

    assert.equal(shouldShowCookieBanner(storage), false);
    const consent = getCookieConsent(storage);
    assert.deepEqual(consent, { decided: true, preferences: true, analytics: true });

    const dummyState = {
      activeColor: '#65BFA5',
      activePalette: ['#0B0F19', '#65BFA5'],
      theme: 'light',
      accent: 'green',
    };
    const writeOk = persistGuestStateIfAllowed(dummyState, storage);
    assert.equal(writeOk, true);
    assert.equal(storage.has(GUEST_STORAGE_KEY), true);

    const readBack = readGuestStateIfAllowed(storage);
    assert.equal(readBack.activeColor, '#65BFA5');
    assert.equal(readBack.theme, 'light');
    assert.equal(readBack.accent, 'green');

    // Palettes keep up to 10 colors (11th dropped) and custom swatch names round-trip
    const eleven = Array.from({ length: 11 }, (_, i) => '#' + String(i).padStart(2, '0') + '8B75');
    persistGuestStateIfAllowed(
      { activeColor: '#65BFA5', activePalette: eleven, paletteColorNames: ['Primary', '', 'Background'] },
      storage
    );
    const sized = readGuestStateIfAllowed(storage);
    assert.equal(sized.activePalette.length, 10);
    assert.deepEqual(sized.paletteColorNames, ['Primary', '', 'Background']);
  });

  test('declineCookies removes all non-essential prizm_* keys, hides banner, and blocks future writes and reads', () => {
    const preExistingState = JSON.stringify({
      activeColor: '#EF4444',
      activePalette: ['#111111', '#EF4444'],
      theme: 'dark',
      accent: 'coral',
    });

    const storage = createMockStorage({
      [GUEST_STORAGE_KEY]: preExistingState,
      prizm_cached_draft: 'secret_draft',
      prizm_last_view: 'mixer',
      unrelated_key: 'preserve_me',
    });
    assert.equal(storage.has(GUEST_STORAGE_KEY), true);
    assert.equal(storage.has('prizm_cached_draft'), true);

    // Call declineCookies
    declineCookies(storage);

    // All prizm_* guest state must be immediately wiped (except prizm_cookie_consent)
    assert.equal(storage.has(GUEST_STORAGE_KEY), false, 'prizm_v1_guest_state must be removed on decline');
    assert.equal(storage.has('prizm_cached_draft'), false, 'prizm_cached_draft must be removed');
    assert.equal(storage.has('prizm_last_view'), false, 'prizm_last_view must be removed');
    assert.equal(storage.has('unrelated_key'), true, 'unrelated non-prizm key preserved');
    assert.equal(storage.has(COOKIE_CONSENT_KEY), true, 'prizm_cookie_consent must remain');

    // Banner is now hidden via minimal consent flag
    assert.equal(shouldShowCookieBanner(storage), false);
    const consent = getCookieConsent(storage);
    assert.equal(consent.decided, true);
    assert.equal(consent.preferences, false);
    assert.equal(consent.analytics, false);

    // Subsequent writes must be blocked and key must remain absent
    const writeAttempt = persistGuestStateIfAllowed({ activeColor: '#3B82F6' }, storage);
    assert.equal(writeAttempt, false);
    assert.equal(storage.has(GUEST_STORAGE_KEY), false, 'guest state key must remain absent after decline');

    // Reads must return fresh default without reading old remnants
    const fallback = readGuestStateIfAllowed(storage);
    assert.equal(fallback.activeColor, DEFAULT_GUEST_STATE.activeColor);
    assert.notEqual(fallback.activeColor, '#EF4444');
  });

  test('saveCustomCookies({ preferences: false, analytics: true }) clears all prizm_* keys and blocks writes', () => {
    const storage = createMockStorage({
      [GUEST_STORAGE_KEY]: JSON.stringify({ activeColor: '#FFCC00' }),
      prizm_aux_data: 'temp',
    });

    saveCustomCookies({ preferences: false, analytics: true }, storage);
    assert.equal(shouldShowCookieBanner(storage), false);
    const consent = getCookieConsent(storage);
    assert.deepEqual(consent, { decided: true, preferences: false, analytics: true });
    assert.equal(storage.has(GUEST_STORAGE_KEY), false, 'storage must be cleared when preferences is false');
    assert.equal(storage.has('prizm_aux_data'), false);

    const writeOk = persistGuestStateIfAllowed({ activeColor: '#123456' }, storage);
    assert.equal(writeOk, false);
    assert.equal(storage.has(GUEST_STORAGE_KEY), false);
  });

  test('saveCustomCookies({ preferences: true, analytics: false }) permits guest state persistence and falls back for invalid palette', () => {
    const storage = createMockStorage();
    saveCustomCookies({ preferences: true, analytics: false }, storage);
    assert.equal(shouldShowCookieBanner(storage), false);
    const consent = getCookieConsent(storage);
    assert.deepEqual(consent, { decided: true, preferences: true, analytics: false });

    // Storing state with single color palette should fall back to default palette on read
    const writeOk = persistGuestStateIfAllowed(
      { activeColor: '#D6A85F', activePalette: ['#D6A85F'], theme: 'dark', accent: 'gold' },
      storage
    );
    assert.equal(writeOk, true);
    assert.equal(storage.has(GUEST_STORAGE_KEY), true);

    const read = readGuestStateIfAllowed(storage);
    assert.equal(read.activeColor, '#D6A85F');
    assert.equal(read.accent, 'gold');
    assert.deepEqual(read.activePalette, DEFAULT_GUEST_STATE.activePalette);
  });

  test('resetCookieBanner and reopenCookieBanner reopen banner and mark consent as undecided', () => {
    const storage = createMockStorage();
    acceptAllCookies(storage);
    assert.equal(shouldShowCookieBanner(storage), false);

    resetCookieBanner(storage);
    assert.equal(shouldShowCookieBanner(storage), true);
    const consent1 = getCookieConsent(storage);
    assert.equal(consent1.decided, false);

    acceptAllCookies(storage);
    assert.equal(shouldShowCookieBanner(storage), false);

    reopenCookieBanner(storage);
    assert.equal(shouldShowCookieBanner(storage), true);
    const consent2 = getCookieConsent(storage);
    assert.equal(consent2.decided, false);
  });

  test('clearGuestStateStorage wipes prizm_v1_guest_state without removing cookie consent or unrelated keys', () => {
    const storage = createMockStorage({
      [COOKIE_CONSENT_KEY]: JSON.stringify({ decided: true, preferences: true, analytics: true }),
      [GUEST_STORAGE_KEY]: JSON.stringify({ activeColor: '#E58B72', accent: 'coral' }),
      prizm_dismissed_announcements_v1: JSON.stringify({ ann_1: '2026-11-14' }),
    });

    clearGuestStateStorage(storage);

    assert.equal(storage.has(GUEST_STORAGE_KEY), false);
    assert.equal(storage.has(COOKIE_CONSENT_KEY), true);
    assert.equal(storage.has('prizm_dismissed_announcements_v1'), true);
    assert.equal(readGuestStateIfAllowed(storage).accent, 'purple');
  });

  test('prizm_portal_ide_draft_ keys are consent-exempt essential account workspace state', () => {
    assert.equal(PORTAL_IDE_DRAFT_KEY_PREFIX, 'prizm_portal_ide_draft_');
    assert.equal(isEssentialAccountStorageKey('prizm_portal_ide_draft_u1'), true);
    assert.equal(isEssentialAccountStorageKey('prizm_portal_ide_draft___scratch__'), true);
    assert.equal(isEssentialAccountStorageKey(GUEST_STORAGE_KEY), false);

    const storage = createMockStorage({
      [GUEST_STORAGE_KEY]: JSON.stringify({ activeColor: '#EF4444', accent: 'coral' }),
      prizm_last_view: 'mixer',
      prizm_portal_ide_draft_u1: JSON.stringify({
        mode: 'web',
        files: { 'index.html': '<h1>Saved</h1>', 'styles.css': '', 'app.js': '' },
      }),
    });

    // Declining optional cookies purges guest keys, but MUST keep prizm_portal_ide_draft_u1 intact
    declineCookies(storage);
    assert.equal(storage.has(GUEST_STORAGE_KEY), false);
    assert.equal(storage.has('prizm_last_view'), false);
    assert.equal(storage.has('prizm_portal_ide_draft_u1'), true);

    // Custom cookie settings with preferences=false also preserves IDE draft and still allows IDE autosave
    saveCustomCookies({ preferences: false, analytics: false }, storage);
    assert.equal(storage.has('prizm_portal_ide_draft_u1'), true);
    assert.equal(persistGuestStateIfAllowed({ activeColor: '#123456' }, storage), false);

    const saved = persistPortalIdeDraft(
      'u1',
      {
        mode: 'stylesheet',
        files: {
          'tokens.css': ':root { --prizm-accent: #8B75C9; }',
          'tokens.scss': '$prizm-accent: #8B75C9;',
          'tailwind.css': '@theme { --color-prizm-accent: #8B75C9; }',
        },
      },
      storage
    );
    assert.equal(saved, true);
    const readBack = readPortalIdeDraft('u1', storage);
    assert.equal(readBack?.mode, 'stylesheet');
    assert.equal(readBack?.files?.['tokens.css'], ':root { --prizm-accent: #8B75C9; }');
  });

  test('session hint keeps a signed-in theme only with preference consent and is purged on decline', () => {
    const settings = {
      theme: 'light',
      accent: 'custom',
      customAccentHex: '#FF2E93',
      highContrast: true,
      cvdMode: 'normal',
      cvdAssist: true,
      cvdSimulateScreen: false,
      somethingElse: 'not stored',
    };

    // No consent yet: nothing is written.
    const noConsent = createMockStorage();
    assert.equal(writeSessionHint(settings, noConsent), false);
    assert.equal(readSessionHint(noConsent), null);

    // With preference consent: theme/display settings only (no identity, no extra fields).
    const storage = createMockStorage();
    acceptAllCookies(storage);
    assert.equal(writeSessionHint(settings, storage), true);
    const hint = readSessionHint(storage);
    assert.equal(hint?.signedIn, true);
    assert.equal(hint?.settings.theme, 'light');
    assert.equal(hint?.settings.highContrast, true);
    assert.equal(hint?.settings.customAccentHex, '#FF2E93');
    assert.equal('somethingElse' in (hint?.settings || {}), false);
    assert.equal(isEssentialAccountStorageKey(SESSION_HINT_KEY), false);

    // Declining cookies removes it like any optional prizm_* key.
    declineCookies(storage);
    assert.equal(readSessionHint(storage), null);

    // Corrupt data and explicit clearing are handled.
    const bad = createMockStorage({ [SESSION_HINT_KEY]: '{not json' });
    assert.equal(readSessionHint(bad), null);
    acceptAllCookies(bad);
    writeSessionHint(settings, bad);
    clearSessionHint(bad);
    assert.equal(readSessionHint(bad), null);
  });
}
