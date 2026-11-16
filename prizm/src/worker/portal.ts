import type {
  AdminAccessSummary,
  Env,
  PortalIdeDraftMode,
} from '../types/prizm.ts';
import { hasProAccess, resolveUserIdentitySummary } from '../utils/plans.ts';
import { getAdminAccessForUser } from './admin.ts';
import { randomHex } from './auth.ts';
import {
  PORTAL_CATALOG_ITEMS,
  getPortalCatalogItem,
  toPublicCatalogSummary,
  toUnlockedCatalogSource,
  type PortalCatalogItemDefinition,
} from './portalCatalog.ts';

const MAX_DRAFT_FILE_BYTES = 65536;
const TEXT_ENCODER = new TextEncoder();

const DRAFT_MODE_ALLOWLIST: Record<PortalIdeDraftMode, ReadonlySet<string>> = {
  web: new Set(['index.html', 'styles.css', 'app.js']),
  stylesheet: new Set(['tokens.css', 'tokens.scss', 'tailwind.css']),
};

function portalJson(
  data: any,
  status: number = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return Response.json(data, { status, headers: extraHeaders });
}

function getPortalNowIso(env: Env): string {
  if (typeof env?.__PRIZM_TEST_NOW_ISO === 'string' && env.__PRIZM_TEST_NOW_ISO.trim()) {
    return env.__PRIZM_TEST_NOW_ISO.trim();
  }
  return new Date().toISOString();
}

async function parsePortalJsonBody(request: Request): Promise<any> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function listPaidPortalItemIds(db: any, userId: string): Promise<Set<string>> {
  if (!db || !userId) return new Set();
  const res = await db
    .prepare(
      `SELECT item_id
       FROM developer_purchases
       WHERE user_id = ? AND status = 'paid'`
    )
    .bind(userId)
    .all();
  const ids = new Set<string>();
  for (const row of res?.results || []) {
    if (row?.item_id) {
      ids.add(String(row.item_id));
    }
  }
  return ids;
}

async function isRefundedStripePurchase(
  db: any,
  stripeSessionId: string | null,
  stripePaymentIntentId: string | null
): Promise<boolean> {
  if (!db || (!stripeSessionId && !stripePaymentIntentId)) return false;
  const row: any = await db
    .prepare(
      `SELECT id, status, stripe_session_id, stripe_payment_intent_id
       FROM developer_purchases
       WHERE stripe_session_id = ?
          OR (stripe_payment_intent_id IS NOT NULL AND stripe_payment_intent_id = ?)
       LIMIT 1`
    )
    .bind(stripeSessionId || null, stripePaymentIntentId || null)
    .first();
  return Boolean(row && String(row.status) === 'refunded');
}

async function grantPortalPurchase(
  db: any,
  userId: string,
  item: PortalCatalogItemDefinition,
  stripeSessionId: string | null,
  stripePaymentIntentId: string | null,
  nowIso: string
): Promise<void> {
  const rowId = `pur_${randomHex(10)}`;
  await db
    .prepare(
      `INSERT INTO developer_purchases (id, user_id, item_id, price_cents, stripe_session_id, stripe_payment_intent_id, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'paid', ?)
       ON CONFLICT(user_id, item_id) DO UPDATE SET
         price_cents = excluded.price_cents,
         stripe_session_id = COALESCE(excluded.stripe_session_id, developer_purchases.stripe_session_id),
         stripe_payment_intent_id = COALESCE(excluded.stripe_payment_intent_id, developer_purchases.stripe_payment_intent_id),
         status = 'paid'`
    )
    .bind(
      rowId,
      userId,
      item.id,
      item.priceCents,
      stripeSessionId,
      stripePaymentIntentId,
      nowIso
    )
    .run();
}

async function resolvePortalEntitlementContext(
  env: Env,
  currentUser: any,
  adminAccess: AdminAccessSummary | null | undefined,
  nowIso: string
) {
  const resolvedAdmin =
    adminAccess !== undefined
      ? adminAccess
      : env?.DB
      ? await getAdminAccessForUser(env.DB, currentUser, nowIso)
      : null;

  const identity = resolveUserIdentitySummary(currentUser, env, nowIso, {
    adminRole: resolvedAdmin?.role || null,
  });
  const proAllUnlocked = hasProAccess(identity.entitlements);
  const purchasedSet = await listPaidPortalItemIds(env?.DB, String(currentUser.id));

  return {
    identity,
    proAllUnlocked,
    purchasedSet,
  };
}

