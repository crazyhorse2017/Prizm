import { greetingSuggestions, greetingUnread, writeGreetingState, GREETING_VISIT_GAP_MS } from '../../src/utils/aiGreeting.ts';
import {
  ROUTE_ALIASES,
  normalizeRouteId,
  getRouteOptionLabel,
  isRouteUnderConstruction,
  isRouteMarkedComingSoon,
  isRouteComingSoonLocked,
  isSafeAnnouncementUrl,
  DISMISSED_ANNOUNCEMENTS_KEY,
  getAnnouncementDismissKey,
  readDismissedAnnouncementMap,
  markAnnouncementDismissed,
  filterVisibleAnnouncements,
  ANNOUNCEMENT_STYLE_PRESETS,
  DEFAULT_SITE_STATUS,
  DEFAULT_ACTIVE_COLOR,
  DEFAULT_ACTIVE_PALETTE,
  DEFAULT_SITE_SETTINGS,
  CONSTRUCTION_ROUTE_OPTIONS,
  resolveNextSessionPreferences,
  isSiteFreezeLocked,
  BUG_REPORT_EMAIL,
  buildBugReportMailto,
  buildBugReportGmailUrl,
  buildBugReportOutlookUrl,
  buildBugReportUrl,
  DEFAULT_FREEZE_TITLE,
  DEFAULT_FREEZE_MESSAGE,
} from '../../src/utils/siteStateHelpers.ts';
import {
  BADGE_LIMIT_ADMIN,
  BADGE_LIMIT_MEMBER,
  BADGE_LIMIT_OWNER,
  getDefaultAdminPermissions,
  getMaxAssignedBadgesForUser,
  getTierEntitlements,
  resolveIdentityBadges,
  resolveUserIdentitySummary,
  sortAssignedBadges,
} from '../../src/utils/plans.ts';
import {
  normalizeBadgeSvgMarkup,
  sanitizeBadgeSvg,
  parseBadgeSvgSpec,
} from '../../src/utils/svgBadge.ts';
import {
  BADGE_ICON_CATALOG,
  PRESET_BADGE_IDS,
  PRESET_BADGE_DEFINITIONS,
  resolveEligiblePresetBadgeId,
  getBadgeIconTooltip,
  getPublicBadgeTooltip,
  formatBadgeRank,
} from '../../src/utils/badgeIcons.ts';
import {
  ensureUserE2EEKeys,
  generateE2EEKeypair,
  rekeyE2EEWithPassword,
  unlockE2EEKeysWithPassword,
  wrapE2EEKeypairWithPassword,
} from '../../src/utils/e2ee.ts';
import { normalizeHex } from '../../src/utils/colorMath.ts';
import { SEO_PAGES, seoForPage } from '../../src/data/seoPages.ts';
import { applySeoMeta } from '../../src/utils/seoMeta.ts';
import type { AnnouncementRecord, SiteControlsState, UserProfile } from '../../src/types/prizm.ts';

function createMockStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, String(value));
    },
    removeItem(key: string): void {
      store.delete(key);
    },
  };
}

function makeAdminUser(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'u_admin',
    username: 'genai',
    displayName: 'GenAI Admin',
    email: 'admin@prizm.app',
    phone: '',
    authProvider: 'local',
    verifiedEmail: true,
    verifiedPhone: false,
    bio: '',
    avatarDataUrl: '',
    socials: { instagram: '', dribbble: '', twitter: '', website: '' },
    createdAt: '2026-01-01T00:00:00.000Z',
    planTier: 'free',
    premiumExpiresAt: null,
    preferences: {},
    entitlements: {
      tierGroup: 'pro',
      label: 'Admin Unlimited',
      badge: 'Admin',
      maxSavedPalettes: Infinity,
      maxSavedColors: Infinity,
      dailyAiCredits: Infinity,
      dailyFreeMoodUses: Infinity,
      unlimitedMoodUses: true,
      allowProExports: true,
      allowFullBundleExports: true,
      allowVault: true,
      allowDeveloperPortal: true,
      unlimited: true,
    },
    isOwner: false,
    isAdmin: true,
    adminAccess: {
      role: 'admin',
      isPermanentOwner: false,
      permissions: {
        analytics: true,
        tables: true,
        moderate_posts: true,
        moderate_users: true,
        daily_color: true,
        announcements: true,
        manage_admins: false,
        site_controls: true,
      },
    },
    ...overrides,
  };
}

function makeGuestUser(): UserProfile {
  return {
    id: 'u_guest',
    username: 'regular_user',
    displayName: 'Regular User',
    email: 'user@prizm.app',
    phone: '',
    authProvider: 'local',
    verifiedEmail: false,
    verifiedPhone: false,
    bio: '',
    avatarDataUrl: '',
    socials: { instagram: '', dribbble: '', twitter: '', website: '' },
    createdAt: '2026-01-01T00:00:00.000Z',
    planTier: 'free',
    premiumExpiresAt: null,
    preferences: {},
    entitlements: {
      tierGroup: 'free',
      label: 'Free',
      badge: 'Free',
      maxSavedPalettes: 3,
      maxSavedColors: 7,
      dailyAiCredits: 300,
      dailyFreeMoodUses: 3,
      unlimitedMoodUses: false,
      allowProExports: false,
      allowFullBundleExports: false,
      allowVault: false,
      allowDeveloperPortal: false,
      unlimited: false,
    },
    isOwner: false,
    isAdmin: false,
    adminAccess: null,
  };
}

function makeAnnouncement(overrides: Partial<AnnouncementRecord> = {}): AnnouncementRecord {
  return {
    id: 'ann_1',
    title: 'New Release',
    body: 'Prizm V2 is live.',
    badgeLabel: 'NEW',
    ctaLabel: 'Explore',
    ctaUrl: '/explorer',
    colors: ['#8B75C9', '#65BFA5'],
    style: { layout: 'hero_banner' },
    priority: 100,
    dismissible: true,
    active: true,
    startsAt: null,
    expiresAt: null,
    createdAt: '2026-11-14T00:00:00.000Z',
    updatedAt: '2026-11-14T00:00:00.000Z',
    author: null,
    ...overrides,
  };
}

