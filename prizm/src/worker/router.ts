import type {
  Env,
  UserProfile,
  AiQuotaState,
  PlanTier,
  AdminAccessSummary,
  FriendRequestRecord,
} from '../types/prizm.ts';
import {
  answerStudioAssistantMessage,
  scorePromptCreditCost,
  suggestHarmoniesForBase,
  synthesizeMoodPalette,
} from '../utils/prizmIntelligence.ts';
import { enhanceAssistantReplyWithCloudAi } from './aiBrain.ts';
import {
  contrastRatio,
  getAllColorFormats,
  normalizeHex,
} from '../utils/colorMath.ts';
import { formatCodeSnippet } from '../utils/codeFormatter.ts';
import { COLOR_CATALOG } from '../data/colorCatalog.ts';
import {
  DAILY_COOLDOWN_DAYS,
  getEligibleDailyCatalog,
  getDeterministicPreviewDailyColor,
  getDeterministicPreviewDailyPalette,
  pickUniformRandomColor,
  subtractDaysIso,
} from '../utils/dailyColor.ts';
import {
  PLAN_CATALOG,
  DEFAULT_ADMIN_USERNAME,
  getDefaultAdminPermissions,
  getTierEntitlements,
  isPermanentOwnerUsername,
  isRecurringTier,
  resolveEffectiveTier,
  resolveUserIdentitySummary,
} from '../utils/plans.ts';
import {
  hashPassword,
  makeSessionCookieHeader,
  parseSessionCookie,
  randomHex,
  sha256Hex,
  verifyPassword,
} from './auth.ts';
import {
  ensureDeveloperSchema,
  syncPermanentOwnerAdminRow,
  syncDefaultTeamAdminRows,
} from './schema.ts';
import {
  DEFAULT_SITE_CONTROLS,
  getAdminAccessForUser,
  getDailyColorMeta,
  getOrInitDailyPaletteState,
  getSiteControls,
  handleAdminRequest,
  listActivePublicAnnouncements,
} from './admin.ts';
import {
  applyPortalWebhookChargeRefunded,
  applyPortalWebhookSessionCompleted,
  handlePortalRequest,
} from './portal.ts';

const json = (data: any, status: number = 200, extraHeaders: Record<string, string> = {}): Response =>
  Response.json(data, { status, headers: extraHeaders });

async function parseJson(request: Request): Promise<any> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function safeDecodeUriComponent(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

function getNowIso(env?: Env): string {
  if (env && typeof env.__PRIZM_TEST_NOW_ISO === 'string' && env.__PRIZM_TEST_NOW_ISO.trim()) {
    return env.__PRIZM_TEST_NOW_ISO.trim();
  }
  return new Date().toISOString();
}

function getUsageDate(env?: Env): string {
  return getNowIso(env).slice(0, 10);
}

const PURCHASABLE_PLANS = new Set<string>([
  'plus_monthly',
  'plus_yearly',
  'plus_lifetime',
  'pro_monthly',
  'pro_yearly',
  'pro_lifetime',
  'premium_monthly',
  'premium_lifetime',
]);

function computePlanExpiry(planId: string, nowIso: string): string | null {
  const nowMs = Date.parse(nowIso) || Date.now();
  if (planId === 'plus_monthly' || planId === 'pro_monthly' || planId === 'premium_monthly') {
    return new Date(nowMs + 31 * 24 * 60 * 60 * 1000).toISOString();
  }
  if (planId === 'plus_yearly' || planId === 'pro_yearly') {
    return new Date(nowMs + 366 * 24 * 60 * 60 * 1000).toISOString();
  }
  return null;
}

function readRawPreferences(userRow: any): Record<string, any> {
  try {
    return JSON.parse(userRow?.preferences_json || '{}') || {};
  } catch {
    return {};
  }
}

function stripInternalPreferences(prefs: Record<string, any>): Record<string, any> {
  const {
    _billing: _internalBilling,
    _verification: _internalVerification,
    _passwordReset: _internalPasswordReset,
    ...publicPrefs
  } = prefs || {};
  return publicPrefs;
}

function isValidEmailAddress(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function parseSenderIdentity(rawFrom?: string): { name: string; email: string } {
  const trimmed = String(rawFrom || '').trim();
  const angleMatch = trimmed.match(/^(.+?)\s*<([^<>@\s]+@[^<>@\s]+)>$/);
  if (angleMatch) {
    const cleanName = angleMatch[1].trim().replace(/^["']|["']$/g, '') || 'Prizm Studio';
    return { name: cleanName, email: angleMatch[2].trim() };
  }
  return { name: 'Prizm Studio', email: trimmed };
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateSixDigitOtp(): string {
  const limit = Math.floor(0x100000000 / 900000) * 900000;
  const buf = new Uint32Array(1);
  let n = 0;
  do {
    crypto.getRandomValues(buf);
    n = buf[0];
  } while (n >= limit);
  return String(100000 + (n % 900000));
}

function buildVerificationEmailContent(username: string, code: string): {
  subject: string;
  textContent: string;
  htmlContent: string;
} {
  const safeUser = escapeHtml(username);
  const subject = `${code} is your Prizm verification code`;
  const textContent = `Hi @${username},\n\nYour 6-digit Prizm verification code is: ${code}\n\nThis code expires in 10 minutes. If you did not request this email, you can safely ignore it.\n\n— Prizm Labs`;
  const htmlContent = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#0f1016;color:#ececf1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:460px;margin:0 auto;background:#171923;border:1px solid #2b2f42;border-radius:16px;padding:28px;">
      <div style="font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#a78bfa;">Prizm Color Studio</div>
      <h1 style="margin:10px 0 8px;font-size:20px;line-height:1.3;color:#ffffff;">Verify your email address</h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#b4b8c8;">
        Hi @${safeUser}, enter this 6-digit verification code in Prizm Profile Studio:
      </p>
      <div style="background:#0f1016;border:1px solid #3c366b;border-radius:12px;padding:16px;text-align:center;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:30px;font-weight:800;letter-spacing:0.25em;color:#c4b5fd;">
        ${code}
      </div>
      <p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#8e93a8;">
        This code expires in 10 minutes. If you didn't request this verification email, you can safely ignore it.
      </p>
    </div>
  </body>
</html>`;
  return { subject, textContent, htmlContent };
}

function buildPasswordResetEmailContent(username: string, code: string): {
  subject: string;
  textContent: string;
  htmlContent: string;
} {
  const safeUser = escapeHtml(username);
  const subject = `${code} is your Prizm password reset code`;
  const textContent = `Hi @${username},\n\nYour 6-digit Prizm password reset code is: ${code}\n\nThis code expires in 10 minutes. If you did not request a password reset, you can safely ignore this email.\n\n— Prizm Labs`;
  const htmlContent = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#0f1016;color:#ececf1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:460px;margin:0 auto;background:#171923;border:1px solid #2b2f42;border-radius:16px;padding:28px;">
      <div style="font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#a78bfa;">Prizm Color Studio</div>
      <h1 style="margin:10px 0 8px;font-size:20px;line-height:1.3;color:#ffffff;">Reset your password</h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#b4b8c8;">
        Hi @${safeUser}, enter this 6-digit code to reset your Prizm password:
      </p>
      <div style="background:#0f1016;border:1px solid #3c366b;border-radius:12px;padding:16px;text-align:center;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:30px;font-weight:800;letter-spacing:0.25em;color:#c4b5fd;">
        ${code}
      </div>
      <p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#8e93a8;">
        This code expires in 10 minutes. If you didn't request a password reset, you can safely ignore this email.
      </p>
    </div>
  </body>
</html>`;
  return { subject, textContent, htmlContent };
}

function maskEmailAddress(email: string): string {
  const trimmed = String(email || '').trim().toLowerCase();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return trimmed;
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  return `${local.charAt(0)}***@${domain}`;
}

async function sendTransactionalEmail(
  toEmail: string,
  recipientName: string,
  subject: string,
  textContent: string,
  htmlContent: string,
  env: Env,
  failureContext: string = 'transactional email'
): Promise<{ ok: boolean; status: number; error?: string }> {
  const sender = parseSenderIdentity(env.EMAIL_FROM);
  if (!sender.email || !isValidEmailAddress(sender.email)) {
    return {
      ok: false,
      status: 500,
      error: 'Email sender address (EMAIL_FROM) is not configured on the server.',
    };
  }

  const hasBrevo = Boolean(env.BREVO_API_KEY && !String(env.BREVO_API_KEY).includes('placeholder'));

  if (hasBrevo) {
    try {
      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'api-key': String(env.BREVO_API_KEY),
        },
        body: JSON.stringify({
          sender: { name: sender.name, email: sender.email },
          to: [{ email: toEmail, name: recipientName }],
          subject,
          textContent,
          htmlContent,
        }),
      });
      if (!brevoRes.ok) {
        return { ok: false, status: 502, error: `Failed to deliver ${failureContext} via Brevo.` };
      }
      return { ok: true, status: 200 };
    } catch {
      return { ok: false, status: 502, error: 'Failed to connect to Brevo email delivery service.' };
    }
  }

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${String(env.RESEND_API_KEY)}`,
      },
      body: JSON.stringify({
        from: `${sender.name} <${sender.email}>`,
        to: [toEmail],
        subject,
        text: textContent,
        html: htmlContent,
      }),
    });
    if (!resendRes.ok) {
      return { ok: false, status: 502, error: `Failed to deliver ${failureContext} via Resend.` };
    }
    return { ok: true, status: 200 };
  } catch {
    return { ok: false, status: 502, error: 'Failed to connect to Resend email delivery service.' };
  }
}

async function dispatchVerificationEmail(
  toEmail: string,
  username: string,
  code: string,
  env: Env
): Promise<{ ok: boolean; status: number; error?: string }> {
  const { subject, textContent, htmlContent } = buildVerificationEmailContent(username, code);
  return sendTransactionalEmail(toEmail, username, subject, textContent, htmlContent, env, 'verification email');
}

async function cancelStripeSubscriptionIfPresent(stripeSecretKey: string | undefined, subscriptionId: string | null | undefined): Promise<void> {
  if (!stripeSecretKey || !subscriptionId) return;
  try {
    await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${stripeSecretKey}`,
      },
    });
  } catch {
    // Non-fatal if subscription was already canceled in Stripe
  }
}

async function activateUserPlan(
  env: Env,
  userRow: any,
  planId: PlanTier,
  billingMetaPatch: Record<string, any> = {},
  nowIso: string = getNowIso(env)
): Promise<void> {
  const rawPrefs = readRawPreferences(userRow);
  const existingBilling = (rawPrefs._billing && typeof rawPrefs._billing === 'object') ? rawPrefs._billing : {};
  const oldSubId = existingBilling.stripeSubscriptionId;
  const newSubId = billingMetaPatch.stripeSubscriptionId;

  if (oldSubId && oldSubId !== newSubId && (newSubId || !isRecurringTier(planId))) {
    await cancelStripeSubscriptionIfPresent(env.STRIPE_SECRET_KEY, oldSubId);
  }

  const expiresAt = computePlanExpiry(planId, nowIso);
  if (expiresAt) {
    await env.DB.prepare(`UPDATE users SET plan_tier = ?, premium_expires_at = ? WHERE id = ?`)
      .bind(planId, expiresAt, userRow.id)
      .run();
  } else {
    await env.DB.prepare(`UPDATE users SET plan_tier = ?, premium_expires_at = NULL WHERE id = ?`)
      .bind(planId, userRow.id)
      .run();
  }

  if (Object.keys(billingMetaPatch).length > 0) {
    const mergedPrefs = {
      ...rawPrefs,
      _billing: {
        ...existingBilling,
        ...billingMetaPatch,
        updatedAt: nowIso,
      },
    };
    await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
      .bind(JSON.stringify(mergedPrefs), userRow.id)
      .run();
  }
}

async function verifyStripeWebhookSignature(
  rawBody: string,
  sigHeader: string,
  webhookSecret: string,
  nowIso: string = new Date().toISOString()
): Promise<boolean> {
  if (!sigHeader || !webhookSecret) return false;
  const parts = sigHeader.split(',').map((p) => p.trim());
  const tPart = parts.find((p) => p.startsWith('t='));
  const v1Parts = parts.filter((p) => p.startsWith('v1='));
  if (!tPart || v1Parts.length === 0) return false;

  const timestamp = tPart.slice(2);
  const tsSec = Number(timestamp);
  if (!Number.isFinite(tsSec) || tsSec <= 0) return false;

  const nowMs = Date.parse(nowIso) || Date.now();
  const nowSec = Math.floor(nowMs / 1000);
  if (Math.abs(nowSec - tsSec) > 300) {
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(signedPayload));
  const expectedHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return v1Parts.some((v) => v.slice(3).toLowerCase() === expectedHex.toLowerCase());
}