function validateDraftPayload(body: any):
  | {
      ok: true;
      itemId: string;
      mode: PortalIdeDraftMode;
      files: Record<string, string>;
    }
  | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  if (body.itemId !== undefined && body.itemId !== null && typeof body.itemId !== 'string') {
    return { ok: false, error: 'Draft itemId must be a string when provided.' };
  }

  const rawItemId = typeof body.itemId === 'string' ? body.itemId.trim() : '';
  const itemId = rawItemId || '__scratch__';
  if (itemId !== '__scratch__' && !getPortalCatalogItem(itemId)) {
    return { ok: false, error: 'Unknown catalog itemId for IDE draft.' };
  }

  const mode = body.mode;
  if (mode !== 'web' && mode !== 'stylesheet') {
    return { ok: false, error: 'Draft mode must be "web" or "stylesheet".' };
  }

  const files = body.files;
  if (!files || typeof files !== 'object' || Array.isArray(files)) {
    return { ok: false, error: 'Draft files must be a key/value map.' };
  }

  const entries = Object.entries(files);
  if (entries.length === 0) {
    return { ok: false, error: 'Draft must include at least one file.' };
  }

  const allowedKeys = DRAFT_MODE_ALLOWLIST[mode as PortalIdeDraftMode];
  const sanitizedFiles: Record<string, string> = {};

  for (const [key, val] of entries) {
    if (!allowedKeys.has(key)) {
      return { ok: false, error: `Disallowed draft filename "${key}" for ${mode} mode.` };
    }
    if (typeof val !== 'string') {
      return { ok: false, error: `Draft file "${key}" must be a string.` };
    }
    if (val.length > MAX_DRAFT_FILE_BYTES || TEXT_ENCODER.encode(val).byteLength > MAX_DRAFT_FILE_BYTES) {
      return { ok: false, error: `Draft file "${key}" exceeds the 64 KiB limit.` };
    }
    sanitizedFiles[key] = val;
  }

  return {
    ok: true,
    itemId,
    mode,
    files: sanitizedFiles,
  };
}

function parseDraftRow(row: any) {
  if (!row) return null;
  let parsedFiles: Record<string, string> = {};
  try {
    const candidate = JSON.parse(String(row.files_json || '{}'));
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
      parsedFiles = candidate;
    }
  } catch {
    parsedFiles = {};
  }

  return {
    id: row.id,
    itemId: row.item_id,
    mode: row.mode,
    files: parsedFiles,
    updatedAt: row.updated_at,
  };
}

/**
 * Handles all authenticated `/api/portal/*` catalog, source-unlock, checkout, and IDE draft routes.
 */