export function register(test: any, assert: any): void {
  test('SEO: every page has a unique Google title/description, private pages are noindex, head tags update', () => {
    // (verify_repo.py checks that every App.tsx route has an entry here.)
    const routes = Object.keys(SEO_PAGES);
    // 30 Studio pages + the 'not-found' (404) screen.
    assert.equal(routes.length, 35, 'one entry per Studio page, plus the 404 screen');
    assert.equal(SEO_PAGES['not-found'].index, false, '404 screen is noindex');
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const route of routes) {
      const seo = SEO_PAGES[route];
      assert.ok(seo.path.startsWith('/'), `${route}: canonical path is site-relative`);
      assert.ok(seo.title.length <= 60, `${route}: title is ${seo.title.length} chars (max 60)`);
      assert.ok(!titles.has(seo.title), `${route}: title is unique`);
      titles.add(seo.title);
      if (seo.index) {
        assert.ok(
          seo.description.length >= 110 && seo.description.length <= 160,
          `${route}: description is ${seo.description.length} chars (110–160)`
        );
        assert.ok(!descriptions.has(seo.description), `${route}: description is unique`);
        descriptions.add(seo.description);
      }
    }
    for (const priv of ['messages', 'saved', 'settings', 'developer', 'profile']) {
      assert.equal(SEO_PAGES[priv].index, false, `${priv} is noindex`);
    }
    assert.equal(seoForPage('no-such-page'), SEO_PAGES.home);

    const before = document.title;
    applySeoMeta(SEO_PAGES['gradient-generator']);
    const meta = (sel: string) => document.head.querySelector(sel)?.getAttribute('content');
    assert.equal(document.title, SEO_PAGES['gradient-generator'].title);
    assert.equal(meta('meta[name="description"]'), SEO_PAGES['gradient-generator'].description);
    assert.equal(meta('meta[name="robots"]'), 'index, follow');
    assert.equal(meta('meta[property="og:url"]'), 'https://prizmstudios.app/design/gradient-generator');
    assert.equal(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href'), 'https://prizmstudios.app/design/gradient-generator');
    applySeoMeta(SEO_PAGES.settings);
    assert.equal(meta('meta[name="robots"]'), 'noindex, follow');
    document.title = before;
  });

  test('ROUTE_ALIASES and normalizeRouteId map sidebar/app aliases to canonical RouteIds', () => {
    assert.equal(ROUTE_ALIASES['saved'], 'saved-palettes');
    assert.equal(ROUTE_ALIASES['gradient-generator'], 'gradients');
    assert.equal(ROUTE_ALIASES['ai'], 'prizm-ai');
    assert.equal(ROUTE_ALIASES['daily-color'], 'cotd');
    assert.equal(ROUTE_ALIASES['theory'], 'home');

    assert.equal(normalizeRouteId('saved'), 'saved-palettes');
    assert.equal(normalizeRouteId('saved-palettes'), 'saved-palettes');
    assert.equal(normalizeRouteId('gradient-generator'), 'gradients');
    assert.equal(normalizeRouteId('gradients'), 'gradients');
    assert.equal(normalizeRouteId('ai'), 'prizm-ai');
    assert.equal(normalizeRouteId('prizm-ai'), 'prizm-ai');
    assert.equal(normalizeRouteId('daily-color'), 'cotd');
    assert.equal(normalizeRouteId('cotd'), 'cotd');
    assert.equal(normalizeRouteId('theory'), 'home');
    assert.equal(normalizeRouteId('explorer'), 'explorer');
    assert.equal(normalizeRouteId('developer'), 'developer');
  });

  test('isRouteUnderConstruction evaluates global construction, per-route aliases, admin bypass, and developer failsafe', () => {
    const baseStatus: SiteControlsState = { ...DEFAULT_SITE_STATUS };
    const admin = makeAdminUser();
    const regular = makeGuestUser();

    // Default clean state
    assert.equal(isRouteUnderConstruction('explorer', baseStatus, null), false);
    assert.equal(isRouteUnderConstruction('developer', baseStatus, admin), false);

    // Per-route construction matches aliased frontend route IDs
    const partialStatus: SiteControlsState = {
      ...baseStatus,
      underConstructionPages: ['saved-palettes', 'gradients', 'prizm-ai', 'cotd'],
      allowAdminBypass: true,
    };
    assert.equal(isRouteUnderConstruction('saved', partialStatus, null), true);
    assert.equal(isRouteUnderConstruction('saved-palettes', partialStatus, regular), true);
    assert.equal(isRouteUnderConstruction('gradient-generator', partialStatus, null), true);
    assert.equal(isRouteUnderConstruction('gradients', partialStatus, null), true);
    assert.equal(isRouteUnderConstruction('ai', partialStatus, null), true);
    assert.equal(isRouteUnderConstruction('prizm-ai', partialStatus, null), true);
    assert.equal(isRouteUnderConstruction('daily-color', partialStatus, null), true);
    assert.equal(isRouteUnderConstruction('cotd', partialStatus, null), true);
    assert.equal(isRouteUnderConstruction('home', partialStatus, null), false);

    // Admin bypass allows admin through when allowAdminBypass is true
    assert.equal(isRouteUnderConstruction('saved', partialStatus, admin), false);
    assert.equal(isRouteUnderConstruction('gradients', partialStatus, admin), false);

    // Global underConstructionAll blocks guests & regular users, allows admin if bypass enabled
    const globalBypassStatus: SiteControlsState = {
      ...baseStatus,
      underConstructionAll: true,
      allowAdminBypass: true,
    };
    assert.equal(isRouteUnderConstruction('home', globalBypassStatus, null), true);
    assert.equal(isRouteUnderConstruction('home', globalBypassStatus, regular), true);
    assert.equal(isRouteUnderConstruction('home', globalBypassStatus, admin), false);

    // When allowAdminBypass is false, admin is blocked on regular routes BUT NEVER on 'developer'
    const noBypassStatus: SiteControlsState = {
      ...baseStatus,
      underConstructionAll: true,
      allowAdminBypass: false,
    };
    assert.equal(isRouteUnderConstruction('home', noBypassStatus, admin), true);
    assert.equal(isRouteUnderConstruction('explorer', noBypassStatus, admin), true);
    assert.equal(isRouteUnderConstruction('developer', noBypassStatus, admin), false);
    assert.equal(isRouteUnderConstruction('developer', noBypassStatus, regular), true);
  });

  test('isRouteMarkedComingSoon and isRouteComingSoonLocked pick and choose pages (including updates), respect lock toggle and admin bypass', () => {
    const admin = makeAdminUser();
    const regular = makeGuestUser();

    const baseStatus: SiteControlsState = { ...DEFAULT_SITE_STATUS };
    assert.equal(isRouteMarkedComingSoon('updates', baseStatus), false);
    assert.equal(isRouteComingSoonLocked('updates', baseStatus, regular), false);

    // Pick updates & gradients as Coming Soon with screen lock active
    const updatesSoonStatus: SiteControlsState = {
      ...baseStatus,
      comingSoonPages: ['updates', 'gradients'],
      comingSoonLockAccess: true,
      allowAdminBypass: true,
    };
    assert.equal(getRouteOptionLabel('updates'), 'Updates Log');
    assert.equal(isRouteMarkedComingSoon('updates', updatesSoonStatus), true);
    assert.equal(isRouteMarkedComingSoon('gradient-generator', updatesSoonStatus), true);
    assert.equal(isRouteMarkedComingSoon('developer', updatesSoonStatus), false);

    // Regular/guest users see lock screen; admins retain live preview bypass
    assert.equal(isRouteComingSoonLocked('updates', updatesSoonStatus, null), true);
    assert.equal(isRouteComingSoonLocked('updates', updatesSoonStatus, regular), true);
    assert.equal(isRouteComingSoonLocked('gradient-generator', updatesSoonStatus, regular), true);
    assert.equal(isRouteComingSoonLocked('updates', updatesSoonStatus, admin), false);
    assert.equal(isRouteComingSoonLocked('explorer', updatesSoonStatus, regular), false);

    // Badge-only mode (comingSoonLockAccess: false) shows Coming Soon pill/banner without blocking access
    const badgeOnlyStatus: SiteControlsState = {
      ...updatesSoonStatus,
      comingSoonLockAccess: false,
    };
    assert.equal(isRouteMarkedComingSoon('updates', badgeOnlyStatus), true);
    assert.equal(isRouteComingSoonLocked('updates', badgeOnlyStatus, regular), false);

    // If Under Construction also applies to the same route, Under Construction takes priority over Coming Soon lock
    const underConstructionPriority: SiteControlsState = {
      ...updatesSoonStatus,
      underConstructionPages: ['updates'],
    };
    assert.equal(isRouteUnderConstruction('updates', underConstructionPriority, regular), true);
    assert.equal(isRouteComingSoonLocked('updates', underConstructionPriority, regular), false);

    // Administrator Tools never locks for admins even when allowAdminBypass is disabled
    const noBypassStatus: SiteControlsState = {
      ...updatesSoonStatus,
      allowAdminBypass: false,
    };
    assert.equal(isRouteComingSoonLocked('updates', noBypassStatus, admin), true);
    assert.equal(isRouteComingSoonLocked('developer', noBypassStatus, admin), false);
  });

  test('isSafeAnnouncementUrl allows empty, relative, anchor, and http(s) URLs while rejecting unsafe schemes', () => {
    assert.equal(isSafeAnnouncementUrl(''), true);
    assert.equal(isSafeAnnouncementUrl('   '), true);
    assert.equal(isSafeAnnouncementUrl('/explorer'), true);
    assert.equal(isSafeAnnouncementUrl('/feed?filter=palettes'), true);
    assert.equal(isSafeAnnouncementUrl('#top'), true);
    assert.equal(isSafeAnnouncementUrl('https://prizm.example/changelog'), true);
    assert.equal(isSafeAnnouncementUrl('http://localhost:8787/docs'), true);

    assert.equal(isSafeAnnouncementUrl('//evil.example/phish'), false);
    assert.equal(isSafeAnnouncementUrl('javascript:alert(1)'), false);
    assert.equal(isSafeAnnouncementUrl('  JAVASCRIPT:alert(1)'), false);
    assert.equal(isSafeAnnouncementUrl('data:text/html,<script>alert(1)</script>'), false);
    assert.equal(isSafeAnnouncementUrl('vbscript:msgbox(1)'), false);
    assert.equal(isSafeAnnouncementUrl('file:///etc/passwd'), false);
    assert.equal(isSafeAnnouncementUrl('not a valid url'), false);
  });

  test('announcement dismissal persistence stores id->updatedAt map, keeps non-dismissible items visible, and re-shows edited items', () => {
    assert.equal(DISMISSED_ANNOUNCEMENTS_KEY, 'prizm_dismissed_announcements_v1');
    const storage = createMockStorage();

    const a1 = makeAnnouncement({ id: 'ann_1', dismissible: true, updatedAt: '2026-11-14T10:00:00.000Z' });
    const a2 = makeAnnouncement({ id: 'ann_2', dismissible: false, updatedAt: '2026-11-14T10:00:00.000Z' });

    assert.equal(getAnnouncementDismissKey(a1), 'ann_1:2026-11-14T10:00:00.000Z');
    assert.deepEqual(readDismissedAnnouncementMap(storage), {});

    // Dismiss ann_1
    const afterDismiss = markAnnouncementDismissed(a1.id, a1.updatedAt, storage);
    assert.deepEqual(afterDismiss, { ann_1: '2026-11-14T10:00:00.000Z' });
    assert.deepEqual(readDismissedAnnouncementMap(storage), { ann_1: '2026-11-14T10:00:00.000Z' });

    // ann_1 hidden, ann_2 visible
    const visible1 = filterVisibleAnnouncements([a1, a2], afterDismiss);
    assert.deepEqual(visible1.map((x) => x.id), ['ann_2']);

    // Even if someone manually puts a non-dismissible id into dismissedMap, it stays visible
    const visibleForceNonDismissible = filterVisibleAnnouncements([a2], { ann_2: a2.updatedAt });
    assert.deepEqual(visibleForceNonDismissible.map((x) => x.id), ['ann_2']);

    // When ann_1 is edited (updatedAt changes), it re-appears cleanly
    const a1Edited = makeAnnouncement({ id: 'ann_1', dismissible: true, updatedAt: '2026-11-14T12:30:00.000Z' });
    const visibleAfterEdit = filterVisibleAnnouncements([a1Edited, a2], afterDismiss);
    assert.deepEqual(visibleAfterEdit.map((x) => x.id), ['ann_1', 'ann_2']);

    // Corrupt storage JSON safely falls back to {}
    const brokenStorage = createMockStorage({ [DISMISSED_ANNOUNCEMENTS_KEY]: '{not-json' });
    assert.deepEqual(readDismissedAnnouncementMap(brokenStorage), {});
  });

  test('ANNOUNCEMENT_STYLE_PRESETS contains 4 curated presets + owner-only Prizmarine with valid hex strings and all 4 layouts', () => {
    assert.equal(ANNOUNCEMENT_STYLE_PRESETS.length, 5);
    assert.deepEqual(
      ANNOUNCEMENT_STYLE_PRESETS.map((p) => p.name),
      ['Editorial Violet', 'Oceanic Glass', 'Ember Alert', 'Mono Slate', 'Prizmarine']
    );
    assert.deepEqual(
      ANNOUNCEMENT_STYLE_PRESETS.map((p) => p.style.layout),
      ['hero_banner', 'accent_card', 'alert_strip', 'changelog', 'hero_banner']
    );
    assert.deepEqual(
      ANNOUNCEMENT_STYLE_PRESETS.map((p) => Boolean(p.ownerOnly)),
      [false, false, false, false, true]
    );

    const colorKeys = ['surfaceBg', 'gradientEnd', 'borderColor', 'accentColor', 'textColor', 'mutedTextColor'] as const;
    for (const preset of ANNOUNCEMENT_STYLE_PRESETS) {
      for (const key of colorKeys) {
        const hex = preset.style[key];
        assert.ok(hex && normalizeHex(hex) === hex, `Expected valid uppercase hex for ${preset.name}.${key}, got ${hex}`);
      }
      assert.ok(Array.isArray(preset.colors) && preset.colors.length >= 2);
      for (const c of preset.colors) {
        assert.ok(normalizeHex(c) === c, `Expected valid uppercase hex in ${preset.name}.colors, got ${c}`);
      }
    }

    // CONSTRUCTION_ROUTE_OPTIONS excludes 'developer' and removed 'theory'
    assert.equal(
      CONSTRUCTION_ROUTE_OPTIONS.some((r) => r.id === 'developer'),
      false
    );
    assert.equal(
      CONSTRUCTION_ROUTE_OPTIONS.some((opt) => String(opt.id) === 'theory'),
      false
    );
    assert.equal(
      CONSTRUCTION_ROUTE_OPTIONS.some((opt) => opt.id === 'updates'),
      true
    );
    assert.equal(
      CONSTRUCTION_ROUTE_OPTIONS.some((opt) => opt.id === 'messages'),
      true
    );
    assert.equal(
      CONSTRUCTION_ROUTE_OPTIONS.some((opt) => opt.id === 'daily-palette'),
      true
    );
    assert.equal(
      CONSTRUCTION_ROUTE_OPTIONS.some((opt) => opt.id === 'developer-portal'),
      true
    );
    assert.equal(CONSTRUCTION_ROUTE_OPTIONS.length, 28);
    for (const id of ['color-home', 'design-home', 'palette-grader', 'palette-export']) assert.ok(CONSTRUCTION_ROUTE_OPTIONS.some((opt) => opt.id === id), id);
    assert.ok(CONSTRUCTION_ROUTE_OPTIONS.some((opt) => opt.id === 'photo-editor'));
  });

  test('DEFAULT_SITE_SETTINGS defaults to Orchid Purple (#8B75C9) and dark mode', () => {
    assert.equal(DEFAULT_ACTIVE_COLOR, '#8B75C9');
    assert.deepEqual(DEFAULT_ACTIVE_PALETTE, ['#43D6C5', '#2FAFA3', '#0D3B3D', '#071F22', '#E8FFFB']);
    assert.deepEqual(DEFAULT_SITE_SETTINGS, {
      theme: 'dark',
      accent: 'purple',
      highContrast: false,
      cvdMode: 'normal',
      cvdAssist: true,
      cvdSimulateScreen: false,
    });
    assert.equal(DEFAULT_SITE_SETTINGS.accent, 'purple');
  });

  test('resolveNextSessionPreferences resets to purple across User A (coral) -> Sign Out -> User B ({}) -> User C (green) -> User B ({}) and invalid fallbacks', () => {
    // User A with custom coral + light + highContrast + CVD overrides
    const userAPrefs = resolveNextSessionPreferences({
      theme: 'light',
      accent: 'coral',
      highContrast: true,
      cvdMode: 'deuteranopia',
      cvdAssist: false,
      cvdSimulateScreen: true,
    });
    assert.deepEqual(userAPrefs, {
      theme: 'light',
      accent: 'coral',
      highContrast: true,
      cvdMode: 'deuteranopia',
      cvdAssist: false,
      cvdSimulateScreen: true,
    });

    // Sign out (null / undefined) resets completely back to Orchid Purple defaults
    const signedOutPrefs = resolveNextSessionPreferences(null);
    assert.deepEqual(signedOutPrefs, DEFAULT_SITE_SETTINGS);
    assert.equal(signedOutPrefs.accent, 'purple');
    assert.deepEqual(resolveNextSessionPreferences(undefined), DEFAULT_SITE_SETTINGS);

    // User B with empty {} preferences must get purple, never leaking User A's coral
    const userBPrefs1 = resolveNextSessionPreferences({});
    assert.deepEqual(userBPrefs1, DEFAULT_SITE_SETTINGS);
    assert.equal(userBPrefs1.accent, 'purple');

    // User C with green accent
    const userCPrefs = resolveNextSessionPreferences({ accent: 'green' });
    assert.deepEqual(userCPrefs, {
      ...DEFAULT_SITE_SETTINGS,
      accent: 'green',
    });

    // Switching from User C back to User B ({}) resets to purple (no coral or green leak)
    const userBPrefs2 = resolveNextSessionPreferences({});
    assert.deepEqual(userBPrefs2, DEFAULT_SITE_SETTINGS);
    assert.equal(userBPrefs2.accent, 'purple');

    // Dynamic 'active' accent is preserved cleanly
    const activePrefs = resolveNextSessionPreferences({ accent: 'active' });
    assert.equal(activePrefs.accent, 'active');

    // Invalid or corrupted preference values safely fall back to DEFAULT_SITE_SETTINGS
    const invalidPrefs = resolveNextSessionPreferences({
      theme: 'sepia',
      accent: 'neon-magenta',
      highContrast: 'yes' as unknown as boolean,
      cvdMode: 'unknown-mode',
      cvdAssist: 1 as unknown as boolean,
      cvdSimulateScreen: 'true' as unknown as boolean,
    });
    assert.deepEqual(invalidPrefs, DEFAULT_SITE_SETTINGS);
    assert.equal(invalidPrefs.accent, 'purple');
  });

  test('normalizeBadgeSvgMarkup, sanitizeBadgeSvg, and parseBadgeSvgSpec support concatenated JSX Lucide SVGs, solid defaults, groups, and XSS stripping', () => {
    const pastedSharkSvg =
      '<svg xmlns="http://www.w3.org/2000/svg"width="24"height="24"viewBox="0 0 24 24"fill="none"stroke="currentColor"strokeWidth="2"strokeLinecap="round"strokeLinejoin="round"className="lucide lucide-shark preview-icon"><path d="M3.6 15a9.07 9.07 0 0 0 11.7 5.3S19 22 22 22c0 0-1-3-3-4.5 1.1-1.5 1.9-3.3 2-5.3l-8 4.6a1.94 1.94 0 1 1-2-3.4l6-3.5s5-2.8 5-6.8c0-.6-.4-1-1-1h-9c-1.8 0-3.4.5-4.8 1.5C5.7 2.5 3.9 2 2 2c0 0 1.4 2.1 2.3 4.5A10.63 10.63 0 0 0 3.1 13" /><path d="M13.8 7 13 6" /><path d="M21.12 6h-3.5c-1.1 0-2.8.5-3.82 1L9 9.8C3 11 2 15 2 15h4" /><circle cx="6.5" cy="12" r="0.5" fill="currentColor" /><path d="M10 11.2c-.3.9-.3 1.7 0 2.6" /><path d="M12 10.7c-.3.9-.3 1.7 0 2.6" /><path d="M14 10.2c-.3.9-.3 1.7 0 2.6" /></svg>';

    const normalized = normalizeBadgeSvgMarkup(pastedSharkSvg);
    assert.ok(normalized.includes('" width="24"'), 'Expected space restored before width');
    assert.ok(normalized.includes('stroke-width="2"'), 'Expected strokeWidth -> stroke-width');
    assert.ok(normalized.includes('stroke-linecap="round"'), 'Expected strokeLinecap -> stroke-linecap');
    assert.ok(normalized.includes('stroke-linejoin="round"'), 'Expected strokeLinejoin -> stroke-linejoin');
    assert.ok(normalized.includes('class="lucide lucide-shark preview-icon"'), 'Expected className -> class');

    const sanitizedShark = sanitizeBadgeSvg(pastedSharkSvg);
    assert.ok(sanitizedShark.startsWith('<svg '), 'Sanitized SVG should start with <svg ');
    assert.ok(sanitizedShark.includes('stroke-width="2"'));

    const sharkSpec = parseBadgeSvgSpec(pastedSharkSvg);
    assert.ok(sharkSpec !== null, 'Expected pasted Lucide Shark SVG to parse cleanly');
    assert.equal(sharkSpec.viewBox, '0 0 24 24');
    assert.equal(sharkSpec.shapes.length, 7);
    assert.equal(sharkSpec.rootProps.fill, 'none');
    assert.equal(sharkSpec.rootProps.stroke, 'currentColor');
    assert.equal(sharkSpec.rootProps.strokeWidth, '2');
    assert.equal(sharkSpec.rootProps.strokeLinecap, 'round');
    assert.equal(sharkSpec.rootProps.strokeLinejoin, 'round');

    const pathShapes = sharkSpec.shapes.filter((s) => s.tag === 'path');
    const circleShapes = sharkSpec.shapes.filter((s) => s.tag === 'circle');
    assert.equal(pathShapes.length, 6);
    assert.equal(circleShapes.length, 1);
    assert.equal(pathShapes[0].props.fill, undefined, 'Outline path should inherit root fill=none, not be forced solid');
    assert.equal(circleShapes[0].props.fill, 'currentColor');
    assert.equal(circleShapes[0].props.cx, '6.5');
    assert.equal(circleShapes[0].props.cy, '12');
    assert.equal(circleShapes[0].props.r, '0.5');

    // Solid single-path SVG without fill or stroke still defaults to fill="currentColor"
    const solidSpec = parseBadgeSvgSpec('<svg viewBox="0 0 24 24"><path d="M2 2h20v20H2z"/></svg>');
    assert.ok(solidSpec !== null);
    assert.equal(solidSpec.shapes.length, 1);
    assert.equal(solidSpec.shapes[0].props.fill, 'currentColor');

    // Nested <g> propagates attributes cleanly
    const groupSpec = parseBadgeSvgSpec(
      '<svg viewBox="0 0 24 24" fill="none"><g stroke="currentColor" strokeWidth={1.5}><path d="M4 12h16" /><line x1="12" y1="4" x2="12" y2="20" /></g></svg>'
    );
    assert.ok(groupSpec !== null);
    assert.equal(groupSpec.shapes.length, 2);
    assert.equal(groupSpec.shapes[0].props.stroke, 'currentColor');
    assert.equal(groupSpec.shapes[0].props.strokeWidth, '1.5');
    assert.equal(groupSpec.shapes[1].tag, 'line');
    assert.equal(groupSpec.shapes[1].props.stroke, 'currentColor');

    // Unsafe markup stripped
    const dirtySvg =
      '<svg viewBox="0 0 24 24" onload="alert(1)"><script>alert(1)</script><foreignObject><div>bad</div></foreignObject><path d="javascript:bad" onclick="alert(2)" /><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>';
    const cleanDirty = sanitizeBadgeSvg(dirtySvg);
    assert.equal(cleanDirty.includes('<script'), false);
    assert.equal(cleanDirty.includes('foreignObject'), false);
    assert.equal(cleanDirty.includes('onload='), false);
    assert.equal(cleanDirty.includes('onclick='), false);
    assert.equal(cleanDirty.includes('javascript:'), false);

    const cleanSpec = parseBadgeSvgSpec(dirtySvg);
    assert.ok(cleanSpec !== null);
    assert.equal(cleanSpec.shapes.some((s) => s.tag === 'circle'), true);
  });

  test('Lucide 144-icon badge grid, preset rankings, public tooltip privacy, and SVG gradient sanitization', () => {
    assert.equal(BADGE_ICON_CATALOG.length, 144);
    assert.equal(BADGE_ICON_CATALOG.length % 9, 0);
    const seenIds = new Set<string>();
    for (const item of BADGE_ICON_CATALOG) {
      assert.equal(seenIds.has(item.id), false);
      seenIds.add(item.id);
      assert.ok(item.defaultTooltip.trim().length > 0);
      assert.equal(getBadgeIconTooltip(item.id), item.defaultTooltip);
    }

    assert.equal(PRESET_BADGE_DEFINITIONS.length, 4);
    assert.deepEqual(
      PRESET_BADGE_DEFINITIONS.map((b) => [b.id, b.rank]),
      [
        [PRESET_BADGE_IDS.MAGGIE_SHARK, 1],
        [PRESET_BADGE_IDS.OWNER, 2],
        [PRESET_BADGE_IDS.ADMIN, 3],
        [PRESET_BADGE_IDS.MODERATOR, 4],
      ]
    );

    assert.equal(
      resolveEligiblePresetBadgeId({
        customBadge: 'custom_shark',
        isOwner: true,
        isAdmin: true,
        isModerator: true,
      }),
      PRESET_BADGE_IDS.MAGGIE_SHARK
    );
    assert.equal(
      resolveEligiblePresetBadgeId({
        customBadge: null,
        isOwner: true,
        isAdmin: true,
        isModerator: true,
      }),
      PRESET_BADGE_IDS.OWNER
    );
    assert.equal(
      resolveEligiblePresetBadgeId({
        customBadge: null,
        isOwner: false,
        isAdmin: true,
        isModerator: true,
      }),
      PRESET_BADGE_IDS.ADMIN
    );
    assert.equal(
      resolveEligiblePresetBadgeId({
        customBadge: null,
        isOwner: false,
        isAdmin: false,
        isModerator: true,
      }),
      PRESET_BADGE_IDS.MODERATOR
    );
    assert.equal(
      resolveEligiblePresetBadgeId({
        customBadge: null,
        isOwner: false,
        isAdmin: false,
        isModerator: false,
      }),
      null
    );

    // Public badge tooltip omits admin documentation name when description & customLabel are empty
    assert.equal(
      getPublicBadgeTooltip({ description: '', customLabel: null }),
      ''
    );
    assert.equal(
      getPublicBadgeTooltip({ description: '   ', customLabel: '' }),
      ''
    );
    assert.equal(
      getPublicBadgeTooltip({ description: 'Core Staff', customLabel: null }),
      'Core Staff'
    );
    assert.equal(
      getPublicBadgeTooltip({ description: 'Core Staff', customLabel: 'Founder' }),
      'Founder'
    );

    // Gradient defs, local url(#id) fill/stroke, external url(...) stripping, and JSX comment cleanup
    const gradientSvg = `<svg viewBox="0 0 24 24" fill="none">
      <defs>
        {/* Shark body gradient */}
        <linearGradient id="sharkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B8CAD4" />
          <stop offset="100%" stopColor="#6D8796" stopOpacity={0.9} />
        </linearGradient>
      </defs>
      <path d="M2 12 L22 12 Z" fill="url(#sharkGrad)" />
      <path d="M4 6 L20 6 Z" stroke="url(https://evil.example/grad.svg#x)" />
    </svg>`;

    const normalizedGrad = normalizeBadgeSvgMarkup(gradientSvg);
    assert.equal(normalizedGrad.includes('{/*'), false);
    assert.equal(normalizedGrad.includes('stop-color="#B8CAD4"'), true);
    assert.equal(normalizedGrad.includes('stop-opacity="0.9"'), true);

    const gradSpec = parseBadgeSvgSpec(gradientSvg);
    assert.ok(gradSpec !== null);
    assert.ok(Array.isArray(gradSpec.gradients));
    assert.equal(gradSpec.gradients?.length, 1);
    assert.equal(gradSpec.gradients?.[0].id, 'sharkGrad');
    assert.equal(gradSpec.gradients?.[0].stops.length, 2);
    assert.equal(gradSpec.shapes[0].props.fill, 'url(#sharkGrad)');
    assert.equal(gradSpec.shapes[1].props.stroke, undefined);
  });

  test('Global Site Freeze locks every page for non-admins (with default freeze text) but never locks staff out', () => {
    const admin: any = { id: 'a1', username: 'boss', adminAccess: { role: 'admin', permissions: {} } };
    const coOwner: any = { id: 'c1', username: 'co', adminAccess: { role: 'co_owner', permissions: {} } };
    const regular: any = { id: 'u1', username: 'member' };
    const frozen: any = { ...DEFAULT_SITE_STATUS, siteFrozen: true, allowAdminBypass: false };

    assert.equal(DEFAULT_SITE_STATUS.freezeTitle, DEFAULT_FREEZE_TITLE);
    assert.equal(DEFAULT_SITE_STATUS.freezeMessage, DEFAULT_FREEZE_MESSAGE);
    assert.ok(DEFAULT_FREEZE_MESSAGE.length > 20);

    for (const route of ['home', 'explorer', 'feed', 'messages', 'profile', 'settings', 'developer']) {
      assert.equal(isRouteUnderConstruction(route, frozen, null), true, `guest locked on ${route}`);
      assert.equal(isRouteUnderConstruction(route, frozen, regular), true, `member locked on ${route}`);
      // Even with the preview bypass OFF, a freeze alone never locks staff out.
      assert.equal(isRouteUnderConstruction(route, frozen, admin), false, `admin free on ${route}`);
      assert.equal(isRouteUnderConstruction(route, frozen, coOwner), false, `co-owner free on ${route}`);
    }
    assert.equal(isSiteFreezeLocked(frozen, regular), true);
    assert.equal(isSiteFreezeLocked(frozen, null), true);
    assert.equal(isSiteFreezeLocked(frozen, admin), false);
    assert.equal(isSiteFreezeLocked({ ...frozen, siteFrozen: false }, regular), false);

    // Construction rules still apply to staff independently (bypass OFF + full construction).
    const frozenAndConstruction: any = { ...frozen, underConstructionAll: true };
    assert.equal(isRouteUnderConstruction('home', frozenAndConstruction, admin), true);
    assert.equal(isRouteUnderConstruction('developer', frozenAndConstruction, admin), false);
  });

  test('Bug report email pre-fills recipient, subject, and a template with page/account/browser details', () => {
    assert.equal(BUG_REPORT_EMAIL, 'bugs@prizmstudios.app');
    const href = buildBugReportMailto({
      pageLabel: 'Color Explorer',
      pageUrl: 'https://prizmstudios.app/explorer',
      username: '@ghostrider279',
      userAgent: 'TestAgent/1.0',
      timestampIso: '2026-11-16T12:00:00.000Z',
    });
    assert.ok(href.startsWith('mailto:bugs@prizmstudios.app?subject='));
    const params = new URLSearchParams(href.slice(href.indexOf('?') + 1));
    assert.equal(params.get('subject'), 'Prizm Bug Report — Color Explorer');
    const body = params.get('body') || '';
    for (const expected of [
      'What happened:',
      'Steps to reproduce:',
      'Page: Color Explorer',
      'URL: https://prizmstudios.app/explorer',
      'Account: @ghostrider279',
      'Time: 2026-11-16T12:00:00.000Z',
      'Browser: TestAgent/1.0',
    ]) {
      assert.ok(body.includes(expected), `body includes ${expected}`);
    }
    // Spaces must be %20 (not '+') so every mail app shows them correctly.
    assert.equal(href.includes('+'), false);

    const guest = new URLSearchParams(buildBugReportMailto({}).split('?')[1]);
    assert.equal(guest.get('subject'), 'Prizm Bug Report — Prizm');
    assert.ok((guest.get('body') || '').includes('Account: not signed in'));

    // Gmail and Outlook web compose links carry the same recipient, subject, and body.
    const ctx = { pageLabel: 'Feed', username: 'maggie', timestampIso: '2026-11-16T00:00:00.000Z' };
    const gmail = new URL(buildBugReportGmailUrl(ctx));
    assert.equal(gmail.origin + gmail.pathname, 'https://mail.google.com/mail/');
    assert.equal(gmail.searchParams.get('view'), 'cm');
    assert.equal(gmail.searchParams.get('to'), 'bugs@prizmstudios.app');
    assert.equal(gmail.searchParams.get('su'), 'Prizm Bug Report — Feed');
    assert.ok((gmail.searchParams.get('body') || '').includes('Account: @maggie'));

    const outlook = new URL(buildBugReportOutlookUrl(ctx));
    assert.equal(outlook.origin, 'https://outlook.live.com');
    assert.ok(outlook.pathname.endsWith('/deeplink/compose'));
    assert.equal(outlook.searchParams.get('to'), 'bugs@prizmstudios.app');
    assert.equal(outlook.searchParams.get('subject'), 'Prizm Bug Report — Feed');
    assert.ok((outlook.searchParams.get('body') || '').includes('Page: Feed'));

    assert.equal(buildBugReportUrl('gmail', ctx), buildBugReportGmailUrl(ctx));
    assert.equal(buildBugReportUrl('outlook', ctx), buildBugReportOutlookUrl(ctx));
    assert.equal(buildBugReportUrl('default', ctx), buildBugReportMailto(ctx));
  });

  test('Developer Portal can be put Under Construction or Coming Soon like Studio pages', () => {
    const admin: any = { id: 'a1', username: 'boss', adminAccess: { role: 'admin', permissions: {} } };
    const regular: any = { id: 'u1', username: 'member' };

    const construction: any = { ...DEFAULT_SITE_STATUS, underConstructionPages: ['developer-portal'] };
    assert.equal(isRouteUnderConstruction('developer-portal', construction, null), true);
    assert.equal(isRouteUnderConstruction('developer-portal', construction, regular), true);
    assert.equal(isRouteUnderConstruction('developer-portal', construction, admin), false);
    assert.equal(isRouteUnderConstruction('home', construction, regular), false);

    const comingSoon: any = { ...DEFAULT_SITE_STATUS, comingSoonPages: ['developer-portal'] };
    assert.equal(isRouteComingSoonLocked('developer-portal', comingSoon, regular), true);
    assert.equal(isRouteComingSoonLocked('developer-portal', comingSoon, admin), false);
    assert.equal(
      isRouteComingSoonLocked('developer-portal', { ...comingSoon, comingSoonLockAccess: false }, regular),
      false
    );

    // Whole-site construction and the site freeze cover the standalone portal too.
    assert.equal(
      isRouteUnderConstruction('developer-portal', { ...DEFAULT_SITE_STATUS, underConstructionAll: true }, regular),
      true
    );
    assert.equal(
      isRouteUnderConstruction('developer-portal', { ...DEFAULT_SITE_STATUS, siteFrozen: true }, regular),
      true
    );
  });

  test('Co-Owner role: owner-level permissions, Admin Unlimited perks, and identity flags', () => {
    const perms = getDefaultAdminPermissions('co_owner');
    assert.ok(Object.values(perms).every(Boolean), 'co_owner has every permission');
    assert.deepEqual(perms, getDefaultAdminPermissions('owner'));

    const ent = getTierEntitlements('free', { adminRole: 'co_owner' });
    assert.equal(ent.unlimited, true);
    assert.equal(ent.maxSavedPalettes, Infinity);
    assert.equal(ent.dailyAiCredits, Infinity);
    assert.equal(ent.label, 'Co-Owner Unlimited');

    const summary = resolveUserIdentitySummary(
      { id: 'c1', username: 'co_owner_user', plan_tier: 'free' },
      {},
      '2026-11-15T12:00:00.000Z',
      { adminRole: 'co_owner' }
    );
    assert.equal(summary.adminRole, 'co_owner');
    assert.equal(summary.isCoOwner, true);
    assert.equal(summary.isAdmin, true);
    assert.equal(summary.isOwner, false);
    assert.equal(summary.effectivePlanLabel, 'Co-Owner Unlimited');

    const crest = resolveIdentityBadges({ username: 'co_owner_user', adminRole: 'co_owner' });
    assert.equal(crest.crest, 'admin');
    assert.equal(crest.crestLabel, 'Co-Owner');
  });

  test('Badge slots by rank: members 3, moderators 3, Admins (incl. Maggie) 5, Owner & Co-Owner 7', () => {
    assert.deepEqual([BADGE_LIMIT_MEMBER, BADGE_LIMIT_ADMIN, BADGE_LIMIT_OWNER], [3, 5, 7]);
    assert.equal(getMaxAssignedBadgesForUser(null), 3);
    assert.equal(getMaxAssignedBadgesForUser({ username: 'someone' }), 3);
    assert.equal(getMaxAssignedBadgesForUser({ username: 'mod', role: 'moderator' }), 3);
    assert.equal(getMaxAssignedBadgesForUser({ username: 'mod2', isModerator: true, isAdmin: false }), 3);
    assert.equal(getMaxAssignedBadgesForUser({ username: 'genai', role: 'admin' }), 5);
    assert.equal(getMaxAssignedBadgesForUser({ username: 'Maggie_539d', isAdmin: true, customBadge: 'maggie_rose' }), 5);
    assert.equal(getMaxAssignedBadgesForUser({ username: 'x', adminAccess: { role: 'admin' } }), 5);
    assert.equal(getMaxAssignedBadgesForUser({ username: 'co', role: 'co_owner' }), 7);
    assert.equal(getMaxAssignedBadgesForUser({ username: 'co2', isCoOwner: true, isAdmin: true }), 7);
    assert.equal(getMaxAssignedBadgesForUser({ username: 'ghostrider279' }), 7);
    assert.equal(getMaxAssignedBadgesForUser({ username: 'owner_row', admin_role: 'owner' }), 7);

    // Display sorting keeps up to 7 badges (per-user limits are enforced on assignment).
    const many = Array.from({ length: 9 }, (_, i) => ({
      badgeId: `b${i}`,
      slug: `b${i}`,
      name: `B${i}`,
      colorHex: '#FFFFFF',
      bgHex: '#000000',
      rank: 9 - i,
    }));
    const sorted = sortAssignedBadges(many as any);
    assert.equal(sorted.length, 7);
    assert.deepEqual(sorted.map((b) => b.rank), [1, 2, 3, 4, 5, 6, 7]);
  });

  test('formatBadgeRank renders 1-step place labels (1st, 2nd, 3rd, 4th, 11th-13th, 21st)', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 10, 11, 12, 13, 21, 22, 23, 101, 111].map((n) => formatBadgeRank(n)),
      ['1st', '2nd', '3rd', '4th', '10th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st', '111th']
    );
    assert.equal(formatBadgeRank(0), '1st');
    assert.equal(formatBadgeRank('abc'), '1st');
  });

  test('E2EE keys: a browser without the account key is locked (never overwrites it) until password unlock', async () => {
    const uid = `e2ee-lock-test-${crypto.randomUUID()}`;
    const password = 'Correct Horse 123!';
    try {
      // Browser A creates and publishes the account key with a password-wrapped backup.
      const accountKey = await generateE2EEKeypair(uid);
      const backup = await wrapE2EEKeypairWithPassword(accountKey, password);
      assert.ok(backup);

      // Browser A resolves its own key without re-publishing.
      const onA = await ensureUserE2EEKeys(uid, accountKey.publicJwk);
      assert.equal(onA.locked, false);
      assert.equal(onA.needsServerSync, false);
      assert.equal(onA.bundle?.publicJwk.x, accountKey.publicJwk.x);

      // Simulate Browser B (cleared storage): it must be locked, not silently re-keyed.
      window.localStorage.removeItem(`prizm_e2ee_keypair_v1:${uid}`);
      window.localStorage.removeItem(`prizm_e2ee_keyring_v1:${uid}`);
      const onB = await ensureUserE2EEKeys(uid, accountKey.publicJwk);
      assert.equal(onB.locked, true);
      assert.equal(onB.bundle, null);
      assert.equal(onB.needsServerSync, false);

      // Wrong password does not unlock; the right one restores the SAME account key.
      assert.equal(await unlockE2EEKeysWithPassword(uid, 'wrong password', backup), null);
      const restored = await unlockE2EEKeysWithPassword(uid, password, backup);
      assert.equal(restored?.publicJwk.x, accountKey.publicJwk.x);
      const afterUnlock = await ensureUserE2EEKeys(uid, accountKey.publicJwk);
      assert.equal(afterUnlock.locked, false);
      assert.equal(afterUnlock.bundle?.publicJwk.x, accountKey.publicJwk.x);

      // A brand-new account (no published key) still auto-provisions and publishes.
      const freshUid = `${uid}-fresh`;
      const fresh = await ensureUserE2EEKeys(freshUid, null);
      assert.equal(fresh.locked, false);
      assert.equal(fresh.needsServerSync, true);
      assert.ok(fresh.bundle?.publicJwk.x);
      window.localStorage.removeItem(`prizm_e2ee_keypair_v1:${freshUid}`);
      window.localStorage.removeItem(`prizm_e2ee_keyring_v1:${freshUid}`);

      // "Start fresh" creates a new key plus a backup that unlocks it.
      const rekeyed = await rekeyE2EEWithPassword(uid, password);
      assert.notEqual(rekeyed.bundle.publicJwk.x, accountKey.publicJwk.x);
      const rekeyRestore = await unlockE2EEKeysWithPassword(uid, password, rekeyed.e2eeKeyBackup);
      assert.equal(rekeyRestore?.publicJwk.x, rekeyed.bundle.publicJwk.x);
    } finally {
      window.localStorage.removeItem(`prizm_e2ee_keypair_v1:${uid}`);
      window.localStorage.removeItem(`prizm_e2ee_keyring_v1:${uid}`);
    }
  });

  test('Prizm AI greeting: unread on arrival, read for the visit, unread again after a 5 minute gap', () => {
    const t = 1_000_000_000;
    assert.equal(greetingUnread(null, t), true, 'first visit');
    assert.equal(greetingUnread('not json', t), true);
    const read = writeGreetingState(true, t);
    assert.equal(greetingUnread(read, t + 60_000), false, 'reload or another page a minute later');
    assert.equal(greetingUnread(read, t + GREETING_VISIT_GAP_MS), false, 'right at the gap');
    assert.equal(greetingUnread(read, t + GREETING_VISIT_GAP_MS + 1), true, 'back after the site was closed 5+ minutes');
    assert.equal(greetingUnread(writeGreetingState(false, t), t + 1000), true, 'seen but never opened');
    assert.equal(greetingSuggestions('contrast', '#8b75c9').length, 3);
    assert.ok(greetingSuggestions('explorer', '#8b75c9')[0].includes('#8B75C9'), 'colour pages use the active colour');
    assert.equal(greetingSuggestions('some-new-page', '#000000').length, 3, 'unknown pages get the general three');
  });
}
