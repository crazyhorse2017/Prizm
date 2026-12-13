import {
  PLAN_CATALOG,
  PERMANENT_OWNER_USERNAME,
  DEFAULT_ADMIN_USERNAME,
  ADMIN_PERMISSION_KEYS,
  isPaidTier,
  isRecurringTier,
  getTierGroup,
  isPermanentOwnerUsername,
  getDefaultAdminPermissions,
  resolveEffectiveTier,
  getTierEntitlements,
  canUseExportFormat,
  hasProAccess,
  hasProduct,
  planChangeProblem,

  resolveIdentityBadges,
} from '../../src/utils/plans.ts';

export function register(test: any, assert: any): void {
  test('PLAN_CATALOG exposes live Stripe IDs and discount math for Plus, Pro, Legacy, Free, and Owner', () => {
    assert.ok(PLAN_CATALOG && typeof PLAN_CATALOG === 'object');
    assert.deepEqual(Object.keys(PLAN_CATALOG), [
      'free',
      'plus_monthly',
      'plus_yearly',
      'plus_lifetime',
      'pro_monthly',
      'pro_yearly',
      'pro_lifetime',
      'premium_monthly',
      'premium_lifetime',
      'color_monthly',
      'color_yearly',
      'design_monthly',
      'design_yearly',
      'developer_monthly',
      'developer_yearly',
      'color_design_monthly',
      'color_design_yearly',
      'all_monthly',
      'all_yearly',
      'owner',
    ]);

    // Plus Monthly ($5/mo, $4 first month with 20% off coupon)
    assert.equal(PLAN_CATALOG.plus_monthly.id, 'plus_monthly');
    assert.equal(PLAN_CATALOG.plus_monthly.tierGroup, 'plus');
    assert.equal(PLAN_CATALOG.plus_monthly.stripeProductId, 'prod_VchN8fyuda4t7M');
    assert.equal(PLAN_CATALOG.plus_monthly.stripePriceId, 'price_1UbRzAPLEC1hgHe1oNmyMP2b');
    assert.equal(PLAN_CATALOG.plus_monthly.stripeCouponId, 'PRIZM_PLUS_FIRST_MONTH_20');
    assert.equal(PLAN_CATALOG.plus_monthly.priceCents, 500);
    assert.equal(PLAN_CATALOG.plus_monthly.firstMonthPriceCents, 400);
    assert.equal(PLAN_CATALOG.plus_monthly.discountPercent, 20);
    assert.equal(PLAN_CATALOG.plus_monthly.billingInterval, 'month');

    // Plus Yearly ($45/yr vs $60/yr -> 25% off, $3.75/mo effective, saves $15/yr)
    assert.equal(PLAN_CATALOG.plus_yearly.id, 'plus_yearly');
    assert.equal(PLAN_CATALOG.plus_yearly.tierGroup, 'plus');
    assert.equal(PLAN_CATALOG.plus_yearly.stripeProductId, 'prod_VchbcIrqfKw9DY');
    assert.equal(PLAN_CATALOG.plus_yearly.stripePriceId, 'price_1UbVrXPLEC1hgHe1nEYCSVPe');
    assert.equal(PLAN_CATALOG.plus_yearly.priceCents, 4500);
    assert.equal(PLAN_CATALOG.plus_yearly.effectiveMonthlyCents, 375);
    assert.equal(PLAN_CATALOG.plus_yearly.baselineAnnualCents, 6000);
    assert.equal(PLAN_CATALOG.plus_yearly.annualSavingsCents, 1500);
    assert.equal(PLAN_CATALOG.plus_yearly.discountPercent, 25);
    assert.equal(PLAN_CATALOG.plus_yearly.billingInterval, 'year');

    // Plus Lifetime ($70 one-time, 14-month break-even)
    assert.equal(PLAN_CATALOG.plus_lifetime.id, 'plus_lifetime');
    assert.equal(PLAN_CATALOG.plus_lifetime.tierGroup, 'plus');
    assert.equal(PLAN_CATALOG.plus_lifetime.stripeProductId, 'prod_VchYzj8El7NVCZ');
    assert.equal(PLAN_CATALOG.plus_lifetime.stripePriceId, 'price_1UbS9GPLEC1hgHe1N0OOU91Z');
    assert.equal(PLAN_CATALOG.plus_lifetime.priceCents, 7000);
    assert.equal(PLAN_CATALOG.plus_lifetime.breakEvenMonths, 14);
    assert.equal(PLAN_CATALOG.plus_lifetime.billingInterval, 'one_time');

    // Pro Monthly ($10/mo, $6 first month with 40% off coupon)
    assert.equal(PLAN_CATALOG.pro_monthly.id, 'pro_monthly');
    assert.equal(PLAN_CATALOG.pro_monthly.tierGroup, 'pro');
    assert.equal(PLAN_CATALOG.pro_monthly.stripeProductId, 'prod_VchZYEMGm5aFfO');
    assert.equal(PLAN_CATALOG.pro_monthly.stripePriceId, 'price_1UbS9zPLEC1hgHe15YCNL1Pm');
    assert.equal(PLAN_CATALOG.pro_monthly.stripeCouponId, 'PRIZM_PRO_FIRST_MONTH_40');
    assert.equal(PLAN_CATALOG.pro_monthly.priceCents, 1000);
    assert.equal(PLAN_CATALOG.pro_monthly.firstMonthPriceCents, 600);
    assert.equal(PLAN_CATALOG.pro_monthly.discountPercent, 40);
    assert.equal(PLAN_CATALOG.pro_monthly.billingInterval, 'month');

    // Pro Yearly ($99/yr vs $120/yr -> 17.5% off, $8.25/mo effective, saves $21/yr)
    assert.equal(PLAN_CATALOG.pro_yearly.id, 'pro_yearly');
    assert.equal(PLAN_CATALOG.pro_yearly.tierGroup, 'pro');
    assert.equal(PLAN_CATALOG.pro_yearly.stripeProductId, 'prod_Vchcv6ORfZu6Ih');
    assert.equal(PLAN_CATALOG.pro_yearly.stripePriceId, 'price_1UbSD8PLEC1hgHe1OQwHEhj8');
    assert.equal(PLAN_CATALOG.pro_yearly.priceCents, 9900);
    assert.equal(PLAN_CATALOG.pro_yearly.effectiveMonthlyCents, 825);
    assert.equal(PLAN_CATALOG.pro_yearly.baselineAnnualCents, 12000);
    assert.equal(PLAN_CATALOG.pro_yearly.annualSavingsCents, 2100);
    assert.equal(PLAN_CATALOG.pro_yearly.discountPercent, 17.5);
    assert.equal(PLAN_CATALOG.pro_yearly.billingInterval, 'year');

    // Pro Lifetime ($140 one-time, 14-month break-even)
    assert.equal(PLAN_CATALOG.pro_lifetime.id, 'pro_lifetime');
    assert.equal(PLAN_CATALOG.pro_lifetime.tierGroup, 'pro');
    assert.equal(PLAN_CATALOG.pro_lifetime.stripeProductId, 'prod_VchaJxM3A61Alr');
    assert.equal(PLAN_CATALOG.pro_lifetime.stripePriceId, 'price_1UbSBVPLEC1hgHe1tyi7Hb5p');
    assert.equal(PLAN_CATALOG.pro_lifetime.priceCents, 14000);
    assert.equal(PLAN_CATALOG.pro_lifetime.breakEvenMonths, 14);
    assert.equal(PLAN_CATALOG.pro_lifetime.billingInterval, 'one_time');
  });

  test('getTierEntitlements returns exact quotas for Free, Plus, Pro, Legacy, Owner, and unknown fallback', () => {
    const free = getTierEntitlements('free');
    assert.equal(free.tier, 'free');
    assert.equal(free.tierGroup, 'free');
    assert.equal(free.maxSavedPalettes, 10);
    assert.equal(free.maxSavedColors, 25);
    assert.equal(free.dailyAiCredits, 300);
    assert.equal(free.dailyFreeMoodUses, 3);
    assert.equal(free.unlimitedMoodUses, false);
    assert.equal(free.allowProExports, false);
    assert.equal(free.allowFullBundleExports, false);
    assert.equal(free.allowVault, false);
    assert.equal(free.unlimited, false);

    for (const plusId of ['plus_monthly', 'plus_yearly', 'plus_lifetime']) {
      const plus = getTierEntitlements(plusId);
      assert.equal(plus.tier, plusId);
      assert.equal(plus.tierGroup, 'plus');
      // Plus is grandfathered as Color + Design, so it gets the product-plan limits.
      assert.equal(plus.maxSavedPalettes, 100);
      assert.equal(plus.maxSavedColors, 250);
      assert.equal(plus.dailyAiCredits, 1500);
      assert.equal(plus.dailyFreeMoodUses, 10);
      assert.equal(plus.unlimitedMoodUses, false);
      assert.equal(plus.allowProExports, true);
      assert.equal(plus.allowFullBundleExports, false);
      assert.equal(plus.allowVault, true);
      assert.equal(plus.unlimited, false);
    }

    for (const proId of ['pro_monthly', 'pro_yearly', 'pro_lifetime']) {
      const pro = getTierEntitlements(proId);
      assert.equal(pro.tier, proId);
      assert.equal(pro.tierGroup, 'pro');
      assert.equal(pro.maxSavedPalettes, 250);
      assert.equal(pro.maxSavedColors, 1000);
      assert.equal(pro.dailyAiCredits, 3000);
      assert.equal(pro.dailyFreeMoodUses, Infinity);
      assert.equal(pro.unlimitedMoodUses, true);
      assert.equal(pro.allowProExports, true);
      assert.equal(pro.allowFullBundleExports, true);
      assert.equal(pro.allowVault, true);
      assert.equal(pro.unlimited, false);
    }

    const owner = getTierEntitlements('owner');
    assert.equal(owner.tier, 'owner');
    assert.equal(owner.tierGroup, 'owner');
    assert.equal(owner.maxSavedPalettes, Infinity);
    assert.equal(owner.maxSavedColors, Infinity);
    assert.equal(owner.dailyAiCredits, Infinity);
    assert.equal(owner.dailyFreeMoodUses, Infinity);
    assert.equal(owner.unlimitedMoodUses, true);
    assert.equal(owner.allowProExports, true);
    assert.equal(owner.allowFullBundleExports, true);
    assert.equal(owner.allowVault, true);
    assert.equal(owner.unlimited, true);

    for (const bad of [null, undefined, '', 'enterprise', 'PREMIUM_MONTHLY', '__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
      const fallback = getTierEntitlements(bad as any);
      assert.equal(fallback.tier, 'free');
      assert.equal(fallback.maxSavedPalettes, 10);
      assert.equal(fallback.maxSavedColors, 25);
    }
  });

  test('isPaidTier, isRecurringTier, and getTierGroup classify tiers accurately', () => {
    assert.equal(isPaidTier('free'), false);
    assert.equal(isPaidTier(null), false);
    assert.equal(isPaidTier('unknown'), false);
    for (const paid of ['plus_monthly', 'plus_yearly', 'plus_lifetime', 'pro_monthly', 'pro_yearly', 'pro_lifetime', 'premium_monthly', 'premium_lifetime', 'owner']) {
      assert.equal(isPaidTier(paid), true, `Expected ${paid} to be paid`);
    }

    for (const rec of ['plus_monthly', 'plus_yearly', 'pro_monthly', 'pro_yearly', 'premium_monthly']) {
      assert.equal(isRecurringTier(rec), true, `Expected ${rec} to be recurring`);
    }
    for (const nonRec of ['free', 'plus_lifetime', 'pro_lifetime', 'premium_lifetime', 'owner']) {
      assert.equal(isRecurringTier(nonRec), false, `Expected ${nonRec} not to be recurring`);
    }

    assert.equal(getTierGroup('plus_yearly'), 'plus');
    assert.equal(getTierGroup('pro_lifetime'), 'pro');
    assert.equal(getTierGroup('owner'), 'owner');
    assert.equal(getTierGroup('free'), 'free');
  });

  test('resolveEffectiveTier resolves owner overrides, expiry boundaries across all recurring plans, lifetimes, and signed-out users', () => {
    const nowIso = '2026-11-13T12:00:00.000Z';

    assert.equal(resolveEffectiveTier(null, { OWNER_EMAIL: 'owner@prizm.app' }, nowIso), 'free');
    assert.equal(resolveEffectiveTier(undefined, {}, nowIso), 'free');
    assert.equal(resolveEffectiveTier({ plan_tier: 'owner', email: 'a@b.com', username: 'user' }, {}, nowIso), 'owner');

    assert.equal(
      resolveEffectiveTier(
        { plan_tier: 'free', email: '  Owner@Prizm.App ', username: 'other' },
        { OWNER_EMAIL: ' owner@prizm.app  ' },
        nowIso
      ),
      'owner'
    );

    assert.equal(
      resolveEffectiveTier(
        { plan_tier: 'free', email: 'someone@example.com', username: '  GhostFounder ' },
        { OWNER_USERNAME: 'ghostfounder  ' },
        nowIso
      ),
      'owner'
    );

    // All recurring plans check premium_expires_at
    for (const recTier of ['plus_monthly', 'plus_yearly', 'pro_monthly', 'pro_yearly', 'premium_monthly']) {
      assert.equal(
        resolveEffectiveTier({ plan_tier: recTier, premium_expires_at: '2026-11-13T11:59:59.000Z' }, {}, nowIso),
        'free'
      );
      assert.equal(
        resolveEffectiveTier({ plan_tier: recTier, premium_expires_at: nowIso }, {}, nowIso),
        'free'
      );
      assert.equal(
        resolveEffectiveTier({ plan_tier: recTier, premium_expires_at: '2026-11-13T12:00:01.000Z' }, {}, nowIso),
        recTier
      );
      assert.equal(
        resolveEffectiveTier({ plan_tier: recTier, premium_expires_at: null }, {}, nowIso),
        recTier
      );
      assert.equal(
        resolveEffectiveTier({ plan_tier: recTier, premium_expires_at: 'not-a-date' }, {}, nowIso),
        'free'
      );
    }

    // All lifetime plans ignore premium_expires_at
    for (const lifeTier of ['plus_lifetime', 'pro_lifetime', 'premium_lifetime']) {
      assert.equal(
        resolveEffectiveTier({ plan_tier: lifeTier, premium_expires_at: '2020-01-01T00:00:00.000Z' }, {}, nowIso),
        lifeTier
      );
    }
  });

  test('canUseExportFormat enforces Free (PNG/CSS) vs Plus (+SCSS/Tailwind) vs Pro/Owner (+JSON/TXT/Bundle)', () => {
    for (const tier of ['free', 'plus_monthly', 'plus_yearly', 'plus_lifetime', 'pro_monthly', 'pro_yearly', 'pro_lifetime', 'premium_monthly', 'premium_lifetime', 'owner']) {
      assert.equal(canUseExportFormat(tier, 'png'), true);
      assert.equal(canUseExportFormat(tier, 'css'), true);
    }

    for (const plusTier of ['plus_monthly', 'plus_yearly', 'plus_lifetime']) {
      assert.equal(canUseExportFormat(plusTier, 'scss'), true);
      assert.equal(canUseExportFormat(plusTier, 'tailwind'), true);
      assert.equal(canUseExportFormat(plusTier, 'json'), false);
      assert.equal(canUseExportFormat(plusTier, 'txt'), false);
      assert.equal(canUseExportFormat(plusTier, 'bundle'), false);
    }

    const proOnlyFormats = ['scss', 'tailwind', 'json', 'txt', 'bundle', ' SCSS ', 'Tailwind', 'JSON', 'Txt', 'BUNDLE'];
    for (const fmt of proOnlyFormats) {
      assert.equal(canUseExportFormat('free', fmt), false, `Expected free to block ${fmt}`);
      for (const fullTier of ['pro_monthly', 'pro_yearly', 'pro_lifetime', 'premium_monthly', 'premium_lifetime', 'owner']) {
        assert.equal(canUseExportFormat(fullTier, fmt), true, `Expected ${fullTier} to allow ${fmt}`);
      }
    }

    assert.equal(canUseExportFormat('owner', 'unknown_fmt'), false);
    assert.equal(canUseExportFormat('free', 'wallpaper'), true);
    assert.equal(canUseExportFormat('free', 'gpl'), false);
    assert.equal(canUseExportFormat('plus_monthly', 'gpl'), true);
    assert.equal(canUseExportFormat('plus_monthly', 'swiftui'), false);
    assert.equal(canUseExportFormat('pro_monthly', 'swiftui'), true);
    assert.equal(canUseExportFormat('free', ''), false);
    assert.equal(canUseExportFormat('owner', null as any), false);
  });

  test('isPermanentOwnerUsername identifies ghostrider279 across case, whitespace, leading @, and falsy values', () => {
    assert.equal(PERMANENT_OWNER_USERNAME, 'ghostrider279');
    assert.equal(isPermanentOwnerUsername('ghostrider279'), true);
    assert.equal(isPermanentOwnerUsername('@ghostrider279'), true);
    assert.equal(isPermanentOwnerUsername('@GhostRider279'), true);
    assert.equal(isPermanentOwnerUsername('  ghostrider279 '), true);
    assert.equal(isPermanentOwnerUsername('  @ghostrider279  '), true);
    assert.equal(isPermanentOwnerUsername('  @GhostRider279  '), true);
    assert.equal(isPermanentOwnerUsername('GHOSTRIDER279'), true);
    assert.equal(isPermanentOwnerUsername('@GHOSTRIDER279'), true);

    assert.equal(isPermanentOwnerUsername('genai'), false);
    assert.equal(isPermanentOwnerUsername('ghostrider'), false);
    assert.equal(isPermanentOwnerUsername('ghostrider2790'), false);
    assert.equal(isPermanentOwnerUsername(null), false);
    assert.equal(isPermanentOwnerUsername(undefined), false);
    assert.equal(isPermanentOwnerUsername(''), false);
    assert.equal(isPermanentOwnerUsername('   '), false);
    assert.equal(isPermanentOwnerUsername('@'), false);
    assert.equal(isPermanentOwnerUsername(12345), false);
    assert.equal(isPermanentOwnerUsername({}), false);
  });

  test('resolveEffectiveTier grants permanent owner access to @ghostrider279 regardless of DB plan_tier, expiry, or empty env', () => {
    const nowIso = '2026-11-13T12:00:00.000Z';

    assert.equal(
      resolveEffectiveTier({ username: 'GhostRider279', plan_tier: 'free' }, {}, nowIso),
      'owner'
    );
    assert.equal(
      resolveEffectiveTier(
        { username: '@ghostrider279', plan_tier: 'free', premium_expires_at: '2020-01-01T00:00:00.000Z' },
        {},
        nowIso
      ),
      'owner'
    );
    assert.equal(
      resolveEffectiveTier(
        { username: '  ghostrider279  ', plan_tier: 'free', premium_expires_at: '2020-01-01T00:00:00.000Z' },
        null,
        nowIso
      ),
      'owner'
    );
    assert.equal(
      resolveEffectiveTier(
        { username: '@GhostRider279', plan_tier: 'plus_monthly', premium_expires_at: '2020-01-01T00:00:00.000Z' },
        { OWNER_USERNAME: 'someone_else' },
        nowIso
      ),
      'owner'
    );
  });

  test('owner tier entitlements provide unlimited quotas and full export access with Owner badge', () => {
    const owner = getTierEntitlements('owner');
    assert.equal(owner.tier, 'owner');
    assert.equal(owner.tierGroup, 'owner');
    assert.equal(owner.badge, 'Owner');
    assert.equal(owner.maxSavedPalettes, Infinity);
    assert.equal(owner.maxSavedColors, Infinity);
    assert.equal(owner.dailyAiCredits, Infinity);
    assert.equal(owner.dailyFreeMoodUses, Infinity);
    assert.equal(owner.unlimitedMoodUses, true);
    assert.equal(owner.allowProExports, true);
    assert.equal(owner.allowFullBundleExports, true);
    assert.equal(owner.allowVault, true);
    assert.equal(owner.unlimited, true);
    assert.equal(canUseExportFormat('owner', 'bundle'), true);
  });

  test('getDefaultAdminPermissions and ADMIN_PERMISSION_KEYS enforce exact permission maps per role', () => {
    assert.deepEqual(Array.from(ADMIN_PERMISSION_KEYS), [
      'analytics',
      'tables',
      'moderate_posts',
      'moderate_users',
      'daily_color',
      'announcements',
      'manage_badges',
      'manage_admins',
      'site_controls',
    ]);

    const ownerPerms = getDefaultAdminPermissions('owner');
    assert.deepEqual(ownerPerms, {
      analytics: true,
      tables: true,
      moderate_posts: true,
      moderate_users: true,
      daily_color: true,
      announcements: true,
      manage_badges: true,
      manage_admins: true,
      site_controls: true,
    });

    const adminPerms = getDefaultAdminPermissions('admin');
    assert.deepEqual(adminPerms, {
      analytics: true,
      tables: true,
      moderate_posts: true,
      moderate_users: true,
      daily_color: true,
      announcements: true,
      manage_badges: true,
      manage_admins: false,
      site_controls: true,
    });

    const modPerms = getDefaultAdminPermissions('moderator');
    assert.deepEqual(modPerms, {
      analytics: true,
      tables: false,
      moderate_posts: true,
      moderate_users: true,
      daily_color: true,
      announcements: false,
      manage_badges: false,
      manage_admins: false,
      site_controls: false,
    });

    // Unknown fallback returns all false
    const fallbackPerms = getDefaultAdminPermissions('unknown' as any);
    assert.deepEqual(fallbackPerms, {
      analytics: false,
      tables: false,
      moderate_posts: false,
      moderate_users: false,
      daily_color: false,
      announcements: false,
      manage_badges: false,
      manage_admins: false,
      site_controls: false,
    });
  });

  test('DEFAULT_ADMIN_USERNAME constant is exported and set to genai', () => {
    assert.equal(DEFAULT_ADMIN_USERNAME, 'genai');
  });

  test('Task 3D: Admin Unlimited Perks Parity in getTierEntitlements and canUseExportFormat', () => {
    // 1. Free tier with isAdmin: true
    const adminFree = getTierEntitlements('free', { isAdmin: true });
    assert.equal(adminFree.tier, 'free');
    assert.equal(adminFree.tierGroup, 'pro');
    assert.equal(adminFree.label, 'Admin Unlimited');
    assert.equal(adminFree.badge, 'Admin');
    assert.equal(adminFree.maxSavedPalettes, Infinity);
    assert.equal(adminFree.maxSavedColors, Infinity);
    assert.equal(adminFree.dailyAiCredits, Infinity);
    assert.equal(adminFree.dailyFreeMoodUses, Infinity);
    assert.equal(adminFree.unlimitedMoodUses, true);
    assert.equal(adminFree.allowProExports, true);
    assert.equal(adminFree.allowFullBundleExports, true);
    assert.equal(adminFree.allowVault, true);
    assert.equal(adminFree.unlimited, true);

    // 2. Paid tier with isAdmin: true preserves underlying plan tier and badge, but unlocks unlimited perks
    const adminPlus = getTierEntitlements('plus_monthly', { isAdmin: true });
    assert.equal(adminPlus.tier, 'plus_monthly');
    assert.equal(adminPlus.tierGroup, 'plus');
    assert.equal(adminPlus.label, 'Prizm Plus Monthly (Admin Unlimited)');
    assert.equal(adminPlus.badge, 'Plus');
    assert.equal(adminPlus.maxSavedPalettes, Infinity);
    assert.equal(adminPlus.maxSavedColors, Infinity);
    assert.equal(adminPlus.dailyAiCredits, Infinity);
    assert.equal(adminPlus.dailyFreeMoodUses, Infinity);
    assert.equal(adminPlus.unlimitedMoodUses, true);
    assert.equal(adminPlus.allowProExports, true);
    assert.equal(adminPlus.allowFullBundleExports, true);
    assert.equal(adminPlus.allowVault, true);
    assert.equal(adminPlus.unlimited, true);

    // 3. Owner tier with isAdmin: true remains cleanly owner tier
    const adminOwner = getTierEntitlements('owner', { isAdmin: true });
    assert.equal(adminOwner.tier, 'owner');
    assert.equal(adminOwner.tierGroup, 'owner');
    assert.equal(adminOwner.label, 'Owner');
    assert.equal(adminOwner.badge, 'Owner');
    assert.equal(adminOwner.unlimited, true);

    // 4. Non-admin or isAdmin: false retains standard free tier
    const standardFree = getTierEntitlements('free', { isAdmin: false });
    assert.equal(standardFree.tier, 'free');
    assert.equal(standardFree.tierGroup, 'free');
    assert.equal(standardFree.label, 'Free');
    assert.equal(standardFree.badge, 'Free');
    assert.equal(standardFree.unlimited, false);
    assert.equal(standardFree.maxSavedPalettes, 10);
    assert.equal(standardFree.maxSavedColors, 25);

    // 5. canUseExportFormat unlocks all formats for free admin
    const proFormats = ['scss', 'tailwind', 'json', 'txt', 'bundle'];
    for (const fmt of proFormats) {
      assert.equal(
        canUseExportFormat('free', fmt, { isAdmin: true }),
        true,
        `Expected free admin to unlock format ${fmt}`
      );
      assert.equal(
        canUseExportFormat('free', fmt),
        false,
        `Expected standard free to block format ${fmt}`
      );
      assert.equal(
        canUseExportFormat('free', fmt, { isAdmin: false }),
        false,
        `Expected free with isAdmin: false to block format ${fmt}`
      );
    }

    // Basic formats remain available to all
    assert.equal(canUseExportFormat('free', 'png', { isAdmin: true }), true);
    assert.equal(canUseExportFormat('free', 'css', { isAdmin: true }), true);
  });

  test('Task 3: allowDeveloperPortal, hasProAccess, Pro descriptions, and Moderator Free Pro entitlements', () => {
    assert.equal(PLAN_CATALOG.free.allowDeveloperPortal, false);
    assert.equal(PLAN_CATALOG.plus_monthly.allowDeveloperPortal, false);
    assert.equal(PLAN_CATALOG.plus_yearly.allowDeveloperPortal, false);
    assert.equal(PLAN_CATALOG.plus_lifetime.allowDeveloperPortal, false);
    assert.equal(PLAN_CATALOG.pro_monthly.allowDeveloperPortal, true);
    assert.equal(PLAN_CATALOG.pro_yearly.allowDeveloperPortal, true);
    assert.equal(PLAN_CATALOG.pro_lifetime.allowDeveloperPortal, true);
    assert.equal(PLAN_CATALOG.premium_monthly.allowDeveloperPortal, true);
    assert.equal(PLAN_CATALOG.premium_lifetime.allowDeveloperPortal, true);
    assert.equal(PLAN_CATALOG.owner.allowDeveloperPortal, true);

    for (const proId of ['pro_monthly', 'pro_yearly', 'pro_lifetime'] as const) {
      assert.ok(
        PLAN_CATALOG[proId].description.includes('Developer Tools'),
        `Expected ${proId} description to mention Developer Tools`
      );
    }

    assert.equal(hasProAccess(null), false);
    assert.equal(hasProAccess(undefined), false);
    assert.equal(hasProAccess(getTierEntitlements('free')), false);
    assert.equal(hasProAccess(getTierEntitlements('plus_monthly')), false);
    assert.equal(hasProAccess(getTierEntitlements('plus_yearly')), false);
    assert.equal(hasProAccess(getTierEntitlements('plus_lifetime')), false);

    assert.equal(hasProAccess(getTierEntitlements('pro_monthly')), true);
    assert.equal(hasProAccess(getTierEntitlements('pro_yearly')), true);
    assert.equal(hasProAccess(getTierEntitlements('pro_lifetime')), true);
    assert.equal(hasProAccess(getTierEntitlements('premium_monthly')), true);
    assert.equal(hasProAccess(getTierEntitlements('premium_lifetime')), true);
    assert.equal(hasProAccess(getTierEntitlements('owner')), true);
    assert.equal(hasProAccess(getTierEntitlements('free', { isAdmin: true })), true);
    assert.equal(hasProAccess(getTierEntitlements('free', { adminRole: 'admin' })), true);

    const modFree = getTierEntitlements('free', { isAdmin: false, adminRole: 'moderator' });
    assert.equal(modFree.tier, 'free');
    assert.equal(modFree.tierGroup, 'pro');
    assert.equal(modFree.label, 'Moderator Pro');
    assert.equal(modFree.badge, 'Pro');
    assert.equal(modFree.maxSavedPalettes, 250);
    assert.equal(modFree.maxSavedColors, 1000);
    assert.equal(modFree.dailyAiCredits, 3000);
    assert.equal(modFree.dailyFreeMoodUses, Infinity);
    assert.equal(modFree.unlimitedMoodUses, true);
    assert.equal(modFree.allowProExports, true);
    assert.equal(modFree.allowFullBundleExports, true);
    assert.equal(modFree.allowVault, true);
    assert.equal(modFree.allowDeveloperPortal, true);
    assert.equal(modFree.unlimited, false);
    assert.equal(hasProAccess(modFree), true);

    const modPlus = getTierEntitlements('plus_monthly', { isAdmin: false, adminRole: 'moderator' });
    assert.equal(modPlus.tier, 'plus_monthly');
    assert.equal(modPlus.tierGroup, 'pro');
    assert.equal(modPlus.label, 'Prizm Plus Monthly (Moderator Pro)');
    assert.equal(modPlus.badge, 'Plus');
    assert.equal(modPlus.maxSavedPalettes, 250);
    assert.equal(modPlus.maxSavedColors, 1000);
    assert.equal(modPlus.dailyAiCredits, 3000);
    assert.equal(modPlus.unlimitedMoodUses, true);
    assert.equal(modPlus.allowProExports, true);
    assert.equal(modPlus.allowFullBundleExports, true);
    assert.equal(modPlus.allowVault, true);
    assert.equal(modPlus.allowDeveloperPortal, true);
    assert.equal(modPlus.unlimited, false);
    assert.equal(hasProAccess(modPlus), true);

    assert.equal(canUseExportFormat('free', 'bundle', { adminRole: 'moderator' }), true);
    assert.equal(canUseExportFormat('free', 'tailwind', { adminRole: 'moderator' }), true);
    assert.equal(canUseExportFormat('plus_monthly', 'json', { adminRole: 'moderator' }), true);

    const roleAdmin = getTierEntitlements('free', { adminRole: 'admin' });
    assert.equal(roleAdmin.label, 'Admin Unlimited');
    assert.equal(roleAdmin.badge, 'Admin');
    assert.equal(roleAdmin.unlimited, true);
    assert.equal(roleAdmin.allowDeveloperPortal, true);

    const roleOwner = getTierEntitlements('free', { adminRole: 'owner' });
    assert.equal(roleOwner.tier, 'owner');
    assert.equal(roleOwner.tierGroup, 'owner');
    assert.equal(roleOwner.label, 'Owner');
    assert.equal(roleOwner.badge, 'Owner');
    assert.equal(roleOwner.unlimited, true);
    assert.equal(roleOwner.allowDeveloperPortal, true);
  });

  test('resolveIdentityBadges resolves Owner, Admin, Maggie Rose, Moderator + Pro Crown, Plus, Pro, and Free hierarchy', () => {
    const ownerBadges = resolveIdentityBadges({
      username: 'ghostrider279',
      isOwner: true,
      planTier: 'owner',
      badge: 'Owner',
      customBadge: 'maggie_rose',
    });
    assert.deepEqual(ownerBadges, {
      crest: 'owner',
      crestLabel: 'Owner',
      showCrown: false,
      crownLabel: null,
    });

    const fullAdminBadges = resolveIdentityBadges({
      username: 'genai',
      isAdmin: true,
      adminAccess: { role: 'admin' },
      planTier: 'free',
      badge: 'Admin',
    });
    assert.deepEqual(fullAdminBadges, {
      crest: 'admin',
      crestLabel: 'Admin',
      showCrown: false,
      crownLabel: null,
    });

    const maggieBadges = resolveIdentityBadges({
      username: 'maggie',
      isAdmin: true,
      adminAccess: { role: 'admin' },
      customBadge: 'maggie_rose',
      customBadgeLabel: 'Maggie',
    });
    assert.deepEqual(maggieBadges, {
      crest: 'maggie_rose',
      crestLabel: 'Maggie',
      showCrown: false,
      crownLabel: null,
    });

    const maggieCustomLabel = resolveIdentityBadges({
      username: 'maggie_alt',
      isModerator: true,
      customBadge: 'maggie_rose',
      customBadgeLabel: 'Co-Creator',
      planTier: 'pro_monthly',
    });
    assert.deepEqual(maggieCustomLabel, {
      crest: 'maggie_rose',
      crestLabel: 'Co-Creator',
      showCrown: false,
      crownLabel: null,
    });

    const moderatorBadges = resolveIdentityBadges({
      username: 'helper_mod',
      isModerator: true,
      adminAccess: { role: 'moderator' },
      planTier: 'free',
      isPro: true,
      badge: 'Pro',
    });
    assert.deepEqual(moderatorBadges, {
      crest: 'moderator',
      crestLabel: 'Moderator',
      showCrown: true,
      crownLabel: 'Pro',
    });

    const moderatorRawRole = resolveIdentityBadges({
      username: 'helper_mod_row',
      admin_role: 'moderator',
      plan_tier: 'free',
    });
    assert.deepEqual(moderatorRawRole, {
      crest: 'moderator',
      crestLabel: 'Moderator',
      showCrown: true,
      crownLabel: 'Pro',
    });

    const moderatorNoCrown = resolveIdentityBadges(
      {
        username: 'helper_mod',
        adminAccess: { role: 'moderator' },
        planTier: 'free',
      },
      { showCrown: false }
    );
    assert.deepEqual(moderatorNoCrown, {
      crest: 'moderator',
      crestLabel: 'Moderator',
      showCrown: false,
      crownLabel: null,
    });

    const paidPlusBadges = resolveIdentityBadges({
      username: 'plus_user',
      planTier: 'plus_monthly',
      isPro: true,
      badge: 'Plus',
    });
    assert.deepEqual(paidPlusBadges, {
      crest: null,
      crestLabel: null,
      showCrown: true,
      crownLabel: 'Plus',
    });

    const paidPlusAuthorBadges = resolveIdentityBadges({
      username: 'plus_author',
      isPro: true,
      badge: 'Plus',
    });
    assert.deepEqual(paidPlusAuthorBadges, {
      crest: null,
      crestLabel: null,
      showCrown: true,
      crownLabel: 'Plus',
    });

    const paidProBadges = resolveIdentityBadges({
      username: 'pro_user',
      planTier: 'pro_yearly',
      isPro: true,
      badge: 'Pro',
    });
    assert.deepEqual(paidProBadges, {
      crest: null,
      crestLabel: null,
      showCrown: true,
      crownLabel: 'Pro',
    });

    const freeBadges = resolveIdentityBadges({
      username: 'free_user',
      planTier: 'free',
      isPro: false,
      badge: null,
    });
    assert.deepEqual(freeBadges, {
      crest: null,
      crestLabel: null,
      showCrown: false,
      crownLabel: null,
    });

    assert.deepEqual(resolveIdentityBadges(null), {
      crest: null,
      crestLabel: null,
      showCrown: false,
      crownLabel: null,
    });
  });

  test('Product plans: limits, product gates, legacy mapping, lifetime kept under a subscription, plan switches', () => {
    const color = getTierEntitlements('color_monthly');
    assert.deepEqual(color.products, { color: true, design: false, developer: false });
    assert.equal(color.maxSavedPalettes, 100);
    assert.equal(color.maxSavedColors, 250);
    assert.equal(color.dailyAiCredits, 1500);
    assert.equal(color.dailyFreeMoodUses, 3);
    assert.equal(color.unlimitedMoodUses, false);
    assert.equal(hasProAccess(color), false);

    const all = getTierEntitlements('all_yearly');
    assert.equal(all.maxSavedPalettes, 250);
    assert.equal(all.maxSavedColors, 1000);
    assert.equal(all.dailyAiCredits, 3000);
    assert.equal(all.unlimitedMoodUses, true);
    assert.equal(hasProAccess(all), true);

    assert.equal(PLAN_CATALOG.color_monthly.priceCents, 499);
    assert.equal(PLAN_CATALOG.design_yearly.priceCents, 7999);
    assert.equal(PLAN_CATALOG.developer_monthly.priceCents, 1399);
    assert.equal(PLAN_CATALOG.all_monthly.priceCents, 1899);
    assert.equal(PLAN_CATALOG.all_yearly.priceCents, 18999);
    assert.equal(PLAN_CATALOG.all_monthly.stripePriceId, null);

    // Each format needs the product it belongs to.
    assert.equal(canUseExportFormat('free', 'png'), true);
    assert.equal(canUseExportFormat('free', 'ase'), false);
    assert.equal(canUseExportFormat('design_monthly', 'ase'), true);
    assert.equal(canUseExportFormat('design_monthly', 'tailwind'), false);
    assert.equal(canUseExportFormat('developer_monthly', 'tailwind'), true);
    assert.equal(canUseExportFormat('developer_monthly', 'bundle'), true);
    assert.equal(canUseExportFormat('developer_monthly', 'procreate'), false);
    assert.equal(canUseExportFormat('color_monthly', 'ase'), false);
    assert.equal(canUseExportFormat('all_monthly', 'procreate'), true);
    assert.equal(canUseExportFormat('all_monthly', 'not-a-format'), false);

    // Plus keeps the code formats it was sold with, but not token JSON or the bundle.
    assert.equal(canUseExportFormat('plus_monthly', 'ase'), true);
    assert.equal(canUseExportFormat('plus_monthly', 'scss'), true);
    assert.equal(canUseExportFormat('plus_monthly', 'json'), false);
    assert.equal(canUseExportFormat('plus_lifetime', 'bundle'), false);
    assert.equal(hasProduct(getTierEntitlements('plus_yearly'), 'design'), true);
    assert.equal(hasProduct(getTierEntitlements('plus_yearly'), 'developer'), false);
    assert.equal(hasProAccess(getTierEntitlements('pro_lifetime')), true);

    // Moderators and staff hold every product.
    assert.deepEqual(getTierEntitlements('free', { adminRole: 'moderator' }).products, { color: true, design: true, developer: true });
    assert.equal(hasProduct(getTierEntitlements('free', { adminRole: 'admin' }), 'design'), true);

    // A lifetime plan bought before a subscription still counts underneath it, and comes back when the subscription lapses.
    const stacked = getTierEntitlements('developer_monthly', { lifetimeTier: 'plus_lifetime' });
    assert.deepEqual(stacked.products, { color: true, design: true, developer: true });
    assert.equal(canUseExportFormat('developer_monthly', 'ase', { lifetimeTier: 'plus_lifetime' }), true);
    const lapsed = {
      plan_tier: 'developer_monthly',
      premium_expires_at: '2020-01-01T00:00:00.000Z',
      preferences_json: JSON.stringify({ _billing: { lifetimeTier: 'plus_lifetime' } }),
    };
    assert.equal(resolveEffectiveTier(lapsed, {}, '2026-12-13T00:00:00.000Z'), 'plus_lifetime');
    assert.equal(resolveEffectiveTier({ ...lapsed, preferences_json: '{}' }, {}, '2026-12-13T00:00:00.000Z'), 'free');

    // One subscription per account: a switch may not drop a product the current plan has.
    assert.equal(planChangeProblem('free', 'design_monthly'), null);
    assert.equal(planChangeProblem('color_monthly', 'all_monthly'), null);
    assert.equal(planChangeProblem('color_monthly', 'color_design_monthly'), null);
    assert.equal(planChangeProblem('color_monthly', 'color_yearly'), null);
    assert.match(planChangeProblem('color_monthly', 'design_monthly') || '', /remove Color/);
    assert.match(planChangeProblem('pro_monthly', 'developer_monthly') || '', /remove Color and Design/);
    assert.equal(planChangeProblem('plus_monthly', 'color_design_yearly'), null);
    assert.equal(planChangeProblem('all_monthly', 'all_monthly') !== null, true);
    assert.equal(planChangeProblem('free', 'plus_monthly') !== null, true);
    assert.match(planChangeProblem('pro_lifetime', 'all_monthly') || '', /lifetime purchase already includes/);
    assert.equal(planChangeProblem('plus_lifetime', 'developer_monthly'), null);
    assert.equal(planChangeProblem('developer_monthly', 'color_monthly', 'pro_lifetime') !== null, true);
  });
}