export async function handlePortalRequest(
  request: Request,
  url: URL,
  env: Env,
  currentUser: any,
  adminAccess?: AdminAccessSummary | null
): Promise<Response> {
  if (!currentUser) {
    return portalJson(
      {
        ok: false,
        code: 'AUTH_REQUIRED',
        error: 'Sign in or create an account to access the Developer Portal.',
      },
      401
    );
  }

  if (!env?.DB) {
    return portalJson({ ok: false, error: 'Database is not bound.' }, 503);
  }

  const path = url.pathname;
  const method = request.method.toUpperCase();
  const nowIso = getPortalNowIso(env);
  const userId = String(currentUser.id);

  // 1. GET /api/portal/catalog
  if (path === '/api/portal/catalog' && method === 'GET') {
    const { identity, proAllUnlocked, purchasedSet } = await resolvePortalEntitlementContext(
      env,
      currentUser,
      adminAccess,
      nowIso
    );
    const items = PORTAL_CATALOG_ITEMS.map((item) =>
      toPublicCatalogSummary(item, proAllUnlocked || purchasedSet.has(item.id))
    );
    const purchasedItemIds = Array.from(purchasedSet);
    const unlockedCount = items.filter((item) => item.unlocked).length;

    return portalJson({
      ok: true,
      items,
      hasProAccess: proAllUnlocked,
      purchasedItemIds,
      effectivePlanLabel: identity.effectivePlanLabel,
      entitlements: {
        hasProAccess: proAllUnlocked,
        effectiveTier: identity.effectiveTier,
        effectivePlanLabel: identity.effectivePlanLabel,
        unlockedCount,
        totalCount: items.length,
        purchasedItemIds,
      },
    });
  }

  // 2. GET /api/portal/items/:id/source
  const sourceMatch = path.match(/^\/api\/portal\/items\/([^/]+)\/source$/);
  if (sourceMatch && method === 'GET') {
    let itemId = '';
    try {
      itemId = decodeURIComponent(sourceMatch[1]);
    } catch {
      return portalJson(
        { ok: false, code: 'INVALID_ITEM_ID', error: 'Malformed catalog item identifier.' },
        400
      );
    }

    const item = getPortalCatalogItem(itemId);
    if (!item) {
      return portalJson({ ok: false, code: 'ITEM_NOT_FOUND', error: 'Catalog item not found.' }, 404);
    }

    const { proAllUnlocked, purchasedSet } = await resolvePortalEntitlementContext(
      env,
      currentUser,
      adminAccess,
      nowIso
    );
    if (!proAllUnlocked && !purchasedSet.has(item.id)) {
      return portalJson(
        {
          ok: false,
          code: 'ENTITLEMENT_REQUIRED',
          error: 'Purchase this item or upgrade to Prizm Pro to view full source code.',
        },
        403
      );
    }

    const unlockedItem = toUnlockedCatalogSource(item);
    return portalJson({
      ok: true,
      item: unlockedItem,
      files: unlockedItem.files,
    });
  }

  // 3. POST /api/portal/checkout
  if (path === '/api/portal/checkout' && method === 'POST') {
    const body = await parsePortalJsonBody(request);
    const itemId = typeof body?.itemId === 'string' ? body.itemId.trim() : '';
    const item = getPortalCatalogItem(itemId);
    if (!item) {
      return portalJson({ ok: false, code: 'ITEM_NOT_FOUND', error: 'Catalog item not found.' }, 404);
    }

    const { proAllUnlocked, purchasedSet } = await resolvePortalEntitlementContext(
      env,
      currentUser,
      adminAccess,
      nowIso
    );
    if (proAllUnlocked || purchasedSet.has(item.id)) {
      return portalJson(
        {
          ok: false,
          code: 'ALREADY_UNLOCKED',
          error: 'This catalog item is already unlocked for your account.',
        },
        409
      );
    }

    const stripeKey = String(env?.STRIPE_SECRET_KEY || '').trim();
    if (stripeKey) {
      const encodedItem = encodeURIComponent(item.id);
      const form = new URLSearchParams();
      form.set('mode', 'payment');
      form.set(
        'success_url',
        `${url.origin}/developer-portal?checkout=success&item=${encodedItem}&session_id={CHECKOUT_SESSION_ID}`
      );
      form.set('cancel_url', `${url.origin}/developer-portal?checkout=canceled&item=${encodedItem}`);
      form.set('client_reference_id', userId);
      form.set('line_items[0][price_data][currency]', 'usd');
      form.set('line_items[0][price_data][unit_amount]', String(item.priceCents));
      form.set('line_items[0][price_data][product_data][name]', item.title);
      form.set('line_items[0][price_data][product_data][description]', item.tagline);
      form.set('line_items[0][quantity]', '1');
      form.set('metadata[type]', 'portal_item');
      form.set('metadata[userId]', userId);
      form.set('metadata[itemId]', item.id);
      form.set('payment_intent_data[metadata][type]', 'portal_item');
      form.set('payment_intent_data[metadata][userId]', userId);
      form.set('payment_intent_data[metadata][itemId]', item.id);
      if (typeof currentUser.email === 'string' && currentUser.email.trim()) {
        form.set('customer_email', currentUser.email.trim());
      }

      let stripeRes: Response;
      try {
        stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        });
      } catch {
        return portalJson(
          { ok: false, code: 'STRIPE_NETWORK_ERROR', error: 'Unable to reach Stripe API.' },
          502
        );
      }

      const sessionData: any = await stripeRes.json().catch(() => null);
      if (!stripeRes.ok || !sessionData?.url) {
        return portalJson(
          {
            ok: false,
            code: 'STRIPE_ERROR',
            error: sessionData?.error?.message || 'Unable to start Stripe checkout session.',
          },
          502
        );
      }

      return portalJson({
        ok: true,
        mode: 'stripe_redirect',
        checkoutUrl: sessionData.url,
        url: sessionData.url,
        sessionId: sessionData.id,
        itemId: item.id,
      });
    }

    if (body?.sandbox === false) {
      return portalJson(
        { ok: false, code: 'STRIPE_UNCONFIGURED', error: 'Stripe checkout is not configured.' },
        503
      );
    }

    await grantPortalPurchase(env.DB, userId, item, `sandbox_${randomHex(8)}`, null, nowIso);
    return portalJson({
      ok: true,
      mode: 'sandbox',
      unlocked: true,
      itemId: item.id,
    });
  }

  // 4. POST /api/portal/verify-session
  if (path === '/api/portal/verify-session' && method === 'POST') {
    const body = await parsePortalJsonBody(request);
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!sessionId) {
      return portalJson({ ok: false, error: 'sessionId is required.' }, 400);
    }

    const stripeKey = String(env?.STRIPE_SECRET_KEY || '').trim();
    if (!stripeKey) {
      return portalJson(
        { ok: false, code: 'STRIPE_UNCONFIGURED', error: 'Stripe is not configured on this server.' },
        503
      );
    }

    let stripeRes: Response;
    try {
      stripeRes = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${stripeKey}` },
        }
      );
    } catch {
      return portalJson(
        { ok: false, code: 'STRIPE_NETWORK_ERROR', error: 'Unable to reach Stripe API.' },
        502
      );
    }

    const sessionData: any = await stripeRes.json().catch(() => null);
    if (!stripeRes.ok || !sessionData?.id) {
      return portalJson(
        {
          ok: false,
          code: 'STRIPE_VERIFY_FAILED',
          error: sessionData?.error?.message || 'Unable to verify Stripe checkout session.',
        },
        400
      );
    }

    const meta = sessionData.metadata || {};
    const metaUserId = String(
      meta.userId || meta.user_id || sessionData.client_reference_id || ''
    ).trim();
    if (metaUserId !== userId) {
      return portalJson(
        { ok: false, code: 'FORBIDDEN', error: 'This checkout session belongs to another user.' },
        403
      );
    }

    if (meta.type !== 'portal_item') {
      return portalJson(
        {
          ok: false,
          code: 'INVALID_SESSION_TYPE',
          error: 'Checkout session is not a Developer Portal purchase.',
        },
        400
      );
    }

    if (
      sessionData.payment_status !== 'paid' &&
      sessionData.payment_status !== 'no_payment_required'
    ) {
      return portalJson(
        {
          ok: false,
          code: 'PAYMENT_INCOMPLETE',
          error: 'Stripe session payment has not completed yet.',
        },
        400
      );
    }

    const itemId = String(meta.itemId || meta.item_id || '').trim();
    const item = getPortalCatalogItem(itemId);
    if (!item) {
      return portalJson({ ok: false, code: 'ITEM_NOT_FOUND', error: 'Catalog item not found.' }, 404);
    }

    if (sessionData.currency && String(sessionData.currency).toLowerCase() !== 'usd') {
      return portalJson(
        { ok: false, code: 'INVALID_PAYMENT_CURRENCY', error: 'Unexpected payment currency.' },
        400
      );
    }

    const rawAmount = sessionData.amount_total;
    const amountTotal =
      rawAmount !== undefined && rawAmount !== null ? Number(rawAmount) : item.priceCents;
    if (!Number.isFinite(amountTotal) || amountTotal < item.priceCents) {
      return portalJson(
        { ok: false, code: 'INVALID_PAYMENT_AMOUNT', error: 'Paid amount is below item price.' },
        400
      );
    }

    const paymentIntentId =
      typeof sessionData.payment_intent === 'string'
        ? sessionData.payment_intent
        : sessionData.payment_intent?.id || null;

    if (await isRefundedStripePurchase(env.DB, sessionData.id, paymentIntentId)) {
      return portalJson(
        {
          ok: false,
          code: 'PURCHASE_REFUNDED',
          error: 'This checkout session was refunded and cannot be redeemed again.',
        },
        409
      );
    }

    await grantPortalPurchase(env.DB, userId, item, sessionData.id, paymentIntentId, nowIso);
    const paidIds = await listPaidPortalItemIds(env.DB, userId);

    return portalJson({
      ok: true,
      unlocked: true,
      itemId: item.id,
      purchasedItemIds: Array.from(paidIds),
    });
  }

  // 5. GET /api/portal/draft
  if (path === '/api/portal/draft' && method === 'GET') {
    const rawItemId = url.searchParams.get('itemId');
    const itemId = rawItemId && rawItemId.trim() ? rawItemId.trim() : '__scratch__';
    if (itemId !== '__scratch__' && !getPortalCatalogItem(itemId)) {
      return portalJson({ ok: false, error: 'Invalid itemId for IDE draft.' }, 400);
    }

    const row: any = await env.DB.prepare(
      `SELECT id, user_id, item_id, mode, files_json, updated_at
       FROM developer_ide_drafts
       WHERE user_id = ? AND item_id = ?
       ORDER BY updated_at DESC
       LIMIT 1`
    )
      .bind(userId, itemId)
      .first();

    return portalJson({
      ok: true,
      draft: parseDraftRow(row),
    });
  }

  // 6. PUT /api/portal/draft
  if (path === '/api/portal/draft' && method === 'PUT') {
    const body = await parsePortalJsonBody(request);
    const validated = validateDraftPayload(body);
    if (!validated.ok) {
      return portalJson({ ok: false, code: 'INVALID_DRAFT', error: validated.error }, 400);
    }

    const draftId = `draft_${randomHex(8)}`;
    const filesJson = JSON.stringify(validated.files);
    await env.DB.prepare(
      `INSERT INTO developer_ide_drafts (id, user_id, item_id, mode, files_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, item_id) DO UPDATE SET
         mode = excluded.mode,
         files_json = excluded.files_json,
         updated_at = excluded.updated_at`
    )
      .bind(draftId, userId, validated.itemId, validated.mode, filesJson, nowIso)
      .run();

    const storedRow: any = await env.DB.prepare(
      `SELECT id, user_id, item_id, mode, files_json, updated_at
       FROM developer_ide_drafts
       WHERE user_id = ? AND item_id = ?
       ORDER BY updated_at DESC
       LIMIT 1`
    )
      .bind(userId, validated.itemId)
      .first();

    return portalJson({
      ok: true,
      draft: parseDraftRow(storedRow) || {
        id: draftId,
        itemId: validated.itemId,
        mode: validated.mode,
        files: validated.files,
        updatedAt: nowIso,
      },
    });
  }

  return portalJson({ ok: false, error: 'Developer Portal route not found.' }, 404);
}

/**
 * Applies Stripe `checkout.session.completed` webhook when `metadata.type === 'portal_item'`.
 * Returns `true` if handled as a portal purchase (so caller skips subscription plan activation).
 */
export async function applyPortalWebhookSessionCompleted(
  session: any,
  env: Env,
  nowIso: string
): Promise<boolean> {
  const meta = session?.metadata || {};
  if (meta?.type !== 'portal_item') {
    return false;
  }

  if (
    session?.payment_status &&
    session.payment_status !== 'paid' &&
    session.payment_status !== 'no_payment_required'
  ) {
    return true;
  }

  const userId = String(meta.userId || meta.user_id || session?.client_reference_id || '').trim();
  const itemId = String(meta.itemId || meta.item_id || '').trim();
  const item = getPortalCatalogItem(itemId);

  if (userId && item && env?.DB) {
    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.payment_intent?.id || null;

    if (await isRefundedStripePurchase(env.DB, session.id || null, paymentIntentId)) {
      return true;
    }

    const userRow = await env.DB.prepare(`SELECT id FROM users WHERE id = ? LIMIT 1`)
      .bind(userId)
      .first();
    if (userRow) {
      await grantPortalPurchase(
        env.DB,
        String(userRow.id),
        item,
        session.id || null,
        paymentIntentId,
        nowIso
      );
    }
  }

  return true;
}

/**
 * Revokes single-item Developer Portal access when Stripe delivers a full `charge.refunded` event.
 */
export async function applyPortalWebhookChargeRefunded(charge: any, env: Env): Promise<boolean> {
  if (!env?.DB || !charge) return false;
  const paymentIntentId =
    typeof charge.payment_intent === 'string'
      ? charge.payment_intent.trim()
      : String(charge.payment_intent?.id || '').trim();
  if (!paymentIntentId) return false;

  const isFullRefund =
    Boolean(charge.refunded) ||
    (Number(charge.amount || 0) > 0 &&
      Number(charge.amount_refunded || 0) >= Number(charge.amount || 0));
  if (!isFullRefund) {
    return false;
  }

  const res: any = await env.DB.prepare(
    `UPDATE developer_purchases
     SET status = 'refunded'
     WHERE stripe_payment_intent_id = ?`
  )
    .bind(paymentIntentId)
    .run();

  return Number(res?.meta?.changes || 0) > 0;
}
