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
} from '../../src/utils/siteStateHelpers.ts';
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
} from '../../src/utils/badgeIcons.ts';
import { normalizeHex } from '../../src/utils/colorMath.ts';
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

  test('ANNOUNCEMENT_STYLE_PRESETS contains 4 curated presets with valid hex strings and all 4 layouts', () => {
    assert.equal(ANNOUNCEMENT_STYLE_PRESETS.length, 4);
    assert.deepEqual(
      ANNOUNCEMENT_STYLE_PRESETS.map((p) => p.name),
      ['Editorial Violet', 'Oceanic Glass', 'Ember Alert', 'Mono Slate']
    );
    assert.deepEqual(
      ANNOUNCEMENT_STYLE_PRESETS.map((p) => p.style.layout),
      ['hero_banner', 'accent_card', 'alert_strip', 'changelog']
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
    assert.equal(CONSTRUCTION_ROUTE_OPTIONS.length, 21);
  });

  test('DEFAULT_SITE_SETTINGS defaults to Orchid Purple (#8B75C9) and dark mode', () => {
    assert.equal(DEFAULT_ACTIVE_COLOR, '#8B75C9');
    assert.deepEqual(DEFAULT_ACTIVE_PALETTE, ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68']);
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
        [PRESET_BADGE_IDS.MAGGIE_SHARK, 10],
        [PRESET_BADGE_IDS.OWNER, 20],
        [PRESET_BADGE_IDS.ADMIN, 30],
        [PRESET_BADGE_IDS.MODERATOR, 40],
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
}
