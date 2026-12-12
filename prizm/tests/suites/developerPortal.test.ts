import { handleApiRequest } from '../../src/worker/router.ts';
import { sha256Hex } from '../../src/worker/auth.ts';
import { apiClient } from '../../src/utils/apiClient.ts';
import { createMockD1 } from './workerApi.test.ts';
import {
  DEFAULT_STYLESHEET_FILES,
  DEFAULT_WEB_FILES,
  buildSandboxSrcDoc,
  buildStylesheetPreviewHtml,
  mergeLatestDraft,
  normalizeDraftFiles,
} from '../../src/pages/developer-portal/defaultIdeTemplates.ts';
import type { PortalCatalogItemSummary, PortalIdeDraft } from '../../src/types/prizm.ts';
import { IDE_LANGUAGES } from '../../src/data/ideLanguages.ts';
import { EXTRA_LANGUAGE_IDS } from '../../src/pages/developer-portal/monacoExtraLanguages.ts';
import { PORTAL_CATALOG_ITEMS } from '../../src/worker/portalCatalog.ts';
import {
  MARKETPLACE_CATEGORIES,
  MARKETPLACE_LIVE_ITEM_IDS,
  MARKETPLACE_PRODUCTS,
} from '../../src/data/marketplaceCatalog.ts';

const EXPECTED_CATALOG_IDS = [
  'prizm-swatch-studio',
  'prizm-color-wheel-widget',
  'prizm-gradient-css-card',
  'prizm-wcag-contrast-matrix',
  'prizm-saas-landing-template',
  'prizm-docs-portal-template',
  'prizm-react-hooks-pack',
  'prizm-css-vars-engine',
  'prizm-tailwind-v4-plugin',
  'prizm-w3c-token-exporter',
  'prizm-cvd-filter-lib',
  'prizm-token-sync-cli',
  'prizm-a11y-audit-cli',
  'prizm-badge-system-kit',
  'prizm-theme-toggle',
  'prizm-image-palette-extractor',
  'universal-color-conversion-functions',
  'color-difference-calculator',
  'palette-generation-algorithm',
  'wcag-contrast-calculation-utility',
  'css-token-parser',
  'responsive-breakpoint-manager',
  'clipboard-management-utility',
  'debounce-throttle-toolkit',
  'local-storage-state-manager',
  'bezier-curve-utility',
  'svg-optimization-utility',
  'image-metadata-extractor',
  'css-animation-presets',
  'prizm-init-cli',
  'theme-generator-cli',
  'svg-optimizer-cli',
  'palette-extractor-cli',
  'design-token-validator-cli',
  'css-analyzer-cli',
  'design-token-diff-cli',
  'prizm-export-cli',
  'dependency-audit-cli',
  'image-batch-converter-cli',
  'css-prefix-compatibility-cli',
  'component-generator-cli',
  'accessibility-audit-cli',
  'advanced-color-picker',
  'typography-scale-generator',
  'spacing-sizing-system',
  'notification-toast-system',
  'advanced-data-table',
  'modal-dialog-system',
  'dropdown-command-menu',
  'skeleton-loading-components',
  'responsive-navigation-system',
  'multi-step-form-wizard',
  'tooltip-popover-system',
  'interactive-chart-components',
  'drag-and-drop-file-uploader',
  'color-coded-calendar-date-picker',
  'interactive-svg-icon-system',
  'saas-dashboard-starter',
  'developer-portfolio-website',
  'e-commerce-storefront',
  'technical-documentation-portal',
  'startup-landing-page',
  'admin-panel-starter',
  'personal-blog-publishing-platform',
  'agency-website-starter',
  'project-management-dashboard',
  'authentication-user-portal',
  'creative-studio-portfolio',
  'analytics-reporting-portal',
  'react-vite-application-starter',
  'next-js-full-stack-starter',
  'tailwind-css-design-starter',
];

const RUNNABLE_IDS = new Set([
  'prizm-swatch-studio',
  'prizm-color-wheel-widget',
  'prizm-gradient-css-card',
  'prizm-wcag-contrast-matrix',
  'prizm-saas-landing-template',
  'prizm-docs-portal-template',
  'prizm-badge-system-kit',
  'prizm-theme-toggle',
  'prizm-image-palette-extractor',
  'advanced-color-picker',
  'typography-scale-generator',
  'spacing-sizing-system',
  'notification-toast-system',
  'advanced-data-table',
  'modal-dialog-system',
  'dropdown-command-menu',
  'skeleton-loading-components',
  'responsive-navigation-system',
  'multi-step-form-wizard',
  'tooltip-popover-system',
  'interactive-chart-components',
  'drag-and-drop-file-uploader',
  'color-coded-calendar-date-picker',
  'interactive-svg-icon-system',
  'saas-dashboard-starter',
  'developer-portfolio-website',
  'e-commerce-storefront',
  'technical-documentation-portal',
  'startup-landing-page',
  'admin-panel-starter',
  'personal-blog-publishing-platform',
  'agency-website-starter',
  'project-management-dashboard',
  'authentication-user-portal',
  'creative-studio-portfolio',
  'analytics-reporting-portal',
]);

function makeEnv(overrides: Record<string, any> = {}) {
  return {
    DB: createMockD1(),
    SESSION_SECRET: 'portal-test-session-secret',
    STRIPE_WEBHOOK_SECRET: 'whsec_portal_test_secret',
    ...overrides,
  };
}

async function apiJson(
  env: any,
  path: string,
  options: {
    method?: string;
    cookie?: string;
    body?: any;
    rawBody?: string;
    headers?: Record<string, string>;
    origin?: string;
  } = {}
) {
  const origin = options.origin || 'http://localhost';
  const method = options.method || 'GET';
  const headers: Record<string, string> = { ...(options.headers || {}) };
  if (options.cookie) {
    headers['Authorization'] = options.cookie;
  }
  let body: string | undefined = undefined;
  if (options.rawBody !== undefined) {
    body = options.rawBody;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
    body = JSON.stringify(options.body);
  }
  const req = new Request(`${origin}${path}`, { method, headers, body });
  const res = await handleApiRequest(req, env);
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { res, status: res.status, json, text };
}