function sanitizeUserRow(
  row: any,
  env: any = {},
  nowIso: string = new Date().toISOString(),
  adminAccess?: AdminAccessSummary | null
): UserProfile | null {
  if (!row) return null;
  let socials = { instagram: '', dribbble: '', twitter: '', website: '' };
  try {
    socials = { ...socials, ...(JSON.parse(row.socials_json || '{}') || {}) };
  } catch {
    // ignore malformed json
  }

  const preferences = readRawPreferences(row);
  const publicPreferences = stripInternalPreferences(preferences);

  const effectiveTier = resolveEffectiveTier(row, env, nowIso);
  const isOwner = effectiveTier === 'owner';

  let resolvedAdminAccess = adminAccess;
  if (resolvedAdminAccess === undefined) {
    if (isPermanentOwnerUsername(row.username)) {
      resolvedAdminAccess = {
        role: 'owner',
        permissions: getDefaultAdminPermissions('owner'),
        isPermanentOwner: true,
        customBadge: null,
        customBadgeLabel: null,
      };
    } else {
      resolvedAdminAccess = null;
    }
  }

  const summary = resolveUserIdentitySummary(row, env, nowIso, {
    adminRole: resolvedAdminAccess?.role || null,
    customBadge: resolvedAdminAccess?.customBadge ?? row.custom_badge ?? null,
    customBadgeLabel: resolvedAdminAccess?.customBadgeLabel ?? row.custom_badge_label ?? null,
  });

  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    email: row.email || '',
    phone: row.phone || '',
    authProvider: row.auth_provider || 'local',
    verifiedEmail: Boolean(row.verified_email),
    verifiedPhone: Boolean(row.verified_phone),
    bio: row.bio || '',
    avatarDataUrl: row.avatar_data_url || '',
    socials,
    preferences: publicPreferences,
    planTier: summary.effectiveTier,
    entitlements: summary.entitlements,
    premiumExpiresAt: row.premium_expires_at || null,
    createdAt: row.created_at,
    isOwner: summary.isOwner,
    isAdmin: summary.isAdmin,
    isModerator: summary.isModerator,
    isPro: summary.isPro,
    badge: summary.badge,
    customBadge: summary.customBadge,
    customBadgeLabel: summary.customBadgeLabel,
    effectivePlanLabel: summary.effectivePlanLabel,
    adminAccess: resolvedAdminAccess,
  };
}

async function loadActionableFriendRequest(
  db: any,
  reqId: string,
  actorId: string,
  actorRole: 'recipient_id' | 'sender_id',
  forbiddenMessage: string,
  conflictMessage: string
): Promise<{ ok: true; row: any } | { ok: false; response: Response }> {
  const reqRow = await db.prepare(`SELECT * FROM friend_requests WHERE id = ? LIMIT 1`).bind(reqId).first();
  if (!reqRow) {
    return { ok: false, response: json({ ok: false, error: 'Friend request not found.' }, 404) };
  }
  if (reqRow[actorRole] !== actorId) {
    return { ok: false, response: json({ ok: false, error: forbiddenMessage }, 403) };
  }
  if (reqRow.status !== 'pending') {
    return { ok: false, response: json({ ok: false, error: conflictMessage }, 409) };
  }
  return { ok: true, row: reqRow };
}

async function resolveStaleFriendRequestError(
  db: any,
  reqId: string,
  conflictMessage: string
): Promise<Response> {
  const latest = await db.prepare(`SELECT id FROM friend_requests WHERE id = ? LIMIT 1`).bind(reqId).first();
  if (!latest) {
    return json({ ok: false, error: 'Friend request not found.' }, 404);
  }
  return json({ ok: false, error: conflictMessage }, 409);
}

function sanitizePublicAuthor(row: any, env: any = {}, nowIso: string = new Date().toISOString()): Record<string, any> {
  const summary = resolveUserIdentitySummary(row, env, nowIso, {
    adminRole: row.admin_role ?? row.author_admin_role ?? null,
    customBadge: row.custom_badge ?? row.author_custom_badge ?? null,
    customBadgeLabel: row.custom_badge_label ?? row.author_custom_badge_label ?? null,
  });
  return {
    id: row.peer_id || row.id,
    username: row.username,
    displayName: row.display_name,
    avatarDataUrl: row.avatar_data_url || '',
    bio: row.bio || '',
    planTier: summary.effectiveTier,
    isPro: summary.isPro,
    badge: summary.badge,
    isOwner: summary.isOwner,
    isAdmin: summary.isAdmin,
    isModerator: summary.isModerator,
    customBadge: summary.customBadge,
    customBadgeLabel: summary.customBadgeLabel,
    effectivePlanLabel: summary.effectivePlanLabel,
  };
}

function mapFriendRequestRow(
  row: any,
  env: any = {},
  nowIso: string = new Date().toISOString()
): FriendRequestRecord {
  const peer = sanitizePublicAuthor(row, env, nowIso);
  return {
    ...peer,
    id: row.req_id || row.id,
    peerId: row.peer_id || peer.id,
    senderId: row.sender_id,
    recipientId: row.recipient_id,
    status: row.status,
    createdAt: row.created_at,
    respondedAt: row.responded_at ?? null,
  } as FriendRequestRecord;
}

async function getSessionUser(request: Request, env: Env): Promise<any> {
  if (!env?.DB) return null;
  const token = parseSessionCookie(request);
  if (!token) return null;
  const tokenHash = await sha256Hex(token + (env.SESSION_SECRET || ''));
  const nowIso = getNowIso(env);
  const row = await env.DB.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1`
  )
    .bind(tokenHash, nowIso)
    .first();
  if (row && row.suspended_at) {
    try {
      await env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
    } catch {
      // ignore
    }
    return null;
  }
  return row || null;
}

async function createUserSession(userId: string, env: Env, url: string): Promise<string> {
  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken + (env.SESSION_SECRET || ''));
  const now = new Date(Date.parse(getNowIso(env)) || Date.now());
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  await env.DB.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`
  )
    .bind(tokenHash, userId, expires.toISOString(), now.toISOString())
    .run();
  return makeSessionCookieHeader(rawToken, url, false);
}

async function getUserAiQuota(userId: string, tier: string, entitlements: any, env: Env): Promise<AiQuotaState> {
  const usageDate = getUsageDate(env);
  if (entitlements.unlimited) {
    return {
      usageDate,
      creditsUsed: 0,
      creditsRemaining: Infinity,
      dailyLimit: Infinity,
      freeMoodUsesRemaining: Infinity,
      moodUses: 0,
      unlimited: true,
    };
  }

  const row = await env.DB.prepare(
    `SELECT credits_used, mood_uses FROM ai_daily_usage WHERE user_id = ? AND usage_date = ? LIMIT 1`
  )
    .bind(userId, usageDate)
    .first();

  const creditsUsed = Number(row?.credits_used || 0);
  const moodUses = Number(row?.mood_uses || 0);
  const dailyLimit = entitlements.dailyAiCredits;
  const creditsRemaining = Math.max(0, dailyLimit - creditsUsed);
  const freeMoodUsesRemaining = entitlements.unlimitedMoodUses
    ? Infinity
    : Math.max(0, entitlements.dailyFreeMoodUses - moodUses);

  return {
    usageDate,
    creditsUsed,
    creditsRemaining,
    dailyLimit,
    freeMoodUsesRemaining,
    moodUses,
    unlimited: false,
  };
}

async function loadUserBundle(userRow: any, env: Env): Promise<any> {
  const uid = userRow.id;
  const nowIso = getNowIso(env);

  const [colorsRes, palettesRes, friendsRes, incomingReqRes, outgoingReqRes, pmRes, adminAccess, siteStatus] = await Promise.all([
    env.DB.prepare(`SELECT * FROM saved_colors WHERE user_id = ? ORDER BY created_at DESC`).bind(uid).all(),
    env.DB.prepare(`SELECT * FROM saved_palettes WHERE user_id = ? ORDER BY updated_at DESC`).bind(uid).all(),
    env.DB.prepare(
      `SELECT u.id, u.username, u.display_name, u.avatar_data_url, u.bio, u.plan_tier, u.premium_expires_at, u.email, au.role AS admin_role, au.custom_badge, au.custom_badge_label FROM friends f JOIN users u ON u.id = f.friend_id LEFT JOIN admin_users au ON au.user_id = u.id WHERE f.user_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f.friend_id AND f2.friend_id = f.user_id) ORDER BY f.created_at DESC`
    )
      .bind(uid)
      .all(),
    env.DB.prepare(
      `SELECT fr.id AS req_id, fr.sender_id, fr.recipient_id, fr.status, fr.created_at, fr.responded_at, u.id AS peer_id, u.username, u.display_name, u.avatar_data_url, u.bio, u.plan_tier, u.premium_expires_at, u.email, au.role AS admin_role, au.custom_badge, au.custom_badge_label FROM friend_requests fr JOIN users u ON u.id = fr.sender_id LEFT JOIN admin_users au ON au.user_id = u.id WHERE fr.recipient_id = ? AND fr.status = 'pending' ORDER BY fr.created_at DESC`
    )
      .bind(uid)
      .all(),
    env.DB.prepare(
      `SELECT fr.id AS req_id, fr.sender_id, fr.recipient_id, fr.status, fr.created_at, fr.responded_at, u.id AS peer_id, u.username, u.display_name, u.avatar_data_url, u.bio, u.plan_tier, u.premium_expires_at, u.email, au.role AS admin_role, au.custom_badge, au.custom_badge_label FROM friend_requests fr JOIN users u ON u.id = fr.recipient_id LEFT JOIN admin_users au ON au.user_id = u.id WHERE fr.sender_id = ? AND fr.status = 'pending' ORDER BY fr.created_at DESC`
    )
      .bind(uid)
      .all(),
    env.DB.prepare(
      `SELECT id, method_type, label, brand, last4, exp_month, exp_year, created_at FROM saved_payment_methods WHERE user_id = ? ORDER BY created_at DESC`
    )
      .bind(uid)
      .all(),
    env?.DB ? getAdminAccessForUser(env.DB, userRow, nowIso) : Promise.resolve(null),
    getSiteControls(env?.DB),
  ]);

  const savedColors = (colorsRes.results || []).map((c: any) => {
    let meta = {};
    try {
      meta = JSON.parse(c.meta_json || '{}');
    } catch {
      meta = {};
    }
    return { id: c.id, hex: c.hex, name: c.name, meta, createdAt: c.created_at };
  });

  const savedPalettes = (palettesRes.results || []).map((p: any) => {
    let colors: string[] = [];
    try {
      colors = JSON.parse(p.colors_json || '[]');
    } catch {
      colors = [];
    }
    return { id: p.id, name: p.name, colors, createdAt: p.created_at, updatedAt: p.updated_at };
  });

  const friends = (friendsRes.results || []).map((f: any) => sanitizePublicAuthor(f, env, nowIso));
  const friendRequests = {
    incoming: (incomingReqRes.results || []).map((r: any) => mapFriendRequestRow(r, env, nowIso)),
    outgoing: (outgoingReqRes.results || []).map((r: any) => mapFriendRequestRow(r, env, nowIso)),
  };

  const savedPaymentMethods = (pmRes.results || []).map((m: any) => ({
    id: m.id,
    methodType: m.method_type,
    label: m.label,
    brand: m.brand,
    last4: m.last4,
    expMonth: m.exp_month,
    expYear: m.exp_year,
    createdAt: m.created_at,
  }));

  const identity = resolveUserIdentitySummary(userRow, env, nowIso, {
    adminRole: adminAccess?.role || null,
    customBadge: adminAccess?.customBadge ?? null,
    customBadgeLabel: adminAccess?.customBadgeLabel ?? null,
  });
  const aiQuota = await getUserAiQuota(uid, identity.effectiveTier, identity.entitlements, env);
  const user = sanitizeUserRow(userRow, env, nowIso, adminAccess);
  if (user) {
    user.aiQuota = aiQuota;
    user.savedPaymentMethods = savedPaymentMethods;
    user.adminAccess = adminAccess;
  }

  return {
    user,
    savedColors,
    savedPalettes,
    friends,
    friendRequests,
    savedPaymentMethods,
    aiQuota,
    siteStatus,
  };
}

function mapPostRow(r: any, env: any = {}, nowIso: string = new Date().toISOString()): any {
  let colors: string[] = [];
  let tags: string[] = [];
  try {
    colors = JSON.parse(r.colors_json || '[]');
  } catch {
    colors = [];
  }
  try {
    tags = JSON.parse(r.tags_json || '[]');
  } catch {
    tags = [];
  }
  const authorSummary = resolveUserIdentitySummary(
    {
      username: r.author_username,
      email: r.author_email,
      plan_tier: r.author_plan_tier,
      premium_expires_at: r.author_premium_expires_at,
      author_admin_role: r.author_admin_role,
      author_custom_badge: r.author_custom_badge,
      author_custom_badge_label: r.author_custom_badge_label,
    },
    env,
    nowIso
  );
  return {
    id: r.id,
    kind: r.kind,
    title: r.title,
    caption: r.caption,
    colors,
    tags,
    imageDataUrl: r.image_data_url || null,
    codeSnippet: r.code_snippet || null,
    codeLanguage: r.code_language || null,
    createdAt: r.created_at,
    author: {
      id: r.author_id,
      username: r.author_username,
      displayName: r.author_display_name,
      avatarDataUrl: r.author_avatar || '',
      planTier: authorSummary.effectiveTier,
      isPro: authorSummary.isPro,
      badge: authorSummary.badge,
      isOwner: authorSummary.isOwner,
      isAdmin: authorSummary.isAdmin,
      isModerator: authorSummary.isModerator,
      customBadge: authorSummary.customBadge,
      customBadgeLabel: authorSummary.customBadgeLabel,
      effectivePlanLabel: authorSummary.effectivePlanLabel,
    },
    likeCount: Number(r.like_count || 0),
    saveCount: Number(r.save_count || 0),
    likedByMe: Boolean(r.liked_by_me),
    savedByMe: Boolean(r.saved_by_me),
  };
}

