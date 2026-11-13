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
  COOKIE_CONSENT_KEY,
  GUEST_STORAGE_KEY,
  DEFAULT_GUEST_STATE,
} from '../../src/utils/cookieConsent.ts';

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
}
