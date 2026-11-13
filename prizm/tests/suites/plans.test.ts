import {
  PLAN_CATALOG,
  resolveEffectiveTier,
  getTierEntitlements,
  canUseExportFormat,
} from '../../src/utils/plans.ts';

export function register(test: any, assert: any): void {
  test('PLAN_CATALOG exposes pricing metadata for free, premium_monthly, premium_lifetime, and owner', () => {
    assert.ok(PLAN_CATALOG && typeof PLAN_CATALOG === 'object');
    assert.deepEqual(Object.keys(PLAN_CATALOG), ['free', 'premium_monthly', 'premium_lifetime', 'owner']);

    assert.equal(PLAN_CATALOG.free.id, 'free');
    assert.equal(PLAN_CATALOG.free.priceCents, 0);
    assert.equal(PLAN_CATALOG.free.firstMonthPriceCents, 0);

    assert.equal(PLAN_CATALOG.premium_monthly.id, 'premium_monthly');
    assert.equal(PLAN_CATALOG.premium_monthly.priceCents, 500);
    assert.equal(PLAN_CATALOG.premium_monthly.firstMonthPriceCents, 400);
    assert.equal(PLAN_CATALOG.premium_monthly.billingInterval, 'month');
    assert.ok(PLAN_CATALOG.premium_monthly.label);
    assert.ok(PLAN_CATALOG.premium_monthly.badge);
    assert.ok(PLAN_CATALOG.premium_monthly.description);

    assert.equal(PLAN_CATALOG.premium_lifetime.id, 'premium_lifetime');
    assert.equal(PLAN_CATALOG.premium_lifetime.priceCents, 4000);
    assert.equal(PLAN_CATALOG.premium_lifetime.firstMonthPriceCents, 4000);
    assert.equal(PLAN_CATALOG.premium_lifetime.billingInterval, 'one_time');
    assert.ok(PLAN_CATALOG.premium_lifetime.label);
    assert.ok(PLAN_CATALOG.premium_lifetime.badge);
    assert.ok(PLAN_CATALOG.premium_lifetime.description);

    assert.equal(PLAN_CATALOG.owner.id, 'owner');
    assert.equal(PLAN_CATALOG.owner.priceCents, 0);
    assert.equal(PLAN_CATALOG.owner.firstMonthPriceCents, 0);
  });

  test('getTierEntitlements returns exact quotas for free, premium_monthly, premium_lifetime, owner, and unknown fallback', () => {
    const free = getTierEntitlements('free');
    assert.equal(free.tier, 'free');
    assert.equal(free.maxSavedPalettes, 3);
    assert.equal(free.maxSavedColors, 7);
    assert.equal(free.dailyAiCredits, 300);
    assert.equal(free.dailyFreeMoodUses, 3);
    assert.equal(free.unlimitedMoodUses, false);
    assert.equal(free.allowProExports, false);
    assert.equal(free.allowVault, false);
    assert.equal(free.unlimited, false);

    for (const tierId of ['premium_monthly', 'premium_lifetime']) {
      const prem = getTierEntitlements(tierId);
      assert.equal(prem.tier, tierId);
      assert.equal(prem.maxSavedPalettes, 15);
      assert.equal(prem.maxSavedColors, 50);
      assert.equal(prem.dailyAiCredits, 1000);
      assert.equal(prem.dailyFreeMoodUses, Infinity);
      assert.equal(prem.unlimitedMoodUses, true);
      assert.equal(prem.allowProExports, true);
      assert.equal(prem.allowVault, true);
      assert.equal(prem.unlimited, false);
    }

    const owner = getTierEntitlements('owner');
    assert.equal(owner.tier, 'owner');
    assert.equal(owner.maxSavedPalettes, Infinity);
    assert.equal(owner.maxSavedColors, Infinity);
    assert.equal(owner.dailyAiCredits, Infinity);
    assert.equal(owner.dailyFreeMoodUses, Infinity);
    assert.equal(owner.unlimitedMoodUses, true);
    assert.equal(owner.allowProExports, true);
    assert.equal(owner.allowVault, true);
    assert.equal(owner.unlimited, true);

    for (const bad of [null, undefined, '', 'enterprise', 'PREMIUM_MONTHLY', '__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
      const fallback = getTierEntitlements(bad);
      assert.equal(fallback.tier, 'free');
      assert.equal(fallback.maxSavedPalettes, 3);
      assert.equal(fallback.maxSavedColors, 7);
      assert.equal(fallback.dailyAiCredits, 300);
      assert.equal(fallback.dailyFreeMoodUses, 3);
      assert.equal(fallback.unlimitedMoodUses, false);
      assert.equal(fallback.allowProExports, false);
      assert.equal(fallback.allowVault, false);
      assert.equal(fallback.unlimited, false);
    }
  });

  test('resolveEffectiveTier resolves owner overrides, expiry boundaries, lifetime, and signed-out users', () => {
    const nowIso = '2026-11-13T12:00:00.000Z';

    // Signed out
    assert.equal(resolveEffectiveTier(null, { OWNER_EMAIL: 'owner@prizm.app' }, nowIso), 'free');
    assert.equal(resolveEffectiveTier(undefined, {}, nowIso), 'free');

    // Explicit owner tier
    assert.equal(resolveEffectiveTier({ plan_tier: 'owner', email: 'a@b.com', username: 'user' }, {}, nowIso), 'owner');

    // OWNER_EMAIL case-insensitive & trimmed
    assert.equal(
      resolveEffectiveTier(
        { plan_tier: 'free', email: '  Owner@Prizm.App ', username: 'other' },
        { OWNER_EMAIL: ' owner@prizm.app  ' },
        nowIso
      ),
      'owner'
    );

    // OWNER_USERNAME case-insensitive & trimmed
    assert.equal(
      resolveEffectiveTier(
        { plan_tier: 'free', email: 'someone@example.com', username: '  GhostFounder ' },
        { OWNER_USERNAME: 'ghostfounder  ' },
        nowIso
      ),
      'owner'
    );

    // Empty/whitespace/undefined env vars must NOT match empty/missing user fields
    assert.equal(
      resolveEffectiveTier(
        { plan_tier: 'free', email: '', username: '' },
        { OWNER_EMAIL: '   ', OWNER_USERNAME: '' },
        nowIso
      ),
      'free'
    );
    assert.equal(
      resolveEffectiveTier(
        { plan_tier: 'free', email: null, username: undefined },
        { OWNER_EMAIL: undefined, OWNER_USERNAME: '   ' },
        nowIso
      ),
      'free'
    );

    // premium_monthly expiry boundary
    assert.equal(
      resolveEffectiveTier(
        { plan_tier: 'premium_monthly', premium_expires_at: '2026-11-13T11:59:59.000Z' },
        {},
        nowIso
      ),
      'free'
    );
    assert.equal(
      resolveEffectiveTier(
        { plan_tier: 'premium_monthly', premium_expires_at: nowIso },
        {},
        nowIso
      ),
      'free'
    );
    assert.equal(
      resolveEffectiveTier(
        { plan_tier: 'premium_monthly', premium_expires_at: '2026-11-13T12:00:01.000Z' },
        {},
        nowIso
      ),
      'premium_monthly'
    );
    assert.equal(
      resolveEffectiveTier(
        { plan_tier: 'premium_monthly', premium_expires_at: null },
        {},
        nowIso
      ),
      'premium_monthly'
    );

    // premium_lifetime ignores premium_expires_at
    assert.equal(
      resolveEffectiveTier(
        { plan_tier: 'premium_lifetime', premium_expires_at: '2020-01-01T00:00:00.000Z' },
        {},
        nowIso
      ),
      'premium_lifetime'
    );

    // Malformed / unparseable premium_expires_at on premium_monthly must fail closed to 'free'
    for (const badExpiry of ['not-a-date', 'invalid', '2026-99-99', {}]) {
      assert.equal(
        resolveEffectiveTier(
          { plan_tier: 'premium_monthly', premium_expires_at: badExpiry },
          {},
          nowIso
        ),
        'free',
        `Expected malformed expiry ${JSON.stringify(badExpiry)} to fail closed`
      );
    }

    // Invalid or null nowIso with an expired past timestamp must revert to 'free'
    for (const badNow of [null, 'not-a-date']) {
      assert.equal(
        resolveEffectiveTier(
          { plan_tier: 'premium_monthly', premium_expires_at: '2020-01-01T00:00:00.000Z' },
          {},
          badNow
        ),
        'free',
        `Expected past expiry with nowIso=${JSON.stringify(badNow)} to revert to free`
      );
    }

    // Edge cases: Object.prototype plan_tier keys, env = null, non-object userRow, and OWNER_EMAIL overriding expired premium_monthly
    for (const protoKey of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
      assert.equal(resolveEffectiveTier({ plan_tier: protoKey }, {}, nowIso), 'free');
    }
    assert.equal(resolveEffectiveTier({ plan_tier: 'premium_monthly', premium_expires_at: null }, null, nowIso), 'premium_monthly');
    for (const nonObj of ['free', 123, true, []]) {
      assert.equal(resolveEffectiveTier(nonObj, { OWNER_EMAIL: 'owner@prizm.app' }, nowIso), 'free');
    }
    assert.equal(
      resolveEffectiveTier(
        {
          plan_tier: 'premium_monthly',
          email: 'owner@prizm.app',
          premium_expires_at: '2020-01-01T00:00:00.000Z',
        },
        { OWNER_EMAIL: 'owner@prizm.app' },
        nowIso
      ),
      'owner'
    );
  });

  test('canUseExportFormat enforces free vs pro export formats case-insensitively', () => {
    for (const tier of ['free', 'premium_monthly', 'premium_lifetime', 'owner']) {
      assert.equal(canUseExportFormat(tier, 'png'), true);
      assert.equal(canUseExportFormat(tier, 'css'), true);
      assert.equal(canUseExportFormat(tier, ' PNG '), true);
      assert.equal(canUseExportFormat(tier, 'Css'), true);
    }

    const proFormats = ['scss', 'tailwind', 'json', 'txt', 'bundle', ' SCSS ', 'Tailwind', 'JSON', 'Txt', 'BUNDLE'];
    for (const fmt of proFormats) {
      assert.equal(canUseExportFormat('free', fmt), false, `Expected free to block ${fmt}`);
      assert.equal(canUseExportFormat('premium_monthly', fmt), true, `Expected premium_monthly to allow ${fmt}`);
      assert.equal(canUseExportFormat('premium_lifetime', fmt), true, `Expected premium_lifetime to allow ${fmt}`);
      assert.equal(canUseExportFormat('owner', fmt), true, `Expected owner to allow ${fmt}`);
    }

    assert.equal(canUseExportFormat('owner', 'unknown_fmt'), false);
    assert.equal(canUseExportFormat('free', ''), false);
    assert.equal(canUseExportFormat('owner', null), false);

    for (const protoKey of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
      assert.equal(canUseExportFormat(protoKey, 'scss'), false);
      assert.equal(canUseExportFormat(protoKey, 'png'), true);
      assert.equal(canUseExportFormat('owner', protoKey), false);
    }
    for (const nonStr of [123, {}, ['png']]) {
      assert.equal(canUseExportFormat('owner', nonStr), false);
    }
  });
}