export async function handleApiRequest(request: Request, env: Env = {} as Env, ctx?: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (env?.DB) {
    try {
      await ensureDeveloperSchema(env.DB, getNowIso(env));
    } catch {
      // Safe fallback if D1 bootstrap throws
    }
  }

  // 1. Health Endpoint
  if (path === '/api/health' && method === 'GET') {
    return json({
      ok: true,
      d1Bound: Boolean(env?.DB),
      engine: 'cloudflare-workers-prizm',
      timestamp: getNowIso(env),
    });
  }

  // Public Site Status endpoint
  if (path === '/api/site-status' && method === 'GET') {
    return json({ ok: true, siteStatus: await getSiteControls(env?.DB) });
  }

  // Pre-load session user if available so AI endpoints & guest fallbacks can meter accurately
  const currentUser = await getSessionUser(request, env);
  const nowIso = getNowIso(env);

  let siteStatus = DEFAULT_SITE_CONTROLS;
  let adminAccess: AdminAccessSummary | null = null;
  if (env?.DB) {
    siteStatus = await getSiteControls(env.DB);
    if (currentUser) {
      adminAccess = await getAdminAccessForUser(env.DB, currentUser, nowIso);
    }
  }

  // Ensure unauthenticated Developer Portal requests return 401 AUTH_REQUIRED before freeze checks
  if ((path === '/api/portal' || path.startsWith('/api/portal/')) && !currentUser) {
    return handlePortalRequest(request, url, env, null, null);
  }

  // Server-side enforcement when env.DB exists
  if (env?.DB) {
    const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
    const isExemptFromFreeze =
      path === '/api/auth/login' ||
      path === '/api/auth/logout' ||
      path === '/api/auth/forgot-password' ||
      path === '/api/auth/reset-password' ||
      path === '/api/billing/webhook';

    if (isMutating && !isExemptFromFreeze && siteStatus.siteFrozen && !adminAccess) {
      return json({ ok: false, code: 'SITE_FROZEN', error: siteStatus.freezeMessage }, 503);
    }

    if (!adminAccess) {
      if (siteStatus.disableRegistrations && path === '/api/auth/register' && method === 'POST') {
        return json(
          { ok: false, code: 'REGISTRATIONS_PAUSED', error: 'New account registrations are temporarily paused.' },
          503
        );
      }
      if (siteStatus.disablePosting && path === '/api/posts' && method === 'POST') {
        return json(
          { ok: false, code: 'POSTING_PAUSED', error: 'New Community Feed posts are temporarily paused.' },
          503
        );
      }
      if (siteStatus.disableAiStudio && path === '/api/ai-colors' && method === 'POST') {
        return json(
          { ok: false, code: 'AI_PAUSED', error: 'Prizm AI generation is temporarily paused.' },
          503
        );
      }
    }
  }

  // Admin Engine Delegation
  if (path === '/api/admin' || path.startsWith('/api/admin/')) {
    return handleAdminRequest(request, path, method, env, currentUser, nowIso);
  }

  // Developer Portal Engine Delegation
  if (path === '/api/portal' || path.startsWith('/api/portal/')) {
    return handlePortalRequest(request, url, env, currentUser, adminAccess);
  }

  // 2. Daily Color Endpoint (GET /api/daily-color)
  if (path === '/api/daily-color' && method === 'GET') {
    const todayIso = getUsageDate(env);
    const nowIso = getNowIso(env);

    if (!env?.DB) {
      const fallbackColor = getDeterministicPreviewDailyColor(COLOR_CATALOG, todayIso);
      const formats = fallbackColor ? getAllColorFormats(fallbackColor.hex) : null;
      return json({
        ok: true,
        offline: true,
        today: {
          pickDate: todayIso,
          hex: fallbackColor?.hex || '#8B75C9',
          name: fallbackColor?.name || 'Prizm Purple',
          createdAt: nowIso,
          catalog: fallbackColor,
          formats,
          whiteContrast: fallbackColor ? Number(contrastRatio(fallbackColor.hex, '#FFFFFF').toFixed(2)) : 4.5,
          blackContrast: fallbackColor ? Number(contrastRatio(fallbackColor.hex, '#000000').toFixed(2)) : 4.5,
          resetAt: null,
          resetCount: 0,
          isManualOverride: false,
        },
        recentPicks: [],
        stats: {
          totalCount: COLOR_CATALOG.length,
          eligibleCount: COLOR_CATALOG.length,
          blockedCount: 0,
          cooldownDays: DAILY_COOLDOWN_DAYS,
        },
        resetAt: null,
        resetCount: 0,
        isManualOverride: false,
      });
    }

    const meta = await getDailyColorMeta(env.DB);
    const isManualOverride = Boolean(meta?.override_pick_date === todayIso && meta?.override_hex);
    const resetToday = Boolean(meta?.reset_at && String(meta.reset_at).startsWith(todayIso));
    const resetAt = resetToday ? meta.reset_at : null;
    const resetCount = resetToday ? Number(meta?.reset_count || 0) : 0;

    let todayRow: any = null;
    if (isManualOverride) {
      await env.DB.prepare(
        `INSERT INTO daily_color_history (pick_date, hex, name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(pick_date) DO UPDATE SET hex = excluded.hex, name = excluded.name, created_at = excluded.created_at`
      )
        .bind(todayIso, meta.override_hex, meta.override_name || 'Custom Color', nowIso)
        .run();

      todayRow = {
        pick_date: todayIso,
        hex: meta.override_hex,
        name: meta.override_name || 'Custom Color',
        created_at: nowIso,
      };
    } else {
      todayRow = await env.DB.prepare(
        `SELECT pick_date, hex, name, created_at FROM daily_color_history WHERE pick_date = ? LIMIT 1`
      )
        .bind(todayIso)
        .first();
    }

    const cutoffDate = subtractDaysIso(todayIso, DAILY_COOLDOWN_DAYS);

    if (!todayRow) {
      // Prior picks strictly before today in the cooldown window
      const priorHistory = await env.DB.prepare(
        `SELECT pick_date, hex, name FROM daily_color_history WHERE pick_date > ? AND pick_date < ? ORDER BY pick_date DESC`
      )
        .bind(cutoffDate, todayIso)
        .all();

      const { eligible } = getEligibleDailyCatalog(
        COLOR_CATALOG,
        priorHistory.results || [],
        todayIso,
        DAILY_COOLDOWN_DAYS
      );

      const pool = eligible.length > 0 ? eligible : COLOR_CATALOG;
      const chosen = pickUniformRandomColor(pool);
      await env.DB.prepare(
        `INSERT OR IGNORE INTO daily_color_history (pick_date, hex, name, created_at) VALUES (?, ?, ?, ?)`
      )
        .bind(todayIso, chosen.hex, chosen.name, nowIso)
        .run();

      todayRow = await env.DB.prepare(
        `SELECT pick_date, hex, name, created_at FROM daily_color_history WHERE pick_date = ? LIMIT 1`
      )
        .bind(todayIso)
        .first();
    }

    // Now todayRow is guaranteed to exist; query full cooldown history so cold & warm counts are 100% consistent
    const historyRes = await env.DB.prepare(
      `SELECT pick_date, hex, name FROM daily_color_history WHERE pick_date > ? ORDER BY pick_date DESC`
    )
      .bind(cutoffDate)
      .all();

    const { eligible, blockedHexes } = getEligibleDailyCatalog(
      COLOR_CATALOG,
      historyRes.results || [],
      todayIso,
      DAILY_COOLDOWN_DAYS
    );

    const recentRes = await env.DB.prepare(
      `SELECT pick_date, hex, name, created_at FROM daily_color_history WHERE pick_date <= ? ORDER BY pick_date DESC LIMIT 14`
    )
      .bind(todayIso)
      .all();

    const hex = todayRow?.hex || '#8B75C9';
    const name = todayRow?.name || 'Daily Color';
    const catalogEntry = COLOR_CATALOG.find((c) => normalizeHex(c.hex) === normalizeHex(hex)) || {
      hex,
      name,
      family: 'Daily',
    };
    const formats = getAllColorFormats(hex);
    const whiteContrast = contrastRatio(hex, '#FFFFFF');
    const blackContrast = contrastRatio(hex, '#000000');

    return json({
      ok: true,
      today: {
        pickDate: todayRow?.pick_date || todayIso,
        hex,
        name,
        createdAt: todayRow?.created_at || nowIso,
        catalog: catalogEntry,
        formats,
        whiteContrast: Number(whiteContrast.toFixed(2)),
        blackContrast: Number(blackContrast.toFixed(2)),
        resetAt,
        resetCount,
        isManualOverride,
      },
      recentPicks: (recentRes.results || []).map((r: any) => ({
        pickDate: r.pick_date,
        hex: r.hex,
        name: r.name,
        createdAt: r.created_at,
      })),
      stats: {
        totalCount: COLOR_CATALOG.length,
        eligibleCount: eligible.length,
        blockedCount: blockedHexes.size,
        cooldownDays: DAILY_COOLDOWN_DAYS,
      },
      resetAt,
      resetCount,
      isManualOverride,
    });
  }

  // 2b. Palette of the Day (Public Shared Endpoint)
  if (path === '/api/daily-palette' && method === 'GET') {
    const todayIso = getUsageDate(env);
    const nowIso = getNowIso(env);
    if (!env?.DB) {
      const preview = getDeterministicPreviewDailyPalette(COLOR_CATALOG, todayIso);
      const fallbackPick = {
        id: `dp_preview_${todayIso}`,
        title: preview.title,
        colors: preview.colors.map((c) => ({
          hex: c.hex,
          name: c.name,
          family: c.family,
        })),
        createdAt: nowIso,
        isManualOverride: false,
        resetCount: 0,
      };
      return json({
        ok: true,
        offline: true,
        today: fallbackPick,
        history: [fallbackPick],
      });
    }
    const state = await getOrInitDailyPaletteState(env.DB, nowIso);
    return json({
      ok: true,
      today: state.current,
      history: state.history,
    });
  }

  // 3. Prizm AI Color Suggestions & Mood Synthesizer
  if (path === '/api/ai-colors' && method === 'POST') {
    const body = await parseJson(request);
    const nowIso = getNowIso(env);
    const usageDate = getUsageDate(env);

    if (body?.mode === 'mood' || body?.action === 'mood') {
      const prompt = body.prompt || 'Calm';

      if (!currentUser || !env?.DB) {
        const guestQuota = {
          usageDate,
          creditsUsed: 0,
          creditsRemaining: 300,
          dailyLimit: 300,
          freeMoodUsesRemaining: 3,
          moodUses: 0,
          unlimited: false,
        };
        return json({ ok: true, ...synthesizeMoodPalette(prompt), aiQuota: guestQuota });
      }

      const { effectiveTier: tier, entitlements } = resolveUserIdentitySummary(currentUser, env, nowIso, {
        adminRole: adminAccess?.role || null,
      });

      await env.DB.prepare(
        `INSERT OR IGNORE INTO ai_daily_usage (user_id, usage_date, credits_used, mood_uses, updated_at) VALUES (?, ?, 0, 0, ?)`
      )
        .bind(currentUser.id, usageDate, nowIso)
        .run();

      if (entitlements.unlimited || entitlements.unlimitedMoodUses) {
        await env.DB.prepare(
          `UPDATE ai_daily_usage SET mood_uses = mood_uses + 1, updated_at = ? WHERE user_id = ? AND usage_date = ?`
        )
          .bind(nowIso, currentUser.id, usageDate)
          .run();
      } else {
        // Try atomic free slot first
        const freeRes = await env.DB.prepare(
          `UPDATE ai_daily_usage SET mood_uses = mood_uses + 1, updated_at = ? WHERE user_id = ? AND usage_date = ? AND mood_uses < ?`
        )
          .bind(nowIso, currentUser.id, usageDate, entitlements.dailyFreeMoodUses)
          .run();

        if (!freeRes?.meta?.changes) {
          // Free slots exhausted -> Option A: atomic 40-credit deduction
          const creditRes = await env.DB.prepare(
            `UPDATE ai_daily_usage SET credits_used = credits_used + ?, mood_uses = mood_uses + 1, updated_at = ? WHERE user_id = ? AND usage_date = ? AND (credits_used + ?) <= ?`
          )
            .bind(40, nowIso, currentUser.id, usageDate, 40, entitlements.dailyAiCredits)
            .run();

          if (!creditRes?.meta?.changes) {
            const quota = await getUserAiQuota(currentUser.id, tier, entitlements, env);
            return json(
              {
                ok: false,
                code: 'AI_QUOTA_EXCEEDED',
                error:
                  `Daily AI credit quota exceeded for today. You used your ${entitlements.dailyFreeMoodUses} free mood generations and have insufficient AI credits (40 credits needed). Credits reset at 00:00 UTC, or upgrade to Pro for unlimited mood generations.`,
                aiQuota: quota,
              },
              402
            );
          }
        }
      }

      const synth = synthesizeMoodPalette(prompt);
      const aiQuota = await getUserAiQuota(currentUser.id, tier, entitlements, env);
      return json({ ok: true, ...synth, aiQuota });
    }

    const harmonies = suggestHarmoniesForBase(body?.baseHex || '#8B75C9');
    let aiQuota = {
      usageDate,
      creditsUsed: 0,
      creditsRemaining: 300,
      dailyLimit: 300,
      freeMoodUsesRemaining: 3,
      moodUses: 0,
      unlimited: false,
    };
    if (currentUser && env?.DB) {
      const { effectiveTier: tier, entitlements } = resolveUserIdentitySummary(currentUser, env, nowIso, {
        adminRole: adminAccess?.role || null,
      });
      aiQuota = await getUserAiQuota(currentUser.id, tier, entitlements, env);
    }
    return json({ ok: true, ...harmonies, aiQuota });
  }

  // 4. Prizm AI Studio Assistant Chatbox
  if ((path === '/api/chat' || path === '/api/ai/chat') && method === 'POST') {
    const body = await parseJson(request);
    const message = body?.message || '';
    const nowIso = getNowIso(env);
    const usageDate = getUsageDate(env);

    let tier: PlanTier = 'free';
    let entitlements = getTierEntitlements('free');
    let allowProOutputs = false;
    let chatIsAdmin = false;
    let chatAdminRole: string | null = null;
    let aiQuota = {
      usageDate,
      creditsUsed: 0,
      creditsRemaining: 300,
      dailyLimit: 300,
      freeMoodUsesRemaining: 3,
      moodUses: 0,
      unlimited: false,
    };

    if (currentUser && env?.DB) {
      const identity = resolveUserIdentitySummary(currentUser, env, nowIso, {
        adminRole: adminAccess?.role || null,
      });
      tier = identity.effectiveTier;
      entitlements = identity.entitlements;
      allowProOutputs = Boolean(entitlements.allowProExports);
      chatIsAdmin = identity.isAdmin;
      chatAdminRole = identity.adminRole;

      if (!entitlements.unlimited) {
        const cost = scorePromptCreditCost(message);

        await env.DB.prepare(
          `INSERT OR IGNORE INTO ai_daily_usage (user_id, usage_date, credits_used, mood_uses, updated_at) VALUES (?, ?, 0, 0, ?)`
        )
          .bind(currentUser.id, usageDate, nowIso)
          .run();

        const updateRes = await env.DB.prepare(
          `UPDATE ai_daily_usage SET credits_used = credits_used + ?, updated_at = ? WHERE user_id = ? AND usage_date = ? AND (credits_used + ?) <= ?`
        )
          .bind(cost, nowIso, currentUser.id, usageDate, cost, entitlements.dailyAiCredits)
          .run();

        if (!updateRes?.meta?.changes) {
          const quota = await getUserAiQuota(currentUser.id, tier, entitlements, env);
          return json(
            {
              ok: false,
              code: 'AI_QUOTA_EXCEEDED',
              error: `Daily AI credit quota exceeded for today (${cost} credits needed, ${quota.creditsRemaining} remaining). Credits reset at 00:00 UTC, or upgrade to Pro for 3,000 daily credits.`,
              aiQuota: quota,
            },
            402
          );
        }
      }

      aiQuota = await getUserAiQuota(currentUser.id, tier, entitlements, env);
    }

    const result = answerStudioAssistantMessage({
      message,
      activeColor: body?.activeColor || '#8B75C9',
      activePalette: body?.activePalette,
      history: body?.history || [],
      extractedImageColors: Array.isArray(body?.extractedImageColors) ? body.extractedImageColors : [],
      allowProOutputs,
      planTier: tier,
      isAdmin: chatIsAdmin,
      adminRole: chatAdminRole,
    });

    const enhanced = await enhanceAssistantReplyWithCloudAi({
      env,
      message,
      activeColor: body?.activeColor || '#8B75C9',
      activePalette: body?.activePalette,
      history: body?.history || [],
      imageDataUrl: body?.imageDataUrl || null,
      extractedImageColors: Array.isArray(body?.extractedImageColors) ? body.extractedImageColors : [],
      baseResult: result,
    });

    return json({ ok: true, ...enhanced, aiQuota });
  }

  // All remaining account/database endpoints require D1 binding
  if (!env?.DB) {
    return json(
      {
        ok: false,
        code: 'D1_NOT_CONFIGURED',
        error: 'Cloudflare D1 database binding (DB) is not linked yet. Follow DEPLOY.md to create prizm-db.',
      },
      503
    );
  }

  // 4b. Stripe Webhook Endpoint (Server-to-Server HMAC-SHA256 verified, no browser session cookie)
  if (path === '/api/billing/webhook' && method === 'POST') {
    const sigHeader = request.headers.get('Stripe-Signature') || request.headers.get('stripe-signature') || '';
    const rawBody = await request.text();
    const nowIso = getNowIso(env);
    const validSig = await verifyStripeWebhookSignature(rawBody, sigHeader, env.STRIPE_WEBHOOK_SECRET || '', nowIso);
    if (!validSig) {
      return json({ ok: false, error: 'Invalid Stripe webhook signature.' }, 400);
    }

    let event: any = {};
    try {
      event = JSON.parse(rawBody);
    } catch {
      return json({ ok: false, error: 'Malformed webhook JSON.' }, 400);
    }

    if (event?.type === 'checkout.session.completed') {
      const session = event.data?.object || {};
      if (!(await applyPortalWebhookSessionCompleted(session, env, nowIso))) {
        const userId =
          session?.metadata?.userId ||
          session?.metadata?.user_id ||
          session?.subscription_details?.metadata?.userId ||
          session?.subscription_details?.metadata?.user_id ||
          session?.client_reference_id;
        const planId =
          session?.metadata?.planId ||
          session?.metadata?.plan_id ||
          session?.subscription_details?.metadata?.planId ||
          session?.subscription_details?.metadata?.plan_id;
        if (userId && PURCHASABLE_PLANS.has(planId)) {
          const userRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userId).first();
          if (userRow) {
            await activateUserPlan(
              env,
              userRow,
              planId as PlanTier,
              {
                stripeCustomerId: session.customer || null,
                stripeSubscriptionId: session.subscription || null,
                lastSessionId: session.id || null,
              },
              nowIso
            );
          }
        }
      }
    } else if (event?.type === 'invoice.paid') {
      const invoice = event.data?.object || {};
      const userId =
        invoice?.metadata?.userId ||
        invoice?.metadata?.user_id ||
        invoice?.subscription_details?.metadata?.userId ||
        invoice?.subscription_details?.metadata?.user_id;
      const rawPlanId =
        invoice?.metadata?.planId ||
        invoice?.metadata?.plan_id ||
        invoice?.subscription_details?.metadata?.planId ||
        invoice?.subscription_details?.metadata?.plan_id;
      if (userId) {
        const userRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userId).first();
        if (userRow) {
          const planId = PURCHASABLE_PLANS.has(rawPlanId)
            ? rawPlanId
            : isRecurringTier(userRow.plan_tier)
              ? userRow.plan_tier
              : null;
          if (planId && isRecurringTier(planId)) {
            await activateUserPlan(
              env,
              userRow,
              planId as PlanTier,
              {
                stripeCustomerId: invoice.customer || null,
                stripeSubscriptionId: invoice.subscription || null,
              },
              nowIso
            );
          }
        }
      }
    } else if (event?.type === 'customer.subscription.deleted') {
      const sub = event.data?.object || {};
      const userId = sub?.metadata?.userId || sub?.metadata?.user_id;
      if (userId) {
        const userRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userId).first();
        if (userRow && isRecurringTier(userRow.plan_tier)) {
          await env.DB.prepare(`UPDATE users SET plan_tier = ?, premium_expires_at = NULL WHERE id = ?`)
            .bind('free', userRow.id)
            .run();
        }
      }
    } else if (event?.type === 'charge.refunded') {
      const charge = event.data?.object || {};
      await applyPortalWebhookChargeRefunded(charge, env);
    }

    return json({ ok: true, received: true });
  }

  // 5. Public Community Feed Read
  if (path === '/api/posts' && method === 'GET') {
    const uid = currentUser ? currentUser.id : '';
    const filter = (url.searchParams.get('filter') || 'all').toLowerCase();
    const rawQuery = (url.searchParams.get('q') || '').trim();
    const nowIso = getNowIso(env);

    const announcements = env?.DB
      ? await listActivePublicAnnouncements(env.DB, env, nowIso)
      : [];

    const rowsRes = await env.DB.prepare(
      `SELECT p.*, u.username AS author_username, u.display_name AS author_display_name, u.avatar_data_url AS author_avatar,
        u.plan_tier AS author_plan_tier, u.premium_expires_at AS author_premium_expires_at, u.email AS author_email,
        au.role AS author_admin_role, au.custom_badge AS author_custom_badge, au.custom_badge_label AS author_custom_badge_label,
        (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = p.id) AS like_count,
        (SELECT COUNT(*) FROM post_saves ps WHERE ps.post_id = p.id) AS save_count,
        (SELECT COUNT(*) FROM post_likes pl2 WHERE pl2.post_id = p.id AND pl2.user_id = ?) AS liked_by_me,
        (SELECT COUNT(*) FROM post_saves ps2 WHERE ps2.post_id = p.id AND ps2.user_id = ?) AS saved_by_me
      FROM posts p
      JOIN users u ON u.id = p.author_id
      LEFT JOIN admin_users au ON au.user_id = u.id
      ORDER BY p.created_at DESC`
    )
      .bind(uid, uid)
      .all();

    let posts = (rowsRes.results || []).map((r: any) => mapPostRow(r, env, nowIso));
    if (filter === 'palettes') posts = posts.filter((p) => p.kind === 'palette');
    else if (filter === 'colors') posts = posts.filter((p) => p.kind === 'color');
    else if (filter === 'projects') {
      posts = posts.filter((p) => Boolean(p.imageDataUrl || p.codeSnippet || p.kind === 'note'));
    } else if (filter === 'friends' && currentUser) {
      const fRes = await env.DB.prepare(
        `SELECT u.id FROM friends f JOIN users u ON u.id = f.friend_id WHERE f.user_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f.friend_id AND f2.friend_id = f.user_id)`
      )
        .bind(currentUser.id)
        .all();
      const friendIds = new Set((fRes.results || []).map((x: any) => x.id));
      friendIds.add(currentUser.id);
      posts = posts.filter((p) => friendIds.has(p.author.id));
    }

    if (rawQuery) {
      if (rawQuery.startsWith('#')) {
        const tagQuery = rawQuery.replace(/^#+/, '').trim().toLowerCase();
        if (tagQuery.length > 0) {
          posts = posts.filter((p) =>
            p.tags.some((t: string) =>
              String(t || '')
                .replace(/^#+/, '')
                .toLowerCase()
                .includes(tagQuery)
            )
          );
        } else {
          posts = posts.filter((p) => p.tags.length > 0);
        }
      } else {
        const kw = rawQuery.toLowerCase();
        const userKw = kw.replace(/^@/, '');
        posts = posts.filter(
          (p) =>
            p.title.toLowerCase().includes(kw) ||
            p.caption.toLowerCase().includes(kw) ||
            p.author.username.toLowerCase().includes(userKw) ||
            p.author.displayName.toLowerCase().includes(kw) ||
            String(p.codeSnippet || '').toLowerCase().includes(kw) ||
            String(p.codeLanguage || '').toLowerCase().includes(kw)
        );
      }
    }
    return json({ ok: true, posts, announcements });
  }

  // 6. Auth Endpoints
  if (path === '/api/auth/me' && method === 'GET') {
    if (!currentUser) {
      return json({
        ok: true,
        authenticated: false,
        user: null,
        savedColors: [],
        savedPalettes: [],
        friends: [],
        friendRequests: { incoming: [], outgoing: [] },
        savedPaymentMethods: [],
        aiQuota: {
          usageDate: getUsageDate(env),
          creditsUsed: 0,
          creditsRemaining: 300,
          dailyLimit: 300,
          freeMoodUsesRemaining: 3,
          moodUses: 0,
          unlimited: false,
        },
        siteStatus,
      });
    }
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, authenticated: true, ...bundle });
  }

  if (path === '/api/auth/register' && method === 'POST') {
    const body = await parseJson(request);
    const provider = ['local', 'google', 'apple', 'microsoft'].includes(body?.provider) ? body.provider : 'local';
    const rawUsername = String(body?.username || '').trim().replace(/^@/, '');
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(rawUsername)) {
      return json({ ok: false, error: 'Username must be 3–24 characters using letters, numbers, or underscores.' }, 400);
    }

    const email = String(body?.email || '').trim().toLowerCase() || null;
    const phone = String(body?.phone || '').trim() || null;

    const password = String(body?.password || '');
    if (provider === 'local' && password.length < 6) {
      return json({ ok: false, error: 'Password must be at least 6 characters.' }, 400);
    }

    const existingUser = await env.DB.prepare(`SELECT id FROM users WHERE LOWER(username) = ? LIMIT 1`)
      .bind(rawUsername.toLowerCase())
      .first();
    if (existingUser) return json({ ok: false, error: `Username "@${rawUsername}" is already taken.` }, 409);

    if (email) {
      const existingEmail = await env.DB.prepare(`SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1`)
        .bind(email)
        .first();
      if (existingEmail) return json({ ok: false, error: 'An account with that email already exists.' }, 409);
    }

    if (phone) {
      const existingPhone = await env.DB.prepare(`SELECT id FROM users WHERE phone = ? LIMIT 1`).bind(phone).first();
      if (existingPhone) return json({ ok: false, error: 'An account with that phone number already exists.' }, 409);
    }

    const { salt, hash } = await hashPassword(provider === 'local' ? password : randomHex(18));
    const userId = `u_${crypto.randomUUID()}`;
    const displayName = String(body?.displayName || '').trim() || rawUsername;
    const nowIso = getNowIso(env);

    await env.DB.prepare(
      `INSERT INTO users (id, username, display_name, email, phone, password_hash, password_salt, auth_provider, plan_tier, preferences_json, premium_expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'free', '{}', NULL, ?)`
    )
      .bind(userId, rawUsername, displayName, email, phone, hash, salt, provider, nowIso)
      .run();

    if (isPermanentOwnerUsername(rawUsername)) {
      try {
        await syncPermanentOwnerAdminRow(env.DB, nowIso);
      } catch {
        // Safe ignore
      }
    }
    if (rawUsername.toLowerCase() === DEFAULT_ADMIN_USERNAME.toLowerCase()) {
      try {
        await syncDefaultTeamAdminRows(env.DB, nowIso);
      } catch {
        // Safe ignore
      }
    }

    const createdRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userId).first();
    const cookie = await createUserSession(userId, env, request.url);
    const bundle = await loadUserBundle(createdRow, env);
    return json({ ok: true, authenticated: true, ...bundle }, 201, { 'Set-Cookie': cookie });
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const body = await parseJson(request);
    const identifier = String(body?.identifier || '').trim().replace(/^@/, '');
    const password = String(body?.password || '');
    if (!identifier) return json({ ok: false, error: 'Enter your username, email, or phone number.' }, 400);

    let userRow: any = null;
    if (identifier.includes('@')) {
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1`).bind(identifier.toLowerCase()).first();
    }
    if (!userRow) {
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE LOWER(username) = ? LIMIT 1`).bind(identifier.toLowerCase()).first();
    }
    if (!userRow) {
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE phone = ? LIMIT 1`).bind(identifier).first();
    }

    if (!userRow) return json({ ok: false, error: 'Invalid credentials or account not found.' }, 401);

    const providerMatch =
      body?.provider &&
      ['google', 'apple', 'microsoft'].includes(body.provider) &&
      userRow.auth_provider === body.provider;

    if (!providerMatch) {
      const valid = await verifyPassword(password, userRow.password_salt, userRow.password_hash);
      if (!valid) return json({ ok: false, error: 'Incorrect password.' }, 401);
    }

    if (siteStatus.siteFrozen) {
      const loginAdminAccess = await getAdminAccessForUser(env.DB, userRow, nowIso);
      if (!loginAdminAccess) {
        return json({ ok: false, code: 'SITE_FROZEN', error: siteStatus.freezeMessage }, 503);
      }
    }

    if (userRow.suspended_at) {
      return json({ ok: false, code: 'ACCOUNT_SUSPENDED', error: 'This account has been suspended.' }, 403);
    }

    const cookie = await createUserSession(userRow.id, env, request.url);
    const bundle = await loadUserBundle(userRow, env);
    return json({ ok: true, authenticated: true, ...bundle }, 200, { 'Set-Cookie': cookie });
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    const token = parseSessionCookie(request);
    if (token) {
      const tokenHash = await sha256Hex(token + (env.SESSION_SECRET || ''));
      await env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
    }
    return json({ ok: true }, 200, { 'Set-Cookie': makeSessionCookieHeader('', request.url, true) });
  }

  if (path === '/api/auth/forgot-password' && method === 'POST') {
    const body = await parseJson(request);
    const lookup = String(body?.email || body?.identifier || '').trim().replace(/^@/, '');
    if (!lookup) {
      return json({ ok: false, error: 'Enter your @username or email address.' }, 400);
    }

    let userRow: any = null;
    if (lookup.includes('@')) {
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1`)
        .bind(lookup.toLowerCase())
        .first();
    }
    if (!userRow) {
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE LOWER(username) = ? LIMIT 1`)
        .bind(lookup.toLowerCase())
        .first();
    }

    const hasBrevo = Boolean(env.BREVO_API_KEY && !String(env.BREVO_API_KEY).includes('placeholder'));
    const hasResend = Boolean(env.RESEND_API_KEY && !String(env.RESEND_API_KEY).includes('placeholder'));
    const liveEmailActive = (hasBrevo || hasResend) && body?.sandbox !== true;

    if (siteStatus.siteFrozen) {
      if (!userRow) {
        return json({ ok: false, code: 'SITE_FROZEN', error: siteStatus.freezeMessage }, 503);
      }
      const targetAdminAccess = await getAdminAccessForUser(env.DB, userRow, nowIso);
      if (!targetAdminAccess) {
        return json({ ok: false, code: 'SITE_FROZEN', error: siteStatus.freezeMessage }, 503);
      }
    }

    if (!userRow) {
      return json(
        {
          ok: true,
          delivery: liveEmailActive ? 'email' : 'sandbox',
          message: 'If an account matching that handle or email has a recovery email, a 6-digit reset code has been sent.',
          expiresInSeconds: 600,
          cooldownSeconds: 60,
        },
        200
      );
    }

    if (userRow.suspended_at) {
      return json({ ok: false, code: 'ACCOUNT_SUSPENDED', error: 'This account has been suspended.' }, 403);
    }

    const targetEmail = String(userRow.email || '').trim().toLowerCase();
    if (!targetEmail || !isValidEmailAddress(targetEmail)) {
      if (liveEmailActive) {
        return json(
          {
            ok: true,
            delivery: 'email',
            message: 'If an account matching that handle or email has a recovery email, a 6-digit reset code has been sent.',
            expiresInSeconds: 600,
            cooldownSeconds: 60,
          },
          200
        );
      }
      return json({ ok: false, error: 'This account does not have an email address on file for password recovery.' }, 400);
    }

    const nowMs = Date.parse(nowIso) || Date.now();
    const rawPrefs = readRawPreferences(userRow);
    const prevReset = rawPrefs._passwordReset;
    if (prevReset?.lastSentAt) {
      const lastSentMs = Date.parse(prevReset.lastSentAt);
      const elapsedMs = nowMs - lastSentMs;
      if (Number.isFinite(lastSentMs) && elapsedMs >= 0 && elapsedMs < 60 * 1000) {
        const waitSeconds = Math.max(1, Math.ceil((60 * 1000 - elapsedMs) / 1000));
        return json(
          {
            ok: false,
            code: 'RATE_LIMITED',
            error: `Please wait ${waitSeconds}s before requesting another reset code.`,
            retryAfterSeconds: waitSeconds,
          },
          429
        );
      }
    }

    const otp = generateSixDigitOtp();
    const codeHash = await sha256Hex('reset:' + otp + (env.SESSION_SECRET || ''));

    if (liveEmailActive) {
      const { subject, textContent, htmlContent } = buildPasswordResetEmailContent(userRow.username, otp);
      const deliveryResult = await sendTransactionalEmail(
        targetEmail,
        userRow.username,
        subject,
        textContent,
        htmlContent,
        env,
        'password reset email'
      );
      if (!deliveryResult.ok) {
        return json({ ok: false, error: deliveryResult.error || 'Failed to deliver password reset email.' }, deliveryResult.status);
      }
    }

    rawPrefs._passwordReset = {
      codeHash,
      targetEmail,
      expiresAt: new Date(nowMs + 10 * 60 * 1000).toISOString(),
      lastSentAt: new Date(nowMs).toISOString(),
      attempts: 0,
    };

    await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
      .bind(JSON.stringify(rawPrefs), userRow.id)
      .run();

    const maskedEmail = maskEmailAddress(targetEmail);
    if (liveEmailActive) {
      return json(
        {
          ok: true,
          delivery: 'email',
          maskedEmail,
          expiresInSeconds: 600,
          cooldownSeconds: 60,
        },
        200
      );
    }

    return json(
      {
        ok: true,
        delivery: 'sandbox',
        maskedEmail,
        simulatedCode: otp,
        expiresInSeconds: 600,
        cooldownSeconds: 60,
      },
      200
    );
  }

  if (path === '/api/auth/reset-password' && method === 'POST') {
    const body = await parseJson(request);
    const lookup = String(body?.email || body?.identifier || '').trim().replace(/^@/, '');
    const code = String(body?.code || '').trim();
    const newPassword = String(body?.newPassword || '');

    if (!lookup) {
      return json({ ok: false, error: 'Enter your @username or email address.' }, 400);
    }
    if (!/^\d{6}$/.test(code)) {
      return json({ ok: false, error: 'Enter the 6-digit password reset code.' }, 400);
    }
    if (newPassword.length < 6) {
      return json({ ok: false, error: 'New password must be at least 6 characters.' }, 400);
    }

    let userRow: any = null;
    if (lookup.includes('@')) {
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1`)
        .bind(lookup.toLowerCase())
        .first();
    }
    if (!userRow) {
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE LOWER(username) = ? LIMIT 1`)
        .bind(lookup.toLowerCase())
        .first();
    }

    if (!userRow) {
      return json({ ok: false, error: 'Invalid or expired password reset code.' }, 400);
    }

    if (siteStatus.siteFrozen) {
      const targetAdminAccess = await getAdminAccessForUser(env.DB, userRow, nowIso);
      if (!targetAdminAccess) {
        return json({ ok: false, code: 'SITE_FROZEN', error: siteStatus.freezeMessage }, 503);
      }
    }

    if (userRow.suspended_at) {
      return json({ ok: false, code: 'ACCOUNT_SUSPENDED', error: 'This account has been suspended.' }, 403);
    }

    const rawPrefs = readRawPreferences(userRow);
    const resetState = rawPrefs._passwordReset;
    if (!resetState || !resetState.codeHash || !resetState.expiresAt) {
      return json({ ok: false, error: 'Invalid or expired password reset code.' }, 400);
    }

    const nowMs = Date.parse(nowIso) || Date.now();
    if (nowMs > Date.parse(resetState.expiresAt)) {
      resetState.codeHash = null;
      resetState.expiresAt = null;
      rawPrefs._passwordReset = resetState;
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(rawPrefs), userRow.id)
        .run();
      return json({ ok: false, error: 'Password reset code has expired. Please request a new one.' }, 400);
    }

    const candidateHash = await sha256Hex('reset:' + code + (env.SESSION_SECRET || ''));
    if (candidateHash !== resetState.codeHash) {
      const attempts = Number(resetState.attempts || 0) + 1;
      resetState.attempts = attempts;
      if (attempts >= 5) {
        resetState.codeHash = null;
        resetState.expiresAt = null;
        rawPrefs._passwordReset = resetState;
        await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
          .bind(JSON.stringify(rawPrefs), userRow.id)
          .run();
        return json(
          {
            ok: false,
            code: 'TOO_MANY_ATTEMPTS',
            error: 'Too many incorrect attempts. Please request a new reset code.',
          },
          429
        );
      }
      rawPrefs._passwordReset = resetState;
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(rawPrefs), userRow.id)
        .run();
      const remaining = 5 - attempts;
      return json(
        {
          ok: false,
          error: `Invalid reset code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        },
        400
      );
    }

    const { salt, hash } = await hashPassword(newPassword);
    delete rawPrefs._passwordReset;

    await env.DB.prepare(
      `UPDATE users SET password_hash = ?, password_salt = ?, preferences_json = ? WHERE id = ?`
    )
      .bind(hash, salt, JSON.stringify(rawPrefs), userRow.id)
      .run();

    await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(userRow.id).run();

    return json({ ok: true, message: 'Your password has been updated. Sign in with your new password.' }, 200);
  }

  // All mutating personal/social endpoints require authenticated user
  if (!currentUser) {
    return json({ ok: false, code: 'AUTH_REQUIRED', error: 'Sign in or create an account to save, like, post, or manage preferences.' }, 401);
  }

  // 7. Preferences Sync (PUT /api/preferences)
  if (path === '/api/preferences' && method === 'PUT') {
    const body = await parseJson(request);
    let existingPrefs: Record<string, any> = {};
    try {
      existingPrefs = JSON.parse(currentUser.preferences_json || '{}') || {};
    } catch {
      existingPrefs = {};
    }

    const updatedPrefs: Record<string, any> = { ...existingPrefs };

    if (typeof body?.theme === 'string' && ['dark', 'light'].includes(body.theme)) {
      updatedPrefs.theme = body.theme;
    }
    if (typeof body?.accent === 'string' && ['purple', 'active', 'gold', 'coral', 'green', 'blue'].includes(body.accent)) {
      updatedPrefs.accent = body.accent;
    }
    if (typeof body?.highContrast === 'boolean') {
      updatedPrefs.highContrast = body.highContrast;
    }
    if (typeof body?.cvdMode === 'string' && ['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'].includes(body.cvdMode)) {
      updatedPrefs.cvdMode = body.cvdMode;
    }
    if (typeof body?.cvdAssist === 'boolean') {
      updatedPrefs.cvdAssist = body.cvdAssist;
    }
    if (typeof body?.cvdSimulateScreen === 'boolean') {
      updatedPrefs.cvdSimulateScreen = body.cvdSimulateScreen;
    }

    await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
      .bind(JSON.stringify(updatedPrefs), currentUser.id)
      .run();

    const publicPrefs = stripInternalPreferences(updatedPrefs);
    return json({ ok: true, preferences: publicPrefs });
  }

  // 8. Billing Endpoints
  if (path === '/api/billing/status' && method === 'GET') {
    const bundle = await loadUserBundle(currentUser, env);
    return json({
      ok: true,
      planTier: bundle.user.planTier,
      entitlements: bundle.user.entitlements,
      premiumExpiresAt: bundle.user.premiumExpiresAt,
      savedPaymentMethods: bundle.savedPaymentMethods,
      stripeConfigured: Boolean(env.STRIPE_SECRET_KEY),
    });
  }

  if (path === '/api/billing/checkout' && method === 'POST') {
    const body = await parseJson(request);
    const planId = String(body?.planId || '');

    if (planId === 'owner') {
      return json(
        {
          ok: false,
          code: 'OWNER_PLAN_RESTRICTED',
          error: 'The Owner plan cannot be purchased.',
        },
        403
      );
    }

    if (!PURCHASABLE_PLANS.has(planId)) {
      return json(
        {
          ok: false,
          error: 'Invalid plan selected. Choose a valid Plus or Pro plan.',
        },
        400
      );
    }

    // Live Stripe Hosted Checkout is always enforced whenever STRIPE_SECRET_KEY is configured
    if (env.STRIPE_SECRET_KEY && String(env.STRIPE_SECRET_KEY).trim()) {
      const planDef = PLAN_CATALOG[planId as PlanTier];
      if (!planDef?.stripePriceId) {
        return json({ ok: false, error: 'Selected plan does not have a Stripe Price ID configured.' }, 400);
      }

      const returnPath = body?.returnPath === '/developer-portal' ? '/developer-portal' : '/';

      const params = new URLSearchParams();
      params.set('mode', isRecurringTier(planId) ? 'subscription' : 'payment');
      params.set('line_items[0][price]', planDef.stripePriceId);
      params.set('line_items[0][quantity]', '1');
      params.set('success_url', `${url.origin}${returnPath}?checkout=success&session_id={CHECKOUT_SESSION_ID}`);
      params.set('cancel_url', `${url.origin}${returnPath}?checkout=canceled`);
      params.set('client_reference_id', currentUser.id);
      params.set('metadata[userId]', currentUser.id);
      params.set('metadata[user_id]', currentUser.id);
      params.set('metadata[planId]', planId);
      params.set('metadata[plan_id]', planId);
      if (isRecurringTier(planId)) {
        params.set('subscription_data[metadata][userId]', currentUser.id);
        params.set('subscription_data[metadata][user_id]', currentUser.id);
        params.set('subscription_data[metadata][planId]', planId);
        params.set('subscription_data[metadata][plan_id]', planId);
      }
      if (currentUser.email) {
        params.set('customer_email', currentUser.email);
      }
      if (planDef.stripeCouponId) {
        params.set('discounts[0][coupon]', planDef.stripeCouponId);
      }

      let stripeRes: Response;
      try {
        stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        });
      } catch (err: any) {
        return json({ ok: false, error: err?.message || 'Failed to reach Stripe Checkout API.' }, 502);
      }

      const stripeData: any = await stripeRes.json().catch(() => ({}));
      if (!stripeRes.ok || !stripeData?.url) {
        return json(
          {
            ok: false,
            error: stripeData?.error?.message || 'Stripe Checkout session creation failed.',
          },
          502
        );
      }

      return json({
        ok: true,
        mode: 'stripe_redirect',
        checkoutUrl: stripeData.url,
        sessionId: stripeData.id,
        planId,
      });
    }

    // Sandbox / Local Dev instant activation when STRIPE_SECRET_KEY is not set
    const methodType = String(body?.methodType || 'card').toLowerCase();
    const validMethods = ['card', 'apple_pay', 'google_pay', 'paypal', 'link', 'cash_app'];
    if (!validMethods.includes(methodType)) {
      return json({ ok: false, error: 'Invalid payment method type.' }, 400);
    }

    const nowIso = getNowIso(env);
    await activateUserPlan(env, currentUser, planId as PlanTier, {}, nowIso);

    const saveCard = Boolean(body?.saveCard || body?.saveMethod);
    if (saveCard) {
      const pmId = `pm_${crypto.randomUUID()}`;
      if (methodType === 'card') {
        const cardObj = body?.card || {};
        const rawNum = String(cardObj.cardNumber || body?.cardNumber || '');
        const rawLast4 = String(cardObj.last4 || body?.last4 || rawNum);
        const cleanDigits = rawLast4.replace(/\D/g, '');
        const last4 = cleanDigits.length >= 4 ? cleanDigits.slice(-4) : '4242';
        const brand = String(cardObj.brand || body?.brand || 'Card').trim() || 'Card';
        const expMonth = cardObj.expMonth || body?.expMonth ? String(cardObj.expMonth || body?.expMonth).padStart(2, '0') : null;
        const expYear = cardObj.expYear || body?.expYear ? String(cardObj.expYear || body?.expYear) : null;
        const label = `${brand} ending in ${last4}`;
        await env.DB.prepare(
          `INSERT INTO saved_payment_methods (id, user_id, method_type, label, brand, last4, exp_month, exp_year, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(pmId, currentUser.id, 'card', label, brand, last4, expMonth, expYear, nowIso)
          .run();
      } else {
        const methodLabels: Record<string, string> = {
          apple_pay: 'Apple Pay',
          google_pay: 'Google Pay',
          paypal: 'PayPal',
          link: 'Link',
          cash_app: 'Cash App Pay',
        };
        const brand = methodLabels[methodType] || methodType;
        await env.DB.prepare(
          `INSERT INTO saved_payment_methods (id, user_id, method_type, label, brand, last4, exp_month, exp_year, created_at) VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, ?)`
        )
          .bind(pmId, currentUser.id, methodType, brand, brand, nowIso)
          .run();
      }
    }

    const updatedUser = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(currentUser.id).first();
    const bundle = await loadUserBundle(updatedUser, env);
    return json({
      ok: true,
      mode: 'sandbox',
      tier: bundle.user.planTier,
      entitlements: bundle.user.entitlements,
      user: bundle.user,
      savedPaymentMethods: bundle.savedPaymentMethods,
    });
  }

  if (path === '/api/billing/verify-session' && method === 'POST') {
    const body = await parseJson(request);
    const sessionId = String(body?.sessionId || '').trim();
    if (!sessionId) {
      return json({ ok: false, error: 'Missing Stripe Checkout sessionId.' }, 400);
    }
    if (!env.STRIPE_SECRET_KEY || !String(env.STRIPE_SECRET_KEY).trim()) {
      return json({ ok: false, error: 'Stripe is not configured on this server.' }, 400);
    }

    let stripeRes: Response;
    try {
      stripeRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
        },
      });
    } catch (err: any) {
      return json({ ok: false, error: err?.message || 'Failed to verify session with Stripe.' }, 502);
    }

    const sessionData: any = await stripeRes.json().catch(() => ({}));
    if (!stripeRes.ok || !sessionData?.id) {
      return json({ ok: false, error: sessionData?.error?.message || 'Could not retrieve Stripe session.' }, 400);
    }

    const sessionUserId =
      sessionData?.metadata?.userId ||
      sessionData?.metadata?.user_id ||
      sessionData?.subscription_details?.metadata?.userId ||
      sessionData?.subscription_details?.metadata?.user_id ||
      sessionData?.client_reference_id;
    if (sessionUserId !== currentUser.id) {
      return json({ ok: false, error: 'This Checkout Session belongs to a different account.' }, 403);
    }

    const isPaid =
      sessionData.payment_status === 'paid' ||
      (sessionData.status === 'complete' && sessionData.payment_status !== 'unpaid');
    if (!isPaid) {
      return json({ ok: false, error: 'Stripe Checkout Session has not been paid yet.' }, 400);
    }

    const planId = String(
      sessionData?.metadata?.planId ||
        sessionData?.metadata?.plan_id ||
        sessionData?.subscription_details?.metadata?.planId ||
        sessionData?.subscription_details?.metadata?.plan_id ||
        ''
    );
    if (!PURCHASABLE_PLANS.has(planId)) {
      return json({ ok: false, error: 'Unrecognized plan tier on Stripe Checkout Session.' }, 400);
    }

    const nowIso = getNowIso(env);
    await activateUserPlan(
      env,
      currentUser,
      planId as PlanTier,
      {
        stripeCustomerId: sessionData.customer || null,
        stripeSubscriptionId: sessionData.subscription || null,
        lastSessionId: sessionData.id,
      },
      nowIso
    );

    const updatedUser = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(currentUser.id).first();
    const bundle = await loadUserBundle(updatedUser, env);
    return json({
      ok: true,
      tier: bundle.user.planTier,
      entitlements: bundle.user.entitlements,
      user: bundle.user,
      savedPaymentMethods: bundle.savedPaymentMethods,
    });
  }

  if (path === '/api/billing/cancel' && method === 'POST') {
    const rawPrefs = readRawPreferences(currentUser);
    const existingBilling = (rawPrefs._billing && typeof rawPrefs._billing === 'object') ? rawPrefs._billing : {};
    if (existingBilling.stripeSubscriptionId && env.STRIPE_SECRET_KEY) {
      await cancelStripeSubscriptionIfPresent(env.STRIPE_SECRET_KEY, existingBilling.stripeSubscriptionId);
      const updatedPrefs = {
        ...rawPrefs,
        _billing: {
          ...existingBilling,
          stripeSubscriptionId: null,
          updatedAt: getNowIso(env),
        },
      };
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(updatedPrefs), currentUser.id)
        .run();
    }

    await env.DB.prepare(`UPDATE users SET plan_tier = ?, premium_expires_at = NULL WHERE id = ?`)
      .bind('free', currentUser.id)
      .run();
    const updatedUser = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(currentUser.id).first();
    const bundle = await loadUserBundle(updatedUser, env);
    return json({ ok: true, planTier: 'free', user: bundle.user });
  }

  if (path.startsWith('/api/billing/payment-methods/') && method === 'DELETE') {
    const pmId = decodeURIComponent(path.slice('/api/billing/payment-methods/'.length));
    await env.DB.prepare(`DELETE FROM saved_payment_methods WHERE id = ? AND user_id = ?`)
      .bind(pmId, currentUser.id)
      .run();
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedPaymentMethods: bundle.savedPaymentMethods });
  }

  // 9. Account Verification Endpoints
  if (path === '/api/auth/request-code' && method === 'POST') {
    const body = await parseJson(request);
    const channel = body?.channel === 'phone' ? 'phone' : 'email';
    const hasBrevo = Boolean(env.BREVO_API_KEY && !String(env.BREVO_API_KEY).includes('placeholder'));
    const hasResend = Boolean(env.RESEND_API_KEY && !String(env.RESEND_API_KEY).includes('placeholder'));
    const liveEmailActive = channel === 'email' && (hasBrevo || hasResend) && body?.sandbox !== true;

    const existingEmail = String(currentUser.email || '').trim().toLowerCase();
    let submittedEmail = '';
    if (body?.email !== undefined) {
      submittedEmail = String(body.email || '').trim().toLowerCase();
      if (!submittedEmail || !isValidEmailAddress(submittedEmail)) {
        return json({ ok: false, error: 'Enter a valid email address.' }, 400);
      }
      const existingEmailOwner = await env.DB.prepare(
        `SELECT id FROM users WHERE LOWER(email) = ? AND id != ? LIMIT 1`
      )
        .bind(submittedEmail, currentUser.id)
        .first();
      if (existingEmailOwner) {
        return json({ ok: false, error: 'An account with that email already exists.' }, 409);
      }
    }

    const targetEmail = submittedEmail || existingEmail;
    if (liveEmailActive && (!targetEmail || !isValidEmailAddress(targetEmail))) {
      return json(
        { ok: false, error: 'Enter a valid email address to receive your verification code.' },
        400
      );
    }

    const nowIso = getNowIso(env);
    const nowMs = Date.parse(nowIso) || Date.now();
    const rawPrefs = readRawPreferences(currentUser);
    const prevVerification =
      rawPrefs._verification && typeof rawPrefs._verification === 'object' ? rawPrefs._verification : null;

    if (liveEmailActive && prevVerification?.lastSentAt) {
      const lastSentMs = Date.parse(prevVerification.lastSentAt);
      const elapsedMs = nowMs - lastSentMs;
      if (Number.isFinite(lastSentMs) && elapsedMs >= 0 && elapsedMs < 60 * 1000) {
        const waitSeconds = Math.max(1, Math.ceil((60 * 1000 - elapsedMs) / 1000));
        return json(
          {
            ok: false,
            code: 'RATE_LIMITED',
            error: `Please wait ${waitSeconds}s before requesting another verification code.`,
            retryAfterSeconds: waitSeconds,
          },
          429
        );
      }
    }

    const otp = generateSixDigitOtp();
    if (liveEmailActive) {
      const deliveryResult = await dispatchVerificationEmail(targetEmail, currentUser.username, otp, env);
      if (!deliveryResult.ok) {
        return json({ ok: false, error: deliveryResult.error }, deliveryResult.status);
      }
    }

    if (submittedEmail && submittedEmail !== existingEmail) {
      await env.DB.prepare(`UPDATE users SET email = ?, verified_email = 0 WHERE id = ?`)
        .bind(submittedEmail, currentUser.id)
        .run();
    }

    const codeHash = await sha256Hex(otp + (env.SESSION_SECRET || ''));
    const updatedPrefs: Record<string, any> = {
      ...rawPrefs,
      _verification: {
        channel,
        targetEmail: channel === 'email' ? targetEmail || null : null,
        expiresAt: new Date(nowMs + 10 * 60 * 1000).toISOString(),
        lastSentAt: new Date(nowMs).toISOString(),
        attempts: 0,
        hashed: true,
      },
    };

    await env.DB.prepare(
      `UPDATE users SET pending_code = ?, pending_channel = ?, preferences_json = ? WHERE id = ?`
    )
      .bind(codeHash, channel, JSON.stringify(updatedPrefs), currentUser.id)
      .run();

    if (liveEmailActive) {
      return json({
        ok: true,
        channel,
        delivery: 'email',
        email: targetEmail,
        expiresInSeconds: 600,
        cooldownSeconds: 60,
      });
    }

    return json({
      ok: true,
      channel,
      delivery: 'sandbox',
      email: targetEmail || null,
      simulatedCode: otp,
    });
  }

  if (path === '/api/auth/verify-code' && method === 'POST') {
    const body = await parseJson(request);
    const code = String(body?.code || '').trim();
    const nowMs = Date.parse(getNowIso(env)) || Date.now();
    const rawPrefs = readRawPreferences(currentUser);
    const verification =
      rawPrefs._verification && typeof rawPrefs._verification === 'object' ? rawPrefs._verification : null;

    if (!currentUser.pending_code) {
      return json({ ok: false, error: 'Invalid or expired verification code.' }, 400);
    }

    if (verification?.expiresAt && nowMs > Date.parse(verification.expiresAt)) {
      const cleanedPrefs = { ...rawPrefs };
      delete cleanedPrefs._verification;
      await env.DB.prepare(
        `UPDATE users SET pending_code = NULL, pending_channel = NULL, preferences_json = ? WHERE id = ?`
      )
        .bind(JSON.stringify(cleanedPrefs), currentUser.id)
        .run();
      return json({ ok: false, error: 'Verification code has expired. Please request a new one.' }, 400);
    }

    const submittedHash = await sha256Hex(code + (env.SESSION_SECRET || ''));
    const codeMatches =
      /^\d{6}$/.test(code) &&
      (currentUser.pending_code === submittedHash || currentUser.pending_code === code);

    if (!codeMatches) {
      const attempts = Number(verification?.attempts || 0) + 1;
      if (attempts >= 5) {
        const lockedPrefs: Record<string, any> = {
          ...rawPrefs,
          _verification: {
            ...(verification || {}),
            expiresAt: null,
            attempts,
          },
        };
        await env.DB.prepare(
          `UPDATE users SET pending_code = NULL, pending_channel = NULL, preferences_json = ? WHERE id = ?`
        )
          .bind(JSON.stringify(lockedPrefs), currentUser.id)
          .run();
        return json(
          {
            ok: false,
            code: 'TOO_MANY_ATTEMPTS',
            error: 'Too many incorrect attempts. Please request a new verification code.',
          },
          429
        );
      }

      const updatedPrefs: Record<string, any> = {
        ...rawPrefs,
        _verification: {
          ...(verification || {}),
          attempts,
        },
      };
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(updatedPrefs), currentUser.id)
        .run();
      const remaining = 5 - attempts;
      return json(
        {
          ok: false,
          error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        },
        400
      );
    }

    const isPhone = (verification?.channel || currentUser.pending_channel) === 'phone';
    const cleanedPrefs = { ...rawPrefs };
    delete cleanedPrefs._verification;
    const cleanedPrefsJson = JSON.stringify(cleanedPrefs);

    if (isPhone) {
      await env.DB.prepare(
        `UPDATE users SET verified_phone = 1, pending_code = NULL, pending_channel = NULL, preferences_json = ? WHERE id = ?`
      )
        .bind(cleanedPrefsJson, currentUser.id)
        .run();
    } else {
      await env.DB.prepare(
        `UPDATE users SET verified_email = 1, pending_code = NULL, pending_channel = NULL, preferences_json = ? WHERE id = ?`
      )
        .bind(cleanedPrefsJson, currentUser.id)
        .run();
    }
    return json({
      ok: true,
      verifiedEmail: !isPhone ? true : Boolean(currentUser.verified_email),
      verifiedPhone: isPhone ? true : Boolean(currentUser.verified_phone),
      email: currentUser.email || '',
    });
  }

  if (path === '/api/profile' && method === 'PUT') {
    const body = await parseJson(request);
    const displayName = String(body?.displayName ?? currentUser.display_name).trim().slice(0, 48) || currentUser.username;
    const bio = String(body?.bio ?? currentUser.bio).trim().slice(0, 280);
    const avatarDataUrl = String(body?.avatarDataUrl ?? currentUser.avatar_data_url);
    if (avatarDataUrl.length > 250000) {
      return json({ ok: false, error: 'Avatar payload too large for profile storage (must be resized image or SVG).' }, 400);
    }
    const socials = {
      instagram: String(body?.socials?.instagram || '').trim().slice(0, 120),
      dribbble: String(body?.socials?.dribbble || '').trim().slice(0, 120),
      twitter: String(body?.socials?.twitter || '').trim().slice(0, 120),
      website: String(body?.socials?.website || '').trim().slice(0, 180),
    };
    await env.DB.prepare(`UPDATE users SET display_name = ?, bio = ?, avatar_data_url = ?, socials_json = ? WHERE id = ?`)
      .bind(displayName, bio, avatarDataUrl, JSON.stringify(socials), currentUser.id)
      .run();
    const updated = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(currentUser.id).first();
    const adminAccess = env?.DB ? await getAdminAccessForUser(env.DB, updated, getNowIso(env)) : null;
    return json({ ok: true, user: sanitizeUserRow(updated, env, getNowIso(env), adminAccess) });
  }

  if (path === '/api/friends/requests' && method === 'GET') {
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, friends: bundle.friends, friendRequests: bundle.friendRequests });
  }

  if (path === '/api/friends' && method === 'POST') {
    const body = await parseJson(request);
    const targetHandle = String(body?.username || '').trim().replace(/^@/, '');
    const targetUserIdInput = typeof body?.targetUserId === 'string' ? body.targetUserId.trim() : '';
    if (!targetHandle && !targetUserIdInput) {
      return json({ ok: false, error: 'Enter a @username to add.' }, 400);
    }

    const targetUser = targetUserIdInput
      ? await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(targetUserIdInput).first()
      : await env.DB.prepare(`SELECT * FROM users WHERE LOWER(username) = ? LIMIT 1`)
          .bind(targetHandle.toLowerCase())
          .first();

    if (!targetUser) {
      return json(
        {
          ok: false,
          error: targetHandle
            ? `No account "@${targetHandle}" exists yet — ask them to sign up first.`
            : 'No matching account exists yet.',
        },
        404
      );
    }
    if (targetUser.id === currentUser.id) {
      return json({ ok: false, error: 'You cannot add yourself as a friend.' }, 400);
    }
    if (targetUser.suspended_at) {
      return json(
        { ok: false, code: 'ACCOUNT_SUSPENDED', error: 'Cannot send a friend request to a suspended account.' },
        403
      );
    }

    const alreadyMutual = await env.DB.prepare(
      `SELECT 1 AS linked FROM friends f1 WHERE f1.user_id = ? AND f1.friend_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f1.friend_id AND f2.friend_id = f1.user_id) LIMIT 1`
    )
      .bind(currentUser.id, targetUser.id)
      .first();
    if (alreadyMutual) {
      return json({ ok: false, code: 'ALREADY_FRIENDS', error: 'You are already friends.' }, 409);
    }

    const nowIso = getNowIso(env);
    const reversePending = await env.DB.prepare(
      `SELECT * FROM friend_requests WHERE sender_id = ? AND recipient_id = ? AND status = 'pending' LIMIT 1`
    )
      .bind(targetUser.id, currentUser.id)
      .first();

    if (reversePending) {
      const [, , autoUpdateRes] = await env.DB.batch([
        env.DB.prepare(
          `INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) SELECT recipient_id, sender_id, ? FROM friend_requests WHERE id = ? AND sender_id = ? AND recipient_id = ? AND status = 'pending'`
        ).bind(nowIso, reversePending.id, targetUser.id, currentUser.id),
        env.DB.prepare(
          `INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) SELECT sender_id, recipient_id, ? FROM friend_requests WHERE id = ? AND sender_id = ? AND recipient_id = ? AND status = 'pending'`
        ).bind(nowIso, reversePending.id, targetUser.id, currentUser.id),
        env.DB.prepare(
          `UPDATE friend_requests SET status = 'accepted', responded_at = ? WHERE id = ? AND sender_id = ? AND recipient_id = ? AND status = 'pending'`
        ).bind(nowIso, reversePending.id, targetUser.id, currentUser.id),
      ]);
      if ((autoUpdateRes?.meta?.changes ?? 0) === 1) {
        const bundle = await loadUserBundle(currentUser, env);
        return json({
          ok: true,
          status: 'accepted',
          alreadyMutual: true,
          friends: bundle.friends,
          friendRequests: bundle.friendRequests,
        });
      }
      const nowMutual = await env.DB.prepare(
        `SELECT 1 AS linked FROM friends f1 WHERE f1.user_id = ? AND f1.friend_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f1.friend_id AND f2.friend_id = f1.user_id) LIMIT 1`
      )
        .bind(currentUser.id, targetUser.id)
        .first();
      if (nowMutual) {
        return json({ ok: false, code: 'ALREADY_FRIENDS', error: 'You are already friends.' }, 409);
      }
    }

    const existingOutgoing = await env.DB.prepare(
      `SELECT * FROM friend_requests WHERE sender_id = ? AND recipient_id = ? LIMIT 1`
    )
      .bind(currentUser.id, targetUser.id)
      .first();

    if (existingOutgoing && existingOutgoing.status === 'pending') {
      const bundle = await loadUserBundle(currentUser, env);
      return json({
        ok: true,
        status: 'pending',
        duplicate: true,
        requestId: existingOutgoing.id,
        friends: bundle.friends,
        friendRequests: bundle.friendRequests,
      });
    }

    const generatedId = `fr_${randomHex(12)}`;
    await env.DB.prepare(
      `INSERT INTO friend_requests (id, sender_id, recipient_id, status, created_at, responded_at) VALUES (?, ?, ?, 'pending', ?, NULL) ON CONFLICT(sender_id, recipient_id) DO UPDATE SET status = 'pending', responded_at = NULL, created_at = excluded.created_at`
    )
      .bind(generatedId, currentUser.id, targetUser.id, nowIso)
      .run();

    const persistedReq = await env.DB.prepare(
      `SELECT id FROM friend_requests WHERE sender_id = ? AND recipient_id = ? LIMIT 1`
    )
      .bind(currentUser.id, targetUser.id)
      .first();

    const bundle = await loadUserBundle(currentUser, env);
    return json(
      {
        ok: true,
        status: 'pending',
        requestId: persistedReq?.id || existingOutgoing?.id || generatedId,
        friends: bundle.friends,
        friendRequests: bundle.friendRequests,
      },
      201
    );
  }

  const acceptReqMatch = path.match(/^\/api\/friends\/requests\/([^/]+)\/accept$/);
  if (acceptReqMatch && method === 'POST') {
    const reqId = safeDecodeUriComponent(acceptReqMatch[1]);
    if (!reqId) {
      return json({ ok: false, error: 'Invalid request parameter.' }, 400);
    }
    const check = await loadActionableFriendRequest(
      env.DB,
      reqId,
      currentUser.id,
      'recipient_id',
      'Only the recipient can accept this friend request.',
      'This friend request has already been handled.'
    );
    if (!check.ok) return check.response;

    const nowIso = getNowIso(env);
    const [, , updateRes] = await env.DB.batch([
      env.DB.prepare(
        `INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) SELECT sender_id, recipient_id, ? FROM friend_requests WHERE id = ? AND recipient_id = ? AND status = 'pending'`
      ).bind(nowIso, reqId, currentUser.id),
      env.DB.prepare(
        `INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) SELECT recipient_id, sender_id, ? FROM friend_requests WHERE id = ? AND recipient_id = ? AND status = 'pending'`
      ).bind(nowIso, reqId, currentUser.id),
      env.DB.prepare(
        `UPDATE friend_requests SET status = 'accepted', responded_at = ? WHERE id = ? AND recipient_id = ? AND status = 'pending'`
      ).bind(nowIso, reqId, currentUser.id),
    ]);
    if ((updateRes?.meta?.changes ?? 0) !== 1) {
      return resolveStaleFriendRequestError(env.DB, reqId, 'This friend request has already been handled.');
    }

    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, friends: bundle.friends, friendRequests: bundle.friendRequests });
  }

  const denyReqMatch = path.match(/^\/api\/friends\/requests\/([^/]+)\/(?:deny|decline)$/);
  if (denyReqMatch && method === 'POST') {
    const reqId = safeDecodeUriComponent(denyReqMatch[1]);
    if (!reqId) {
      return json({ ok: false, error: 'Invalid request parameter.' }, 400);
    }
    const check = await loadActionableFriendRequest(
      env.DB,
      reqId,
      currentUser.id,
      'recipient_id',
      'Only the recipient can decline this friend request.',
      'This friend request has already been resolved.'
    );
    if (!check.ok) return check.response;

    const nowIso = getNowIso(env);
    const updateRes = await env.DB.prepare(
      `UPDATE friend_requests SET status = 'declined', responded_at = ? WHERE id = ? AND recipient_id = ? AND status = 'pending'`
    )
      .bind(nowIso, reqId, currentUser.id)
      .run();
    if ((updateRes?.meta?.changes ?? 0) !== 1) {
      return resolveStaleFriendRequestError(env.DB, reqId, 'This friend request has already been resolved.');
    }

    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, friends: bundle.friends, friendRequests: bundle.friendRequests });
  }

  if ((path === '/api/friends/requests' || path === '/api/friends/requests/') && method === 'DELETE') {
    return json({ ok: false, error: 'Missing friend request identifier.' }, 400);
  }

  const cancelReqMatch = path.match(/^\/api\/friends\/requests\/([^/]+)$/);
  if (cancelReqMatch && method === 'DELETE') {
    const reqId = safeDecodeUriComponent(cancelReqMatch[1]);
    if (!reqId) {
      return json({ ok: false, error: 'Invalid request parameter.' }, 400);
    }
    const check = await loadActionableFriendRequest(
      env.DB,
      reqId,
      currentUser.id,
      'sender_id',
      'Only the sender can cancel this friend request.',
      'Only pending friend requests can be canceled.'
    );
    if (!check.ok) return check.response;

    const delRes = await env.DB.prepare(
      `DELETE FROM friend_requests WHERE id = ? AND sender_id = ? AND status = 'pending'`
    )
      .bind(reqId, currentUser.id)
      .run();
    if ((delRes?.meta?.changes ?? 0) !== 1) {
      return resolveStaleFriendRequestError(env.DB, reqId, 'Only pending friend requests can be canceled.');
    }

    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, friends: bundle.friends, friendRequests: bundle.friendRequests });
  }

  if (path.startsWith('/api/friends/') && method === 'DELETE') {
    const decodedTarget = safeDecodeUriComponent(path.slice('/api/friends/'.length));
    const targetId = decodedTarget ? decodedTarget.trim() : '';
    if (!targetId || targetId.includes('/') || targetId === 'requests') {
      return json({ ok: false, error: 'Invalid friend identifier.' }, 400);
    }
    await env.DB.batch([
      env.DB.prepare(`DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`).bind(
        currentUser.id,
        targetId,
        targetId,
        currentUser.id
      ),
      env.DB.prepare(
        `DELETE FROM friend_requests WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)`
      ).bind(currentUser.id, targetId, targetId, currentUser.id),
    ]);
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, friends: bundle.friends, friendRequests: bundle.friendRequests });
  }

  // 10. Saved Colors (with Storage Cap Enforcement)
  if (path === '/api/saved/colors' && method === 'POST') {
    const body = await parseJson(request);
    const hex = normalizeHex(body?.hex);
    if (!hex) return json({ ok: false, error: 'Invalid HEX color.' }, 400);

    const nowIso = getNowIso(env);
    const { effectiveTier: tier, entitlements } = resolveUserIdentitySummary(currentUser, env, nowIso, {
      adminRole: adminAccess?.role || null,
    });

    const existing = await env.DB.prepare(
      `SELECT id FROM saved_colors WHERE user_id = ? AND hex = ? LIMIT 1`
    )
      .bind(currentUser.id, hex)
      .first();

    if (!existing && !entitlements.unlimited) {
      const countRow = await env.DB.prepare(
        `SELECT COUNT(*) AS cnt FROM saved_colors WHERE user_id = ?`
      )
        .bind(currentUser.id)
        .first();
      const current = Number(countRow?.cnt || 0);
      if (current >= entitlements.maxSavedColors) {
        const nextLimit = entitlements.maxSavedColors < 50 ? '50 (Plus) or 200 (Pro)' : '200 (Pro)';
        return json(
          {
            ok: false,
            code: 'STORAGE_LIMIT_REACHED',
            error: `Storage limit reached for ${entitlements.label} tier (${entitlements.maxSavedColors} colors). Upgrade to unlock ${nextLimit} saved colors.`,
            tier,
            current,
            limit: entitlements.maxSavedColors,
          },
          403
        );
      }
    }

    const id = `col_${crypto.randomUUID()}`;
    const name = String(body?.name || hex).trim().slice(0, 60);
    const meta = JSON.stringify(body?.meta || {});
    await env.DB.prepare(
      `INSERT OR REPLACE INTO saved_colors (id, user_id, hex, name, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(id, currentUser.id, hex, name, meta, nowIso)
      .run();
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedColors: bundle.savedColors }, 201);
  }

  if (path.startsWith('/api/saved/colors/') && method === 'DELETE') {
    const key = decodeURIComponent(path.slice('/api/saved/colors/'.length));
    if (key === 'all') {
      await env.DB.prepare(`DELETE FROM saved_colors WHERE user_id = ?`).bind(currentUser.id).run();
    } else {
      await env.DB.prepare(`DELETE FROM saved_colors WHERE user_id = ? AND (id = ? OR hex = ?)`)
        .bind(currentUser.id, key, normalizeHex(key) || key)
        .run();
    }
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedColors: bundle.savedColors });
  }

  // 11. Saved Palettes (with Storage Cap Enforcement)
  if (path === '/api/saved/palettes' && method === 'POST') {
    const body = await parseJson(request);
    const colors = (Array.isArray(body?.colors) ? body.colors : []).map((c: any) => normalizeHex(c)).filter(Boolean).slice(0, 5);
    if (colors.length < 2) return json({ ok: false, error: 'Palette requires 2–5 valid colors.' }, 400);

    const nowIso = getNowIso(env);
    const { effectiveTier: tier, entitlements } = resolveUserIdentitySummary(currentUser, env, nowIso, {
      adminRole: adminAccess?.role || null,
    });

    if (!entitlements.unlimited) {
      const countRow = await env.DB.prepare(
        `SELECT COUNT(*) AS cnt FROM saved_palettes WHERE user_id = ?`
      )
        .bind(currentUser.id)
        .first();
      const current = Number(countRow?.cnt || 0);
      if (current >= entitlements.maxSavedPalettes) {
        const nextLimit = entitlements.maxSavedPalettes < 15 ? '15 (Plus) or 50 (Pro)' : '50 (Pro)';
        return json(
          {
            ok: false,
            code: 'STORAGE_LIMIT_REACHED',
            error: `Storage limit reached for ${entitlements.label} tier (${entitlements.maxSavedPalettes} palettes). Upgrade to unlock ${nextLimit} saved palettes.`,
            tier,
            current,
            limit: entitlements.maxSavedPalettes,
          },
          403
        );
      }
    }

    const id = `pal_${crypto.randomUUID()}`;
    const name = String(body?.name || 'Untitled Palette').trim().slice(0, 60) || 'Untitled Palette';
    await env.DB.prepare(
      `INSERT INTO saved_palettes (id, user_id, name, colors_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(id, currentUser.id, name, JSON.stringify(colors), nowIso, nowIso)
      .run();
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedPalettes: bundle.savedPalettes }, 201);
  }

  if (path.startsWith('/api/saved/palettes/') && method === 'PUT') {
    const id = decodeURIComponent(path.slice('/api/saved/palettes/'.length));
    const body = await parseJson(request);
    const colors = (Array.isArray(body?.colors) ? body.colors : []).map((c: any) => normalizeHex(c)).filter(Boolean).slice(0, 5);
    const name = String(body?.name || 'Untitled Palette').trim().slice(0, 60) || 'Untitled Palette';
    if (colors.length < 2) return json({ ok: false, error: 'Palette requires 2–5 valid colors.' }, 400);
    await env.DB.prepare(
      `UPDATE saved_palettes SET name = ?, colors_json = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    )
      .bind(name, JSON.stringify(colors), getNowIso(env), id, currentUser.id)
      .run();
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedPalettes: bundle.savedPalettes });
  }

  if (path.startsWith('/api/saved/palettes/') && method === 'DELETE') {
    const key = decodeURIComponent(path.slice('/api/saved/palettes/'.length));
    if (key === 'all') {
      await env.DB.prepare(`DELETE FROM saved_palettes WHERE user_id = ?`).bind(currentUser.id).run();
    } else {
      await env.DB.prepare(`DELETE FROM saved_palettes WHERE user_id = ? AND id = ?`).bind(currentUser.id, key).run();
    }
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedPalettes: bundle.savedPalettes });
  }

  // 12. Community Feed Posts
  if (path === '/api/posts' && method === 'POST') {
    const body = await parseJson(request);
    const title = String(body?.title || '').trim().slice(0, 100);
    const caption = String(body?.caption || '').trim().slice(0, 2000);
    const colors = (Array.isArray(body?.colors) ? body.colors : [])
      .map((c: any) => normalizeHex(c))
      .filter((c: string | null): c is string => Boolean(c))
      .slice(0, 8);

    const rawTagsInput: string[] = Array.isArray(body?.tags)
      ? body.tags.map((t: any) => String(t || ''))
      : typeof body?.tags === 'string'
        ? body.tags.split(/[\s,]+/)
        : [];
    const seenTags = new Set<string>();
    const tags: string[] = [];
    for (const rawTag of rawTagsInput) {
      const cleaned = String(rawTag || '').trim().replace(/^#+/, '').trim().slice(0, 32);
      if (!cleaned) continue;
      const lower = cleaned.toLowerCase();
      if (seenTags.has(lower)) continue;
      seenTags.add(lower);
      tags.push(cleaned);
      if (tags.length >= 10) break;
    }

    let imageDataUrl: string | null = null;
    if (body?.imageDataUrl !== undefined && body?.imageDataUrl !== null && String(body.imageDataUrl).trim() !== '') {
      const rawImg = String(body.imageDataUrl).trim();
      if (
        rawImg.length > 500000 ||
        !/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(rawImg)
      ) {
        return json(
          {
            ok: false,
            error: 'Invalid or oversized image attachment. Upload a PNG, JPEG, WebP, or GIF image under 500 KB.',
          },
          400
        );
      }
      imageDataUrl = rawImg;
    }

    const rawCodeSnippet = typeof body?.codeSnippet === 'string' ? body.codeSnippet.replace(/\r\n/g, '\n').slice(0, 12000) : '';
    const hasCodeSnippet = rawCodeSnippet.trim().length > 0;
    const rawCodeLang = typeof body?.codeLanguage === 'string' ? body.codeLanguage.trim().toLowerCase().slice(0, 24) : '';
    const customCodeLang = typeof body?.customCodeLanguage === 'string' ? body.customCodeLanguage.trim().slice(0, 24) : '';
    const shouldAutoFormat = body?.autoFormat !== false;

    let codeSnippet: string | null = null;
    let codeLanguage: string | null = null;
    if (hasCodeSnippet) {
      const formatRes = formatCodeSnippet(rawCodeSnippet, rawCodeLang || 'other', customCodeLang);
      codeSnippet = (shouldAutoFormat ? formatRes.formatted : rawCodeSnippet).slice(0, 12000);
      codeLanguage = (formatRes.resolvedBadgeLabel || rawCodeLang || 'css').toLowerCase().slice(0, 24);
    }

    if (!title) return json({ ok: false, error: 'Post title is required.' }, 400);

    let kind: 'palette' | 'color' | 'note' = 'note';
    if (colors.length === 0 || body?.kind === 'note') {
      kind = 'note';
    } else if (colors.length >= 2) {
      kind = 'palette';
    } else {
      kind = 'color';
    }

    const postId = `post_${crypto.randomUUID()}`;
    const nowIso = getNowIso(env);
    await env.DB.prepare(
      `INSERT INTO posts (id, author_id, kind, title, caption, colors_json, tags_json, image_data_url, code_snippet, code_language, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        postId,
        currentUser.id,
        kind,
        title,
        caption,
        JSON.stringify(colors),
        JSON.stringify(tags),
        imageDataUrl,
        codeSnippet,
        codeLanguage,
        nowIso
      )
      .run();

    const post = {
      id: postId,
      kind,
      title,
      caption,
      colors,
      tags,
      imageDataUrl,
      codeSnippet,
      codeLanguage,
      createdAt: nowIso,
      author: sanitizePublicAuthor(
        {
          ...currentUser,
          admin_role: adminAccess?.role || null,
          custom_badge: adminAccess?.customBadge ?? null,
          custom_badge_label: adminAccess?.customBadgeLabel ?? null,
        },
        env,
        nowIso
      ),
      likeCount: 0,
      saveCount: 0,
      likedByMe: false,
      savedByMe: false,
    };
    return json({ ok: true, post }, 201);
  }

  const likeMatch = path.match(/^\/api\/posts\/([^/]+)\/like$/);
  if (likeMatch && method === 'POST') {
    const postId = decodeURIComponent(likeMatch[1]);
    const postRow = await env.DB.prepare(`SELECT id FROM posts WHERE id = ? LIMIT 1`).bind(postId).first();
    if (!postRow) return json({ ok: false, error: 'Post not found.' }, 404);
    const existing = await env.DB.prepare(`SELECT post_id FROM post_likes WHERE post_id = ? AND user_id = ? LIMIT 1`)
      .bind(postId, currentUser.id)
      .first();
    if (existing) {
      await env.DB.prepare(`DELETE FROM post_likes WHERE post_id = ? AND user_id = ?`).bind(postId, currentUser.id).run();
    } else {
      await env.DB.prepare(`INSERT INTO post_likes (post_id, user_id, created_at) VALUES (?, ?, ?)`)
        .bind(postId, currentUser.id, getNowIso(env))
        .run();
    }
    const countRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM post_likes WHERE post_id = ?`).bind(postId).first();
    return json({
      ok: true,
      liked: !existing,
      likeCount: Number(countRow?.cnt || 0),
    });
  }

  const saveMatch = path.match(/^\/api\/posts\/([^/]+)\/save$/);
  if (saveMatch && method === 'POST') {
    const postId = decodeURIComponent(saveMatch[1]);
    const postRow = await env.DB.prepare(`SELECT * FROM posts WHERE id = ? LIMIT 1`).bind(postId).first();
    if (!postRow) return json({ ok: false, error: 'Post not found.' }, 404);
    const existing = await env.DB.prepare(`SELECT post_id FROM post_saves WHERE post_id = ? AND user_id = ? LIMIT 1`)
      .bind(postId, currentUser.id)
      .first();
    if (existing) {
      await env.DB.prepare(`DELETE FROM post_saves WHERE post_id = ? AND user_id = ?`).bind(postId, currentUser.id).run();
    } else {
      let colors: string[] = [];
      try {
        colors = JSON.parse(postRow.colors_json || '[]');
      } catch {
        colors = [];
      }

      const nowIso = getNowIso(env);
      const { effectiveTier: tier, entitlements } = resolveUserIdentitySummary(currentUser, env, nowIso, {
        adminRole: adminAccess?.role || null,
      });

      if (!entitlements.unlimited) {
        if (colors.length >= 2) {
          const countRow = await env.DB.prepare(
            `SELECT COUNT(*) AS cnt FROM saved_palettes WHERE user_id = ?`
          )
            .bind(currentUser.id)
            .first();
          const current = Number(countRow?.cnt || 0);
          if (current >= entitlements.maxSavedPalettes) {
            const nextLimit = entitlements.maxSavedPalettes < 15 ? 15 : 50;
            return json(
              {
                ok: false,
                code: 'STORAGE_LIMIT_REACHED',
                error: `Storage limit reached for ${entitlements.label} tier (${entitlements.maxSavedPalettes} palettes). Upgrade to Pro for ${nextLimit} saved palettes.`,
                tier,
                current,
                limit: entitlements.maxSavedPalettes,
              },
              403
            );
          }
        } else if (colors.length === 1) {
          const hex = normalizeHex(colors[0]);
          if (hex) {
            const existingCol = await env.DB.prepare(
              `SELECT id FROM saved_colors WHERE user_id = ? AND hex = ? LIMIT 1`
            )
              .bind(currentUser.id, hex)
              .first();
            if (!existingCol) {
              const countRow = await env.DB.prepare(
                `SELECT COUNT(*) AS cnt FROM saved_colors WHERE user_id = ?`
              )
                .bind(currentUser.id)
                .first();
              const current = Number(countRow?.cnt || 0);
              if (current >= entitlements.maxSavedColors) {
                const nextLimit = entitlements.maxSavedColors < 50 ? 50 : 200;
                return json(
                  {
                    ok: false,
                    code: 'STORAGE_LIMIT_REACHED',
                    error: `Storage limit reached for ${entitlements.label} tier (${entitlements.maxSavedColors} colors). Upgrade to Pro for ${nextLimit} saved colors.`,
                    tier,
                    current,
                    limit: entitlements.maxSavedColors,
                  },
                  403
                );
              }
            }
          }
        }
      }

      await env.DB.prepare(`INSERT INTO post_saves (post_id, user_id, created_at) VALUES (?, ?, ?)`)
        .bind(postId, currentUser.id, nowIso)
        .run();

      if (colors.length >= 2) {
        await env.DB.prepare(
          `INSERT INTO saved_palettes (id, user_id, name, colors_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`
        )
          .bind(`pal_${crypto.randomUUID()}`, currentUser.id, postRow.title || 'Community Palette', JSON.stringify(colors.slice(0, 5)), nowIso, nowIso)
          .run();
      } else if (colors.length === 1) {
        const hex = normalizeHex(colors[0]);
        if (hex) {
          await env.DB.prepare(
            `INSERT OR REPLACE INTO saved_colors (id, user_id, hex, name, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`
          )
            .bind(`col_${crypto.randomUUID()}`, currentUser.id, hex, postRow.title || hex, '{}', nowIso)
            .run();
        }
      }
    }
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, saved: !existing, savedColors: bundle.savedColors, savedPalettes: bundle.savedPalettes });
  }

  if (path.startsWith('/api/posts/') && method === 'DELETE') {
    const postId = decodeURIComponent(path.slice('/api/posts/'.length));
    await env.DB.prepare(`DELETE FROM posts WHERE id = ? AND author_id = ?`).bind(postId, currentUser.id).run();
    return json({ ok: true });
  }

  return json({ ok: false, error: 'API route not found.' }, 404);
}