async function createUserSession(
  env: any,
  opts: {
    username: string;
    email?: string;
    planTier?: string;
    premiumExpiresAt?: string | null;
    adminRole?: 'owner' | 'admin' | 'moderator' | null;
  }
) {
  const signup = await apiJson(env, '/api/auth/register', {
    method: 'POST',
    body: {
      username: opts.username,
      displayName: opts.username,
      email: opts.email || `${opts.username}@prizm.test`,
      password: 'StrongPassword!123',
    },
  });
  if (signup.status !== 200 && signup.status !== 201) {
    throw new Error(`Signup failed for ${opts.username}: ${signup.status} ${signup.text}`);
  }
  const userId = signup.json?.user?.id;
  const userRow = env.DB._store.users.find((u: any) => u.id === userId);
  if (!userRow) {
    throw new Error(`Created user row missing for ${opts.username}`);
  }
  const rawToken = `v8_portal_${opts.username}_${Date.now()}`;
  const tokenHash = await sha256Hex(rawToken + (env.SESSION_SECRET || 'dev-insecure-fallback'));
  const baseMs = Math.max(
    Date.now(),
    env.__PRIZM_TEST_NOW_ISO ? Date.parse(env.__PRIZM_TEST_NOW_ISO) : 0
  );
  env.DB._store.sessions.push({
    token_hash: tokenHash,
    user_id: userId,
    expires_at: new Date(baseMs + 86400_000).toISOString(),
    created_at: new Date().toISOString(),
  });
  const cookie = `Bearer ${rawToken}`;
  if (opts.planTier) {
    userRow.plan_tier = opts.planTier;
  }
  if (opts.premiumExpiresAt !== undefined) {
    userRow.premium_expires_at = opts.premiumExpiresAt;
  }
  if (opts.adminRole) {
    const existingAdmin = env.DB._store.admin_users.find((a: any) => a.user_id === userId);
    if (existingAdmin) {
      existingAdmin.role = opts.adminRole;
      existingAdmin.status = 'active';
    } else {
      env.DB._store.admin_users.push({
        user_id: userId,
        role: opts.adminRole,
        status: 'active',
        permissions_json: '{}',
        custom_badge: null,
        custom_badge_label: null,
        granted_by: null,
        notes: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
  }
  return { userId, cookie, userRow };
}

async function signStripeWebhook(payloadStr: string, secret: string, timestampSec?: number): Promise<string> {
  const ts = timestampSec ?? Math.floor(Date.now() / 1000);
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${ts}.${payloadStr}`));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `t=${ts},v1=${hex}`;
}

// Templates sell from $20 up in $5 steps (owner, 2026-12-11); everything else stays $5 to $10.
// The two first-release templates keep the prices they were sold at and are no longer listed in the 120.
const EARLIER_TEMPLATE_PRICES: Record<string, number> = { 'prizm-saas-landing-template': 1000, 'prizm-docs-portal-template': 900 };
function isAllowedPrice(item: { id: string; category: string; priceCents: number }): boolean {
  if (item.id in EARLIER_TEMPLATE_PRICES) return item.priceCents === EARLIER_TEMPLATE_PRICES[item.id];
  if (item.category === 'template') return item.priceCents >= 2000 && item.priceCents <= 3500 && item.priceCents % 500 === 0;
  return item.priceCents >= 500 && item.priceCents <= 1000;
}

export function register(test: any, assert: any): void {
  test('Any language mode: 52 languages, one file name each, and a code draft keeps exactly one file', () => {
    assert.equal(IDE_LANGUAGES.length, 52);
    assert.equal(new Set(IDE_LANGUAGES.map((l) => l.file)).size, 52);
    assert.equal(new Set(IDE_LANGUAGES.map((l) => l.id)).size, 52);
    // Monaco 0.52 ships these; everything else must have a tokenizer of ours.
    const builtIn = new Set('javascript typescript html css php dart python java csharp go ruby kotlin swift rust cpp c objective-c sql pgsql graphql cypher r julia elixir scala clojure fsharp shell powershell lua perl sol hcl yaml json vb'.split(' '));
    for (const l of IDE_LANGUAGES) assert.ok(builtIn.has(l.monaco) || EXTRA_LANGUAGE_IDS.includes(l.monaco), l.id);
    assert.deepEqual(normalizeDraftFiles('code', { 'main.py': 'print(1)', 'main.rs': 'x' }), { 'main.py': 'print(1)' });
    assert.deepEqual(Object.keys(normalizeDraftFiles('code', { 'evil.exe': 'x' })), ['main.js']);
  });

  test('marketplace catalog has exactly 120 unique products, 15 per category, linked only to real bundles', () => {
    assert.equal(MARKETPLACE_PRODUCTS.length, 120);
    assert.equal(MARKETPLACE_CATEGORIES.length, 8);
    for (const c of MARKETPLACE_CATEGORIES) {
      assert.equal(MARKETPLACE_PRODUCTS.filter((p) => p.category === c.id).length, 15, c.id);
    }
    assert.equal(new Set(MARKETPLACE_PRODUCTS.map((p) => p.id)).size, 120, 'ids unique');
    assert.equal(new Set(MARKETPLACE_PRODUCTS.map((p) => p.name)).size, 120, 'names unique');
    assert.equal(MARKETPLACE_PRODUCTS.find((p) => p.name === 'Bézier Curve Utility')?.id, 'bezier-curve-utility');
    const bundleIds = new Set(PORTAL_CATALOG_ITEMS.map((item) => item.id));
    for (const p of MARKETPLACE_PRODUCTS) {
      assert.ok(p.description.length > 40, `${p.id} has its description`);
      // Only products backed by a real bundle may claim to be available.
      assert.equal(p.status === 'published', Boolean(p.liveItemId), `${p.id} status matches bundle`);
      if (p.liveItemId) assert.ok(bundleIds.has(p.liveItemId), `${p.id} -> ${p.liveItemId} exists`);
    }
    assert.equal(MARKETPLACE_LIVE_ITEM_IDS.size, 60);
  });

  test('all /api/portal/* endpoints enforce 401 AUTH_REQUIRED when signed out', async () => {
    const env = makeEnv();
    const endpoints = [
      { method: 'GET', path: '/api/portal/catalog' },
      { method: 'GET', path: '/api/portal/items/prizm-swatch-studio/source' },
      { method: 'POST', path: '/api/portal/checkout', body: { itemId: 'prizm-swatch-studio' } },
      { method: 'POST', path: '/api/portal/verify-session', body: { sessionId: 'cs_123' } },
      { method: 'GET', path: '/api/portal/draft' },
      {
        method: 'PUT',
        path: '/api/portal/draft',
        body: {
          itemId: '__scratch__',
          mode: 'web',
          files: { 'index.html': '<h1>Guest</h1>', 'styles.css': '', 'app.js': '' },
        },
      },
    ];

    for (const ep of endpoints) {
      const res = await apiJson(env, ep.path, { method: ep.method, body: ep.body });
      assert.equal(res.status, 401, `Expected 401 on ${ep.method} ${ep.path}, got ${res.status}`);
      assert.equal(res.json?.ok, false);
      assert.equal(res.json?.code, 'AUTH_REQUIRED');
    }
  });

  test('free user catalog lists 72 items with unlocked: false and strips source files', async () => {
    const env = makeEnv();
    const free = await createUserSession(env, { username: 'free_reader' });

    const cat = await apiJson(env, '/api/portal/catalog', { cookie: free.cookie });
    assert.equal(cat.status, 200);
    assert.equal(cat.json?.ok, true);
    assert.equal(cat.json?.items?.length, 72);
    assert.deepEqual(
      cat.json.items.map((item: PortalCatalogItemSummary) => item.id),
      EXPECTED_CATALOG_IDS
    );
    assert.equal(cat.json?.hasProAccess, false);
    assert.deepEqual(cat.json?.purchasedItemIds, []);
    assert.ok(typeof cat.json?.effectivePlanLabel === 'string' && cat.json.effectivePlanLabel.length > 0);
    assert.equal(cat.json?.entitlements?.hasProAccess, false);
    assert.equal(cat.json?.entitlements?.unlockedCount, 0);
    assert.deepEqual(cat.json?.entitlements?.purchasedItemIds, []);

    for (const item of cat.json.items) {
      assert.equal(item.unlocked, false);
      assert.equal(item.freeWithPro, true);
      assert.ok(isAllowedPrice(item), `Unexpected price for ${item.id}`);
      assert.ok(Array.isArray(item.fileList) && item.fileList.length >= 2, `Missing fileList for ${item.id}`);
      assert.equal('files' in item, false, `Source files leaked in catalog summary for ${item.id}`);
      assert.equal(item.runnableInIde, RUNNABLE_IDS.has(item.id));
    }
  });

  test('free user receives 403 ENTITLEMENT_REQUIRED for locked source and 404 for unknown item', async () => {
    const env = makeEnv();
    const free = await createUserSession(env, { username: 'free_locked' });

    const locked = await apiJson(env, '/api/portal/items/prizm-token-sync-cli/source', {
      cookie: free.cookie,
    });
    assert.equal(locked.status, 403);
    assert.equal(locked.json?.ok, false);
    assert.equal(locked.json?.code, 'ENTITLEMENT_REQUIRED');

    const missing = await apiJson(env, '/api/portal/items/unknown-widget-xyz/source', {
      cookie: free.cookie,
    });
    assert.equal(missing.status, 404);
    assert.equal(missing.json?.ok, false);

    const malformedId = await apiJson(env, '/api/portal/items/%E0%A4%A/source', {
      cookie: free.cookie,
    });
    assert.equal(malformedId.status, 400);
    assert.equal(malformedId.json?.ok, false);
  });

  test('free user can persist and retrieve web/stylesheet drafts with strict validation, id preservation, __PRIZM_TEST_NOW_ISO, and 64 KiB cap', async () => {
    const fixedNow = '2026-12-25T12:00:00.000Z';
    const env = makeEnv({ __PRIZM_TEST_NOW_ISO: fixedNow });
    const free = await createUserSession(env, { username: 'draft_author' });

    const initial = await apiJson(env, '/api/portal/draft', { cookie: free.cookie });
    assert.equal(initial.status, 200);
    assert.equal(initial.json?.ok, true);
    assert.equal(initial.json?.draft, null);

    // Save scratch web draft
    const saveScratch = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: {
        itemId: '__scratch__',
        mode: 'web',
        files: {
          'index.html': '<main id="app">Prizm Sandbox</main>',
          'styles.css': 'main { color: #8B75C9; }',
          'app.js': 'document.getElementById("app").dataset.ready = "1";',
        },
      },
    });
    assert.equal(saveScratch.status, 200);
    assert.equal(saveScratch.json?.ok, true);
    assert.equal(saveScratch.json?.draft?.itemId, '__scratch__');
    assert.equal(saveScratch.json?.draft?.mode, 'web');
    assert.equal(saveScratch.json?.draft?.updatedAt, fixedNow);
    const initialDraftId = saveScratch.json?.draft?.id;
    assert.ok(typeof initialDraftId === 'string' && initialDraftId.length > 0);

    // Read default & explicit __scratch__ draft
    const fetchedScratch = await apiJson(env, '/api/portal/draft', { cookie: free.cookie });
    assert.equal(fetchedScratch.status, 200);
    assert.equal(fetchedScratch.json?.draft?.files?.['index.html'], '<main id="app">Prizm Sandbox</main>');
    assert.equal(fetchedScratch.json?.draft?.files?.['styles.css'], 'main { color: #8B75C9; }');

    // Save item-scoped draft without overwriting __scratch__
    const saveItemDraft = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: {
        itemId: 'prizm-swatch-studio',
        mode: 'web',
        files: {
          'index.html': '<div>Item Draft</div>',
          'styles.css': 'div { padding: 8px; }',
          'app.js': 'console.info("swatch");',
        },
      },
    });
    assert.equal(saveItemDraft.status, 200);

    const fetchedItemDraft = await apiJson(env, '/api/portal/draft?itemId=prizm-swatch-studio', {
      cookie: free.cookie,
    });
    assert.equal(fetchedItemDraft.status, 200);
    assert.equal(fetchedItemDraft.json?.draft?.itemId, 'prizm-swatch-studio');
    assert.equal(fetchedItemDraft.json?.draft?.files?.['index.html'], '<div>Item Draft</div>');

    const scratchStillIntact = await apiJson(env, '/api/portal/draft?itemId=__scratch__', {
      cookie: free.cookie,
    });
    assert.equal(scratchStillIntact.json?.draft?.files?.['index.html'], '<main id="app">Prizm Sandbox</main>');

    // Stylesheet mode works with stylesheet allowlist
    const saveStylesheet = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: {
        itemId: '__scratch__',
        mode: 'stylesheet',
        files: {
          'tokens.css': ':root { --brand: #65BFA5; }',
          'tokens.scss': '$brand: #65BFA5;',
          'tailwind.css': '@theme { --color-brand: #65BFA5; }',
        },
      },
    });
    assert.equal(saveStylesheet.status, 200);
    assert.equal(saveStylesheet.json?.draft?.id, initialDraftId, 'Upserted draft must preserve original D1 draft.id');
    assert.equal(saveStylesheet.json?.draft?.mode, 'stylesheet');
    assert.equal(saveStylesheet.json?.draft?.files?.['tailwind.css'], '@theme { --color-brand: #65BFA5; }');

    // Validation failures -> 400
    const badItemIdType = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: { itemId: 123, mode: 'web', files: { 'index.html': '<p>bad</p>' } },
    });
    assert.equal(badItemIdType.status, 400);

    const badMode = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: { mode: 'python', files: { 'main.py': 'print(1)' } },
    });
    assert.equal(badMode.status, 400);

    const traversalKey = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: { mode: 'web', files: { '../evil.js': 'alert(1)' } },
    });
    assert.equal(traversalKey.status, 400);

    const wrongModeKey = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: { mode: 'web', files: { 'tokens.css': ':root{}' } },
    });
    assert.equal(wrongModeKey.status, 400);

    const wrongModeKey2 = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: { mode: 'stylesheet', files: { 'index.html': '<p>no</p>' } },
    });
    assert.equal(wrongModeKey2.status, 400);

    const emptyFiles = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: { mode: 'web', files: {} },
    });
    assert.equal(emptyFiles.status, 400);

    const nonStringFile = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: { mode: 'web', files: { 'index.html': 42 } },
    });
    assert.equal(nonStringFile.status, 400);

    const unknownItem = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: { itemId: 'not-a-real-item', mode: 'web', files: { 'index.html': 'hi' } },
    });
    assert.equal(unknownItem.status, 400);

    // 65536 byte boundary passes, 65537 fails
    const exact64k = 'a'.repeat(65536);
    const over64k = 'a'.repeat(65537);
    const multibyteOver64k = '😀'.repeat(16385); // 65540 UTF-8 bytes

    const passBoundary = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: { mode: 'web', files: { 'index.html': exact64k } },
    });
    assert.equal(passBoundary.status, 200);

    const failOver = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: { mode: 'web', files: { 'index.html': over64k } },
    });
    assert.equal(failOver.status, 400);

    const failUtf8 = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: free.cookie,
      body: { mode: 'web', files: { 'index.html': multibyteOver64k } },
    });
    assert.equal(failUtf8.status, 400);
  });

  test('free user Stripe single-item checkout creates payment session, validates verify-session, enforces sandbox hardening', async () => {
    const originalFetch = globalThis.fetch;
    const stripeRequests: Array<{ url: string; method: string; body: string }> = [];
    let sessionMockPayload: any = {
      id: 'cs_portal_2',
      payment_status: 'paid',
      payment_intent: 'pi_portal_2',
      amount_total: 600,
      currency: 'usd',
      metadata: {
        type: 'portal_item',
        userId: '',
        itemId: 'prizm-color-wheel-widget',
      },
    };
    let shouldThrowFetch = false;

    try {
      const envStripe = makeEnv({ STRIPE_SECRET_KEY: 'sk_test_portal_key' });
      const buyer = await createUserSession(envStripe, { username: 'single_buyer' });
      const other = await createUserSession(envStripe, { username: 'other_user' });
      sessionMockPayload.metadata.userId = buyer.userId;

      globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        if (shouldThrowFetch) {
          throw new Error('Stripe DNS timeout');
        }
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        const method = init?.method || 'GET';
        const rawBody = typeof init?.body === 'string' ? init.body : '';
        stripeRequests.push({ url, method, body: rawBody });

        if (url === 'https://api.stripe.com/v1/checkout/sessions' && method === 'POST') {
          return Response.json({
            id: 'cs_portal_2',
            url: 'https://checkout.stripe.com/c/pay/cs_portal_2',
            payment_intent: 'pi_portal_2',
          });
        }
        if (url.startsWith('https://api.stripe.com/v1/checkout/sessions/') && method === 'GET') {
          return Response.json(sessionMockPayload);
        }
        return new Response('Unexpected fetch URL in portal test', { status: 500 });
      };

      // Unknown item -> 404
      const missingCheckout = await apiJson(envStripe, '/api/portal/checkout', {
        method: 'POST',
        cookie: buyer.cookie,
        body: { itemId: 'does-not-exist' },
      });
      assert.equal(missingCheckout.status, 404);

      // Stripe network error -> 502 cleanly
      shouldThrowFetch = true;
      const netErrCheckout = await apiJson(envStripe, '/api/portal/checkout', {
        method: 'POST',
        cookie: buyer.cookie,
        body: { itemId: 'prizm-color-wheel-widget' },
      });
      assert.equal(netErrCheckout.status, 502);
      shouldThrowFetch = false;

      // Even if sandbox: true is passed when STRIPE_SECRET_KEY is configured, must use Stripe redirect!
      const checkoutRes = await apiJson(envStripe, '/api/portal/checkout', {
        method: 'POST',
        cookie: buyer.cookie,
        body: { itemId: 'prizm-color-wheel-widget', sandbox: true },
      });
      assert.equal(checkoutRes.status, 200);
      assert.equal(checkoutRes.json?.ok, true);
      assert.equal(checkoutRes.json?.mode, 'stripe_redirect');
      assert.equal(checkoutRes.json?.checkoutUrl, 'https://checkout.stripe.com/c/pay/cs_portal_2');
      assert.equal(checkoutRes.json?.url, 'https://checkout.stripe.com/c/pay/cs_portal_2');
      assert.equal(checkoutRes.json?.sessionId, 'cs_portal_2');

      assert.equal(stripeRequests.length, 1);
      const formParams = new URLSearchParams(stripeRequests[0].body);
      assert.equal(formParams.get('mode'), 'payment');
      assert.equal(formParams.get('line_items[0][price_data][currency]'), 'usd');
      assert.equal(formParams.get('line_items[0][price_data][unit_amount]'), '600');
      assert.equal(formParams.get('metadata[type]'), 'portal_item');
      assert.equal(formParams.get('metadata[userId]'), buyer.userId);
      assert.equal(formParams.get('metadata[itemId]'), 'prizm-color-wheel-widget');
      assert.equal(formParams.get('payment_intent_data[metadata][type]'), 'portal_item');
      assert.equal(formParams.get('payment_intent_data[metadata][userId]'), buyer.userId);
      assert.equal(formParams.get('payment_intent_data[metadata][itemId]'), 'prizm-color-wheel-widget');
      assert.equal(
        formParams.get('success_url'),
        'http://localhost/dev?checkout=success&item=prizm-color-wheel-widget&session_id={CHECKOUT_SESSION_ID}'
      );
      assert.equal(
        formParams.get('cancel_url'),
        'http://localhost/dev?checkout=canceled&item=prizm-color-wheel-widget'
      );

      // verify-session rejects wrong user
      const wrongUser = await apiJson(envStripe, '/api/portal/verify-session', {
        method: 'POST',
        cookie: other.cookie,
        body: { sessionId: 'cs_portal_2' },
      });
      assert.equal(wrongUser.status, 403);

      // verify-session rejects non-portal metadata
      const savedMeta = { ...sessionMockPayload.metadata };
      sessionMockPayload.metadata = { ...savedMeta, type: 'plan' };
      const wrongType = await apiJson(envStripe, '/api/portal/verify-session', {
        method: 'POST',
        cookie: buyer.cookie,
        body: { sessionId: 'cs_portal_2' },
      });
      assert.equal(wrongType.status, 400);
      sessionMockPayload.metadata = savedMeta;

      // verify-session rejects unpaid session
      sessionMockPayload.payment_status = 'unpaid';
      const unpaid = await apiJson(envStripe, '/api/portal/verify-session', {
        method: 'POST',
        cookie: buyer.cookie,
        body: { sessionId: 'cs_portal_2' },
      });
      assert.equal(unpaid.status, 400);
      sessionMockPayload.payment_status = 'paid';

      // verify-session rejects underpaid amount or wrong currency
      sessionMockPayload.amount_total = 100;
      const underpaid = await apiJson(envStripe, '/api/portal/verify-session', {
        method: 'POST',
        cookie: buyer.cookie,
        body: { sessionId: 'cs_portal_2' },
      });
      assert.equal(underpaid.status, 400);
      sessionMockPayload.amount_total = 600;

      sessionMockPayload.currency = 'eur';
      const wrongCurrency = await apiJson(envStripe, '/api/portal/verify-session', {
        method: 'POST',
        cookie: buyer.cookie,
        body: { sessionId: 'cs_portal_2' },
      });
      assert.equal(wrongCurrency.status, 400);
      sessionMockPayload.currency = 'usd';

      // verify-session handles Stripe network failure cleanly -> 502
      shouldThrowFetch = true;
      const netErrVerify = await apiJson(envStripe, '/api/portal/verify-session', {
        method: 'POST',
        cookie: buyer.cookie,
        body: { sessionId: 'cs_portal_2' },
      });
      assert.equal(netErrVerify.status, 502);
      shouldThrowFetch = false;

      // Valid verify-session unlocks ONLY item #2 (including no_payment_required or paid)
      const verified = await apiJson(envStripe, '/api/portal/verify-session', {
        method: 'POST',
        cookie: buyer.cookie,
        body: { sessionId: 'cs_portal_2' },
      });
      assert.equal(verified.status, 200);
      assert.equal(verified.json?.ok, true);
      assert.equal(verified.json?.unlocked, true);
      assert.equal(verified.json?.itemId, 'prizm-color-wheel-widget');
      assert.deepEqual(verified.json?.purchasedItemIds, ['prizm-color-wheel-widget']);

      const catalogAfter = await apiJson(envStripe, '/api/portal/catalog', { cookie: buyer.cookie });
      const wheelItem = catalogAfter.json.items.find((i: any) => i.id === 'prizm-color-wheel-widget');
      const studioItem = catalogAfter.json.items.find((i: any) => i.id === 'prizm-swatch-studio');
      assert.equal(wheelItem.unlocked, true);
      assert.equal(studioItem.unlocked, false);

      const src2 = await apiJson(envStripe, '/api/portal/items/prizm-color-wheel-widget/source', {
        cookie: buyer.cookie,
      });
      assert.equal(src2.status, 200);
      assert.ok(src2.json?.item?.files?.['index.html']);
      assert.ok(src2.json?.files?.['index.html']);
      assert.ok(src2.json?.item?.files?.['styles.css']);
      assert.ok(src2.json?.item?.files?.['app.js']);

      const src1 = await apiJson(envStripe, '/api/portal/items/prizm-swatch-studio/source', {
        cookie: buyer.cookie,
      });
      assert.equal(src1.status, 403);

      // Re-checkout already-unlocked item -> 409 ALREADY_UNLOCKED
      const duplicateCheckout = await apiJson(envStripe, '/api/portal/checkout', {
        method: 'POST',
        cookie: buyer.cookie,
        body: { itemId: 'prizm-color-wheel-widget' },
      });
      assert.equal(duplicateCheckout.status, 409);
      assert.equal(duplicateCheckout.json?.code, 'ALREADY_UNLOCKED');
    } finally {
      globalThis.fetch = originalFetch;
    }

    // Sandbox checkout succeeds ONLY when STRIPE_SECRET_KEY is absent
    const envSandbox = makeEnv();
    const sandboxBuyer = await createUserSession(envSandbox, { username: 'sandbox_buyer' });
    const sandboxCheckout = await apiJson(envSandbox, '/api/portal/checkout', {
      method: 'POST',
      cookie: sandboxBuyer.cookie,
      body: { itemId: 'prizm-swatch-studio', sandbox: true },
    });
    assert.equal(sandboxCheckout.status, 200);
    assert.equal(sandboxCheckout.json?.mode, 'sandbox');
    assert.equal(sandboxCheckout.json?.unlocked, true);

    const srcSandbox = await apiJson(envSandbox, '/api/portal/items/prizm-swatch-studio/source', {
      cookie: sandboxBuyer.cookie,
    });
    assert.equal(srcSandbox.status, 200);
  });

  test('Stripe webhook unlocks portal_item idempotently without modifying plan_tier, blocks refund replay on webhook and verify-session, and allows genuine new repurchase', async () => {
    const env = makeEnv({ STRIPE_SECRET_KEY: 'sk_test_webhook_only' });
    const buyer = await createUserSession(env, { username: 'webhook_buyer' });
    const originalFetch = globalThis.fetch;

    const sessionCompletedEvent = {
      id: 'evt_portal_complete_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_wh_4',
          payment_intent: 'pi_wh_4',
          payment_status: 'paid',
          metadata: {
            type: 'portal_item',
            userId: buyer.userId,
            itemId: 'prizm-wcag-contrast-matrix',
          },
        },
      },
    };
    const payload1 = JSON.stringify(sessionCompletedEvent);
    const sig1 = await signStripeWebhook(payload1, env.STRIPE_WEBHOOK_SECRET);

    const wh1 = await apiJson(env, '/api/billing/webhook', {
      method: 'POST',
      rawBody: payload1,
      headers: { 'Content-Type': 'application/json', 'Stripe-Signature': sig1 },
    });
    assert.equal(wh1.status, 200);
    assert.equal(buyer.userRow.plan_tier, 'free', 'portal_item webhook must NOT alter users.plan_tier');

    // Idempotent duplicate delivery
    const wh2 = await apiJson(env, '/api/billing/webhook', {
      method: 'POST',
      rawBody: payload1,
      headers: { 'Content-Type': 'application/json', 'Stripe-Signature': sig1 },
    });
    assert.equal(wh2.status, 200);
    const userPurchases = env.DB._store.developer_purchases.filter((r: any) => r.user_id === buyer.userId);
    assert.equal(userPurchases.length, 1);
    assert.equal(userPurchases[0].status, 'paid');

    const unlockedSrc = await apiJson(env, '/api/portal/items/prizm-wcag-contrast-matrix/source', {
      cookie: buyer.cookie,
    });
    assert.equal(unlockedSrc.status, 200);

    // Partial charge.refunded (refunded: false, amount_refunded < amount) must NOT revoke access
    const partialRefundEvent = {
      id: 'evt_portal_partial_refund_1',
      type: 'charge.refunded',
      data: {
        object: {
          id: 'ch_wh_partial_4',
          payment_intent: 'pi_wh_4',
          refunded: false,
          amount: 700,
          amount_refunded: 200,
        },
      },
    };
    const payloadPartial = JSON.stringify(partialRefundEvent);
    const sigPartial = await signStripeWebhook(payloadPartial, env.STRIPE_WEBHOOK_SECRET);
    await apiJson(env, '/api/billing/webhook', {
      method: 'POST',
      rawBody: payloadPartial,
      headers: { 'Content-Type': 'application/json', 'Stripe-Signature': sigPartial },
    });
    assert.equal(env.DB._store.developer_purchases[0].status, 'paid');

    // Full refund webhook revokes access
    const refundEvent = {
      id: 'evt_portal_refund_1',
      type: 'charge.refunded',
      data: {
        object: {
          id: 'ch_wh_4',
          payment_intent: 'pi_wh_4',
          refunded: true,
          amount: 700,
          amount_refunded: 700,
        },
      },
    };
    const payloadRefund = JSON.stringify(refundEvent);
    const sigRefund = await signStripeWebhook(payloadRefund, env.STRIPE_WEBHOOK_SECRET);

    const whRefund = await apiJson(env, '/api/billing/webhook', {
      method: 'POST',
      rawBody: payloadRefund,
      headers: { 'Content-Type': 'application/json', 'Stripe-Signature': sigRefund },
    });
    assert.equal(whRefund.status, 200);
    assert.equal(env.DB._store.developer_purchases[0].status, 'refunded');

    const catalogAfterRefund = await apiJson(env, '/api/portal/catalog', { cookie: buyer.cookie });
    const refundedItem = catalogAfterRefund.json.items.find((i: any) => i.id === 'prizm-wcag-contrast-matrix');
    assert.equal(refundedItem.unlocked, false);

    const lockedAfterRefund = await apiJson(env, '/api/portal/items/prizm-wcag-contrast-matrix/source', {
      cookie: buyer.cookie,
    });
    assert.equal(lockedAfterRefund.status, 403);
    assert.equal(lockedAfterRefund.json?.code, 'ENTITLEMENT_REQUIRED');

    // Refund replay #1: replaying refunded session cs_wh_4 via webhook MUST NOT re-grant!
    const sigReplayWh = await signStripeWebhook(payload1, env.STRIPE_WEBHOOK_SECRET);
    const whReplay = await apiJson(env, '/api/billing/webhook', {
      method: 'POST',
      rawBody: payload1,
      headers: { 'Content-Type': 'application/json', 'Stripe-Signature': sigReplayWh },
    });
    assert.equal(whReplay.status, 200);
    assert.equal(env.DB._store.developer_purchases[0].status, 'refunded');
    const stillLockedAfterWhReplay = await apiJson(env, '/api/portal/items/prizm-wcag-contrast-matrix/source', {
      cookie: buyer.cookie,
    });
    assert.equal(stillLockedAfterWhReplay.status, 403);

    // Refund replay #2: replaying refunded session cs_wh_4 via POST /api/portal/verify-session MUST return 409 PURCHASE_REFUNDED!
    try {
      globalThis.fetch = async (input: RequestInfo | URL): Promise<Response> => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        if (url.includes('cs_wh_4')) {
          return Response.json({
            id: 'cs_wh_4',
            payment_status: 'paid',
            payment_intent: 'pi_wh_4',
            amount_total: 700,
            currency: 'usd',
            metadata: {
              type: 'portal_item',
              userId: buyer.userId,
              itemId: 'prizm-wcag-contrast-matrix',
            },
          });
        }
        return new Response('Unexpected fetch URL', { status: 500 });
      };

      const verifyReplay = await apiJson(env, '/api/portal/verify-session', {
        method: 'POST',
        cookie: buyer.cookie,
        body: { sessionId: 'cs_wh_4' },
      });
      assert.equal(verifyReplay.status, 409);
      assert.equal(verifyReplay.json?.code, 'PURCHASE_REFUNDED');
      assert.equal(env.DB._store.developer_purchases[0].status, 'refunded');
    } finally {
      globalThis.fetch = originalFetch;
    }

    // Genuine re-purchase with a NEW Stripe session (cs_wh_5 / pi_wh_5) restores paid status cleanly
    const repurchaseEvent = {
      id: 'evt_portal_rebuy_5',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_wh_5',
          payment_intent: 'pi_wh_5',
          payment_status: 'paid',
          metadata: {
            type: 'portal_item',
            userId: buyer.userId,
            itemId: 'prizm-wcag-contrast-matrix',
          },
        },
      },
    };
    const payloadRebuy = JSON.stringify(repurchaseEvent);
    const sigRebuy = await signStripeWebhook(payloadRebuy, env.STRIPE_WEBHOOK_SECRET);
    const whRebuy = await apiJson(env, '/api/billing/webhook', {
      method: 'POST',
      rawBody: payloadRebuy,
      headers: { 'Content-Type': 'application/json', 'Stripe-Signature': sigRebuy },
    });
    assert.equal(whRebuy.status, 200);
    const restoredSrc = await apiJson(env, '/api/portal/items/prizm-wcag-contrast-matrix/source', {
      cookie: buyer.cookie,
    });
    assert.equal(restoredSrc.status, 200);
  });

  test('admin and owner unlock all 72 items; Pro and moderators claim 5 a month; plus_monthly stays locked', async () => {
    const env = makeEnv();
    const futureIso = new Date(Date.now() + 86400_000 * 30).toISOString();

    const pro = await createUserSession(env, {
      username: 'pro_member',
      planTier: 'pro_monthly',
      premiumExpiresAt: futureIso,
    });
    const mod = await createUserSession(env, {
      username: 'team_mod',
      adminRole: 'moderator',
    });
    const adm = await createUserSession(env, {
      username: 'genai',
      adminRole: 'admin',
    });
    const own = await createUserSession(env, {
      username: 'ghostrider279',
      adminRole: 'owner',
    });
    const plus = await createUserSession(env, {
      username: 'plus_member',
      planTier: 'plus_monthly',
      premiumExpiresAt: futureIso,
    });

    for (const actor of [pro, mod]) {
      const cat = await apiJson(env, '/api/portal/catalog', { cookie: actor.cookie });
      assert.equal(cat.status, 200);
      assert.equal(cat.json?.entitlements?.hasProAccess, true);
      assert.deepEqual(cat.json?.allowance, { limit: 5, used: 0, remaining: 5, nextFreeAt: null });
      for (const item of cat.json.items) {
        assert.equal(item.unlocked, false, `${actor.userRow.username} must claim ${item.id} first`);
        assert.equal(item.claimable, true);
      }
      const locked = await apiJson(env, '/api/portal/items/prizm-swatch-studio/source', { cookie: actor.cookie });
      assert.equal(locked.status, 403);
      assert.equal(locked.json?.code, 'CLAIM_REQUIRED');
      const noName = await apiJson(env, '/api/portal/items/prizm-swatch-studio/claim', {
        method: 'POST',
        cookie: actor.cookie,
        body: { projectName: '   ' },
      });
      assert.equal(noName.status, 400);

      const ids = cat.json.items.map((i: any) => i.id);
      for (const id of ids.slice(0, 5)) {
        const claim = await apiJson(env, `/api/portal/items/${id}/claim`, {
          method: 'POST',
          cookie: actor.cookie,
          body: { projectName: 'Client site for Acme' },
        });
        assert.equal(claim.status, 200, JSON.stringify(claim.json));
      }
      const sixth = await apiJson(env, `/api/portal/items/${ids[5]}/claim`, {
        method: 'POST',
        cookie: actor.cookie,
        body: { projectName: 'Another project' },
      });
      assert.equal(sixth.status, 403);
      assert.equal(sixth.json?.code, 'ALLOWANCE_USED');
      assert.ok(sixth.json?.allowance?.nextFreeAt, 'tells them when the next slot frees up');

      const again = await apiJson(env, `/api/portal/items/${ids[0]}/claim`, {
        method: 'POST',
        cookie: actor.cookie,
        body: { projectName: 'Client site for Acme' },
      });
      assert.equal(again.json?.alreadyUnlocked, true, 're-claiming an owned item is free');

      const src = await apiJson(env, `/api/portal/items/${ids[0]}/source`, { cookie: actor.cookie });
      assert.equal(src.status, 200);
      assert.equal(src.json?.licence?.project, 'Client site for Acme');
      assert.equal(src.json?.licence?.kind, 'pro');
      const stamped = Object.entries(src.json.files).find(([n]) => /\.(css|js|ts|html|md)$/.test(n as string));
      assert.ok(String(stamped?.[1] || '').includes(src.json.licence.id), 'files carry the licence ID');
      assert.ok(String(stamped?.[1] || '').includes('Client site for Acme'));

      const ownedCheckout = await apiJson(env, '/api/portal/checkout', {
        method: 'POST',
        cookie: actor.cookie,
        body: { itemId: ids[0] },
      });
      assert.equal(ownedCheckout.json?.code, 'ALREADY_UNLOCKED');
      const after = await apiJson(env, '/api/portal/catalog', { cookie: actor.cookie });
      assert.equal(after.json.items.filter((i: any) => i.unlocked).length, 5);
      assert.equal(after.json.allowance.remaining, 0);
    }

    // A claimed item stays unlocked after Pro ends; unclaimed ones lock without the claim option.
    env.DB._store.users.find((u: any) => u.id === pro.userId).plan_tier = 'free';
    const lapsed = await apiJson(env, '/api/portal/catalog', { cookie: pro.cookie });
    assert.equal(lapsed.json.items.filter((i: any) => i.unlocked).length, 5);
    assert.equal(lapsed.json.items.some((i: any) => i.claimable), false);
    assert.equal(lapsed.json.allowance, null);

    for (const actor of [adm, own]) {
      const cat = await apiJson(env, '/api/portal/catalog', { cookie: actor.cookie });
      assert.equal(cat.status, 200);
      assert.equal(cat.json?.entitlements?.hasProAccess, true);
      assert.equal(cat.json?.items?.length, 72);
      for (const item of cat.json.items) {
        assert.equal(item.unlocked, true, `${actor.userRow.username} should unlock ${item.id}`);
      }

      const cliSource = await apiJson(env, '/api/portal/items/prizm-token-sync-cli/source', {
        cookie: actor.cookie,
      });
      assert.equal(cliSource.status, 200);

      const alreadyOwned = await apiJson(env, '/api/portal/checkout', {
        method: 'POST',
        cookie: actor.cookie,
        body: { itemId: 'prizm-swatch-studio' },
      });
      assert.equal(alreadyOwned.status, 409);
      assert.equal(alreadyOwned.json?.code, 'ALREADY_UNLOCKED');
    }

    const plusCat = await apiJson(env, '/api/portal/catalog', { cookie: plus.cookie });
    assert.equal(plusCat.status, 200);
    assert.equal(plusCat.json?.entitlements?.hasProAccess, false);
    for (const item of plusCat.json.items) {
      assert.equal(item.unlocked, false, `plus_monthly must NOT unlock ${item.id}`);
    }
    const plusDenied = await apiJson(env, '/api/portal/items/prizm-swatch-studio/source', {
      cookie: plus.cookie,
    });
    assert.equal(plusDenied.status, 403);
    assert.equal(plusDenied.json?.code, 'ENTITLEMENT_REQUIRED');
  });

  test('all 72 catalog items contain rich compliant code, admin delete cleans portal tables, and apiClient methods work', async () => {
    const env = makeEnv();
    const futureIso = new Date(Date.now() + 86400_000 * 30).toISOString();
    const pro = await createUserSession(env, {
      username: 'catalog_auditor',
      adminRole: 'admin',
    });
    void futureIso;

    const cat = await apiJson(env, '/api/portal/catalog', { cookie: pro.cookie });
    assert.equal(cat.status, 200);
    const items = cat.json.items;
    assert.equal(items.length, 72);

    for (const summary of items) {
      const srcRes = await apiJson(env, `/api/portal/items/${summary.id}/source`, {
        cookie: pro.cookie,
      });
      assert.equal(srcRes.status, 200, `Source failed for ${summary.id}`);
      const item = srcRes.json.item;
      assert.ok(isAllowedPrice(item), `Unexpected price for ${item.id}`);
      assert.equal(item.freeWithPro, true);
      const fileKeys = Object.keys(item.files || {});
      assert.ok(fileKeys.length >= 2, `Expected multi-file bundle for ${item.id}`);

      if (RUNNABLE_IDS.has(item.id)) {
        assert.equal(item.runnableInIde, true);
        assert.ok(typeof item.files['index.html'] === 'string' && item.files['index.html'].length > 80);
        assert.ok(typeof item.files['styles.css'] === 'string' && item.files['styles.css'].length > 80);
        assert.ok(typeof item.files['app.js'] === 'string' && item.files['app.js'].length > 80);
      } else {
        assert.equal(item.runnableInIde, false);
        for (const key of fileKeys) {
          // Framework starters carry a few files that are short by nature (.gitignore, vite-env.d.ts)
          const short = /(^|\/)\.[^/]+$|\.d\.ts$/.test(key);
          assert.ok(typeof item.files[key] === 'string' && item.files[key].trim().length > (short ? 0 : 40), `Empty file ${key} in ${item.id}`);
        }
      }

      const combinedCode = Object.values(item.files).join('\n');
      assert.equal(/<select\b/i.test(combinedCode), false, `Disallowed <select> in ${item.id}`);
      assert.equal(
        /<input[^>]+type\s*=\s*['"](?:color|range)['"]/i.test(combinedCode),
        false,
        `Disallowed native color/range input in ${item.id}`
      );
      assert.equal(/\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/.test(combinedCode), false, `Disallowed modal dialog in ${item.id}`);
    }

    // Admin delete cleans developer_purchases & developer_ide_drafts
    const owner = await createUserSession(env, {
      username: 'ghostrider279',
      adminRole: 'owner',
    });
    const doomed = await createUserSession(env, { username: 'doomed_dev' });

    await apiJson(env, '/api/portal/checkout', {
      method: 'POST',
      cookie: doomed.cookie,
      body: { itemId: 'prizm-swatch-studio', sandbox: true },
    });
    await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: doomed.cookie,
      body: {
        itemId: '__scratch__',
        mode: 'web',
        files: { 'index.html': '<p>Temp</p>', 'styles.css': '', 'app.js': '' },
      },
    });
    assert.ok(env.DB._store.developer_purchases.some((r: any) => r.user_id === doomed.userId));
    assert.ok(env.DB._store.developer_ide_drafts.some((r: any) => r.user_id === doomed.userId));

    // Admin user dossier includes purchasedPortalCount & purchasedPortalItems
    const dossierRes = await apiJson(env, `/api/admin/users/${doomed.userId}`, {
      cookie: owner.cookie,
    });
    assert.equal(dossierRes.status, 200);
    assert.equal(dossierRes.json?.purchasedPortalCount, 1);
    assert.equal(dossierRes.json?.purchasedPortalItems?.length, 1);
    assert.equal(dossierRes.json?.purchasedPortalItems?.[0]?.item_id, 'prizm-swatch-studio');

    // Site freeze enforcement: unauthenticated portal routes MUST return 401 AUTH_REQUIRED (never 503 SITE_FROZEN),
    // while signed-in regular users get 503 SITE_FROZEN on mutating portal calls and 200 on read-only catalog.
    const freezeRes = await apiJson(env, '/api/admin/site-controls', {
      method: 'PUT',
      cookie: owner.cookie,
      body: { siteFrozen: true, freezeMessage: 'Portal freeze test' },
    });
    assert.equal(freezeRes.status, 200);

    const frozenGuestPost = await apiJson(env, '/api/portal/checkout', {
      method: 'POST',
      body: { itemId: 'prizm-swatch-studio' },
    });
    assert.equal(frozenGuestPost.status, 401);
    assert.equal(frozenGuestPost.json?.code, 'AUTH_REQUIRED');

    const frozenGuestGet = await apiJson(env, '/api/portal/catalog');
    assert.equal(frozenGuestGet.status, 401);
    assert.equal(frozenGuestGet.json?.code, 'AUTH_REQUIRED');

    const frozenMemberGet = await apiJson(env, '/api/portal/catalog', { cookie: doomed.cookie });
    assert.equal(frozenMemberGet.status, 200);

    const frozenMemberMutate = await apiJson(env, '/api/portal/draft', {
      method: 'PUT',
      cookie: doomed.cookie,
      body: { itemId: '__scratch__', mode: 'web', files: { 'index.html': '<h1>Blocked</h1>' } },
    });
    assert.equal(frozenMemberMutate.status, 503);
    assert.equal(frozenMemberMutate.json?.code, 'SITE_FROZEN');

    await apiJson(env, '/api/admin/site-controls', {
      method: 'PUT',
      cookie: owner.cookie,
      body: { siteFrozen: false },
    });

    const delRes = await apiJson(env, `/api/admin/users/${doomed.userId}`, {
      method: 'DELETE',
      cookie: owner.cookie,
    });
    assert.equal(delRes.status, 200);
    assert.equal(
      env.DB._store.developer_purchases.some((r: any) => r.user_id === doomed.userId),
      false,
      'developer_purchases must be deleted when user is removed'
    );
    assert.equal(
      env.DB._store.developer_ide_drafts.some((r: any) => r.user_id === doomed.userId),
      false,
      'developer_ide_drafts must be deleted when user is removed'
    );

    // apiClient portal methods return ApiResponse<T> wrappers and invoke expected URLs/methods
    const originalFetch = globalThis.fetch;
    const called: Array<{ url: string; method: string; body?: string }> = [];
    try {
      globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        called.push({
          url,
          method: init?.method || 'GET',
          body: typeof init?.body === 'string' ? init.body : undefined,
        });
        return Response.json({ ok: true, items: [], purchasedItemIds: [] });
      };

      const r0 = await apiClient.getPortalCatalog();
      assert.equal(r0.ok, true);
      assert.equal(r0.status, 200);
      assert.equal(r0.error, null);
      assert.equal(Array.isArray(r0.data.items), true);

      const r1 = await apiClient.getPortalItemSource('prizm-swatch-studio');
      assert.equal(r1.ok, true);
      const r2 = await apiClient.createPortalCheckout('prizm-swatch-studio', { sandbox: true });
      assert.equal(r2.ok, true);
      const r3 = await apiClient.verifyPortalSession('cs_verify_1');
      assert.equal(r3.ok, true);
      const r4 = await apiClient.getPortalDraft('prizm-swatch-studio');
      assert.equal(r4.ok, true);
      const r5 = await apiClient.savePortalDraft({
        itemId: '__scratch__',
        mode: 'web',
        files: { 'index.html': '<h1>ok</h1>' },
      });
      assert.equal(r5.ok, true);

      assert.equal(called.length, 6);
      assert.equal(called[0].url, '/api/portal/catalog');
      assert.equal(called[1].url, '/api/portal/items/prizm-swatch-studio/source');
      assert.equal(called[2].url, '/api/portal/checkout');
      assert.equal(called[2].method, 'POST');
      assert.equal(called[3].url, '/api/portal/verify-session');
      assert.equal(called[3].method, 'POST');
      assert.equal(called[4].url, '/api/portal/draft?itemId=prizm-swatch-studio');
      assert.equal(called[5].url, '/api/portal/draft');
      assert.equal(called[5].method, 'PUT');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('defaultIdeTemplates provides clean 3-file starter kits without forbidden primitives', () => {
    assert.deepEqual(Object.keys(DEFAULT_WEB_FILES).sort(), ['app.js', 'index.html', 'styles.css']);
    assert.deepEqual(Object.keys(DEFAULT_STYLESHEET_FILES).sort(), [
      'tailwind.css',
      'tokens.css',
      'tokens.scss',
    ]);

    for (const [key, content] of Object.entries(DEFAULT_WEB_FILES)) {
      assert.ok(typeof content === 'string' && content.trim().length > 40, `Empty web starter ${key}`);
    }
    for (const [key, content] of Object.entries(DEFAULT_STYLESHEET_FILES)) {
      assert.ok(typeof content === 'string' && content.trim().length > 25, `Empty sheet starter ${key}`);
    }

    assert.ok(DEFAULT_STYLESHEET_FILES['tokens.css'].includes(':root'));
    assert.ok(DEFAULT_STYLESHEET_FILES['tokens.scss'].includes('$'));
    assert.ok(DEFAULT_STYLESHEET_FILES['tailwind.css'].includes('@theme'));

    const allStarterSource = [
      ...Object.values(DEFAULT_WEB_FILES),
      ...Object.values(DEFAULT_STYLESHEET_FILES),
    ].join('\n');
    assert.equal(/<select\b/i.test(allStarterSource), false);
    assert.equal(/<input[^>]+type\s*=\s*['"](?:color|range)['"]/i.test(allStarterSource), false);
    assert.equal(/\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/.test(allStarterSource), false);
  });

  test('buildSandboxSrcDoc injects console proxy, styles, scripts, and prevents tag breakout', () => {
    const fragmentHtml = buildSandboxSrcDoc({
      'index.html': '<main id="root"><h1>Specimen</h1></main>',
      'styles.css': 'body { background: #F8FAFC; } /* </style><script>window.__xss=1</script> */',
      'app.js': 'const msg = "</script><script>evil()</script>"; console.log("ready", msg);',
    });

    assert.ok(fragmentHtml.includes('<main id="root"><h1>Specimen</h1></main>'));
    assert.ok(fragmentHtml.includes('prizm-portal-console'));
    assert.equal(/<\/style><script>/i.test(fragmentHtml), false, 'CSS </style> breakout must be neutralized');
    assert.equal(/<\/script><script>evil/i.test(fragmentHtml), false, 'JS </script> breakout must be neutralized');

    const fullDocHtml = buildSandboxSrcDoc({
      'index.html': '<!doctype html><html><head><title>Widget</title></head><body><p>OK</p></body></html>',
      'styles.css': 'p { color: #0F172A; }',
      'app.js': 'console.warn("warn-msg");',
    });
    assert.ok(fullDocHtml.includes('<title>Widget</title>'));
    assert.ok(fullDocHtml.includes('p { color: #0F172A; }'));
    assert.ok(fullDocHtml.includes('console.warn("warn-msg");'));
    assert.ok(fullDocHtml.includes('prizm-portal-console'));

    const dollarCss = '/* $& $$10 $1 $\' */\n.tag::after { content: "$$10 $& $1 $\'"; }';
    const dollarJs = 'const sample = "$$10 $& $1 $\'"; console.log(sample);';
    const dollarFullDoc = buildSandboxSrcDoc({
      'index.html': '<html><head><title>Dollar</title></head><body><div id="app"></div></body></html>',
      'styles.css': dollarCss,
      'app.js': dollarJs,
    });
    assert.ok(dollarFullDoc.includes(dollarCss), 'styles.css $ replacement tokens must survive full-doc replace');
    assert.ok(dollarFullDoc.includes(dollarJs), 'app.js $ replacement tokens must survive full-doc replace');

    const bodyOnlyDollarDoc = buildSandboxSrcDoc({
      'index.html': '<main>BodyOnly</main></body>',
      'styles.css': dollarCss,
      'app.js': dollarJs,
    });
    assert.ok(bodyOnlyDollarDoc.includes(dollarCss), 'styles.css $ tokens must survive body-only replace');
    assert.ok(bodyOnlyDollarDoc.includes(dollarJs), 'app.js $ tokens must survive body-only replace');
  });

  test('buildStylesheetPreviewHtml renders token swatches and neutralizes style/script injection', () => {
    const html = buildStylesheetPreviewHtml({
      'tokens.css': `:root {
  /* --ignored-token: #000000; */
  --portal-bg: #F8FAFC;
  --portal-accent: #6D28D9;
  /* multi-line comment
     --ignored-multiline: #123456;
  */
  --bad-token: "</style><script>alert(1)</script><img src=x onerror=alert(2)>";
}`,
      'tokens.scss': '$portal-accent: #6D28D9;',
      'tailwind.css': '@theme { --color-portal-accent: #6D28D9; }',
    });

    assert.ok(html.includes('<div class="tok-name">--portal-bg</div>'));
    assert.ok(html.includes('<div class="tok-name">--portal-accent</div>'));
    assert.ok(html.includes('#6D28D9'));
    assert.equal(html.includes('<div class="tok-name">--ignored-token</div>'), false, 'Commented --ignored-token must not render a swatch');
    assert.equal(html.includes('<div class="tok-name">--ignored-multiline</div>'), false, 'Multiline commented token must not render a swatch');
    assert.equal(/<\/style>\s*<script/i.test(html), false, 'Stylesheet preview must neutralize </style><script');
    assert.equal(/<script\b/i.test(html), false, 'Stylesheet preview must not contain raw <script> tags');
    assert.equal(/<img\s+src=x/i.test(html), false, 'Token values must be HTML-escaped in preview markup');
  });

  test('mergeLatestDraft and normalizeDraftFiles resolve local vs remote timestamps and 3-key maps', () => {
    const older: PortalIdeDraft = {
      itemId: '__scratch__',
      mode: 'web',
      files: { 'index.html': '<p>Old</p>', 'styles.css': '', 'app.js': '' },
      updatedAt: '2026-11-10T10:00:00.000Z',
    };
    const newer: PortalIdeDraft = {
      itemId: '__scratch__',
      mode: 'web',
      files: { 'index.html': '<p>New</p>', 'styles.css': 'p{}', 'app.js': 'console.log(1);' },
      updatedAt: '2026-11-10T12:30:00.000Z',
    };

    assert.equal(mergeLatestDraft(null, null), null);
    assert.equal(mergeLatestDraft({ mode: 'web', files: {} } as any, null), null);
    assert.deepEqual(mergeLatestDraft(older, null), older);
    assert.deepEqual(mergeLatestDraft(null, newer), newer);
    assert.deepEqual(mergeLatestDraft(older, newer), newer);
    assert.deepEqual(mergeLatestDraft(newer, older), newer);

    const invalidDateDraft: PortalIdeDraft = {
      itemId: '__scratch__',
      mode: 'stylesheet',
      files: { 'tokens.css': ':root{}', 'tokens.scss': '', 'tailwind.css': '' },
      updatedAt: 'not-a-date',
    };
    assert.deepEqual(mergeLatestDraft(invalidDateDraft, older), older);
    assert.deepEqual(mergeLatestDraft(older, invalidDateDraft), older);

    const normalizedWeb = normalizeDraftFiles('web', { 'index.html': '', 'tokens.css': 'ignored' });
    assert.deepEqual(Object.keys(normalizedWeb).sort(), ['app.js', 'index.html', 'styles.css']);
    assert.equal(normalizedWeb['index.html'], '', 'Explicit empty string must be preserved');
    assert.equal(normalizedWeb['styles.css'], DEFAULT_WEB_FILES['styles.css']);
    assert.equal(normalizedWeb['app.js'], DEFAULT_WEB_FILES['app.js']);

    const normalizedSheet = normalizeDraftFiles('stylesheet', { 'tokens.css': ':root { --a: #111; }' });
    assert.deepEqual(Object.keys(normalizedSheet).sort(), ['tailwind.css', 'tokens.css', 'tokens.scss']);
    assert.equal(normalizedSheet['tokens.css'], ':root { --a: #111; }');
    assert.equal(normalizedSheet['tokens.scss'], DEFAULT_STYLESHEET_FILES['tokens.scss']);
    assert.equal(normalizedSheet['tailwind.css'], DEFAULT_STYLESHEET_FILES['tailwind.css']);
  });
}
