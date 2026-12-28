import type {
  Env,
  UserProfile,
  AiQuotaState,
  PlanTier,
  AdminAccessSummary,
  FriendRequestRecord,
  PostComment,
  PostStyleConfig,
  SupportSessionInfo,
  UserAssignedBadge,
  EncryptedE2eeBackup,
} from '../types/prizm.ts';
import {
  answerStudioAssistantMessage,
  scorePromptCreditCost,
  suggestHarmoniesForBase,
  synthesizeMoodPalette,
} from '../utils/prizmIntelligence.ts';
import { enhanceAssistantReplyWithCloudAi } from './aiBrain.ts';
import {
  loadUserBadgesMap,
  recordWatchlistedActivity,
  resolveExistingMentionHandles,
  sanitizePostStyleConfig,
} from './moderationHelpers.ts';
import { extractMentionHandles } from '../utils/mentions.ts';
import {
  DM_ENCRYPTED_PAYLOAD_MAX_CHARS,
  parseStoredPostFile,
  parseStoredPostImages,
  validatePostAttachments,
} from '../utils/attachments.ts';
import {
  MAX_REACTIONS_PER_USER_PER_MESSAGE,
  isValidReactionEmoji,
  summarizeReactions,
} from '../utils/emoji.ts';
import type { ReactionSummary } from '../utils/emoji.ts';
import { sanitizePreferenceHex } from '../utils/siteStateHelpers.ts';
import { avatarImageResponse, avatarUrlFor } from './avatarUrls.ts';
import {
  APPEAL_EMAIL,
  NOREPLY_EMAIL,
  NOREPLY_SENDER,
  PRIZM_SITE_ORIGIN,
  SUPPORT_EMAIL,
} from '../utils/contactEmails.ts';
import { matchCandidateUsernameAgainstKeywords } from './keywordModeration.ts';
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
  PRODUCT_PLAN_IDS,
  lifetimeTierOf,
  planChangeProblem,
  isPaidTier,
  nextLimitStep,
} from '../utils/plans.ts';
import {
  hashPassword,
  makeSessionCookieHeader,
  makeSupportSessionCookieHeader,
  parseSessionCookie,
  parseSupportSessionCookie,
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
  recordAuditLog,
} from './admin.ts';
import {
  SUPPORT_TAKEOVER_ACTIVE_TTL_MS,
  readSupportTakeover,
  sanitizeSupportTelemetry,
  toPublicSupportSessionInfo,
  writeSupportTakeover,
} from './supportTakeover.ts';
import { LIVE_SHEET_EXPORT_PATH, handleLiveSheetExport } from './dataExport.ts';
import { autoRefundRefusalMessage, decideAutoRefund, invoicePaymentRef } from './refunds.ts';
import { SAFETY_REFUSAL, detectSafetyPatterns, recordAiSafetyFlags } from './aiSafety.ts';
import type { SafetyFlag } from './aiSafety.ts';
import { IMAGE_PROXY_PATH, handleImageProxy } from './imageProxy.ts';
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

// Only the product plans are sold (2026-12-13). Plus, Pro and Premium stay valid for the people who have them.
const PURCHASABLE_PLANS = new Set<string>(PRODUCT_PLAN_IDS);
// A paid session or renewal for an earlier plan (started before the switch) still activates: Stripe already charged it.
const ACTIVATABLE_PLANS = new Set<string>(Object.keys(PLAN_CATALOG).filter((id) => id !== 'free' && id !== 'owner'));

function computePlanExpiry(planId: string, nowIso: string): string | null {
  const nowMs = Date.parse(nowIso) || Date.now();
  if (planId.endsWith('_monthly')) return new Date(nowMs + 31 * 24 * 60 * 60 * 1000).toISOString();
  if (planId.endsWith('_yearly')) return new Date(nowMs + 366 * 24 * 60 * 60 * 1000).toISOString();
  return null;
}

/** The storage-limit message: what the account holds now and what the next plan up saves. */
function storageLimitMessage(entitlements: any, kind: 'palettes' | 'colors'): string {
  const limit = kind === 'palettes' ? entitlements.maxSavedPalettes : entitlements.maxSavedColors;
  const step = nextLimitStep(entitlements);
  const more = step ? ` ${step.name === 'Full' ? 'Prizm Full' : 'Any paid plan'} saves up to ${(kind === 'palettes' ? step.palettes : step.colors).toLocaleString('en-US')}.` : '';
  return `You've saved ${limit.toLocaleString('en-US')} ${kind}, the most your plan holds.${more}`;
}

/** When a subscription ends, an account goes back to the lifetime plan it kept underneath, or to free. */
async function endSubscription(env: Env, userRow: any): Promise<void> {
  const rawPrefs = readRawPreferences(userRow);
  const billing = rawPrefs._billing && typeof rawPrefs._billing === 'object' ? rawPrefs._billing : {};
  const fallback = lifetimeTierOf(userRow) || 'free';
  await env.DB.prepare(`UPDATE users SET plan_tier = ?, premium_expires_at = NULL WHERE id = ?`).bind(fallback, userRow.id).run();
  await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
    .bind(JSON.stringify({ ...rawPrefs, _billing: { ...billing, lifetimeTier: null, stripeSubscriptionId: null } }), userRow.id)
    .run();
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
    _passwordChange: _internalPasswordChange,
    _loginGuard: _internalLoginGuard,
    _adminStepUp: _internalAdminStepUp,
    _supportSession: _internalSupportSession,
    _forcePasswordReset: _internalForcePasswordReset,
    ...publicPrefs
  } = prefs || {};
  return publicPrefs;
}

/** Wrong current-password attempts allowed before password changes are paused. */
const PASSWORD_CHANGE_MAX_FAILURES = 5;
const PASSWORD_CHANGE_LOCK_MS = 15 * 60 * 1000;

/**
 * Cloudflare Turnstile bot check for sign-ups. Switched on only when BOTH are set on the Worker:
 * TURNSTILE_SITE_KEY (plain variable, public) and TURNSTILE_SECRET_KEY (secret). With either
 * missing, sign-up works without the check (so local tests and old deploys keep working).
 */
function isTurnstileEnabled(env: any): boolean {
  return Boolean(env?.TURNSTILE_SITE_KEY && env?.TURNSTILE_SECRET_KEY);
}

/** Asks Cloudflare whether a Turnstile token is valid. Any failure (bad token, network) counts as "not verified". */
async function verifyTurnstileToken(env: any, token: unknown, remoteIp: string | null): Promise<boolean> {
  const response = typeof token === 'string' ? token.trim() : '';
  if (!response || response.length > 2048) return false;
  try {
    const form = new FormData();
    form.append('secret', String(env.TURNSTILE_SECRET_KEY));
    form.append('response', response);
    if (remoteIp) form.append('remoteip', remoteIp);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
    });
    if (!res.ok) return false;
    const outcome: any = await res.json();
    return outcome?.success === true;
  } catch {
    return false;
  }
}

/** Wrong sign-in passwords allowed on one account before sign-in to it is paused (stops password guessing). */
const LOGIN_MAX_FAILURES = 5;
const LOGIN_LOCK_MS = 15 * 60 * 1000;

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

const PRIZM_NOTIFICATION_SENDER = NOREPLY_SENDER;

async function sendTransactionalEmail(
  toEmail: string,
  recipientName: string,
  subject: string,
  textContent: string,
  htmlContent: string,
  env: Env,
  failureContext: string = 'transactional email',
  fromOverride?: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  // EMAIL_FROM (Worker variable) can override; otherwise the verified noreply@ domain sender.
  const sender = parseSenderIdentity(fromOverride || env.EMAIL_FROM || NOREPLY_SENDER);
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
          // Replies to automated mail (sent from noreply@) reach the support inbox.
          replyTo: { email: SUPPORT_EMAIL, name: 'Prizm Support' },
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
        reply_to: SUPPORT_EMAIL,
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

async function dispatchCommunityNotificationEmail(
  env: Env,
  request: Request,
  opts: {
    toEmail?: string | null;
    recipientName: string;
    kind: 'message_request' | 'friend_request' | 'new_message';
    actorDisplayName: string;
    targetPath: string;
  }
): Promise<void> {
  const recipientEmail = String(opts.toEmail || '').trim();
  if (!recipientEmail || !isValidEmailAddress(recipientEmail)) {
    return;
  }

  let origin = PRIZM_SITE_ORIGIN;
  try {
    origin = new URL(request.url).origin;
  } catch {
    // ignore
  }
  const viewUrl = `${origin}${opts.targetPath}`;
  const safeActor = opts.actorDisplayName.replace(/[\r\n<>]+/g, ' ').trim() || 'Someone';
  const safeRecipient = opts.recipientName.replace(/[\r\n<>]+/g, ' ').trim() || 'there';

  const subject =
    opts.kind === 'message_request'
      ? 'New Message Request'
      : opts.kind === 'friend_request'
        ? 'New Friend Request'
        : `New Message From ${safeActor}`;

  const headline =
    opts.kind === 'message_request'
      ? `${safeActor} sent you a message request on Prizm`
      : opts.kind === 'friend_request'
        ? `${safeActor} sent you a friend request on Prizm`
        : `${safeActor} sent you a new message on Prizm`;

  const actionLabel =
    opts.kind === 'friend_request' ? 'View Friend Request' : 'View in Prizm';

  // Intentionally omit any message preview/snippet for end-to-end privacy
  const textContent = `Hello ${safeRecipient},\n\n${headline}.\n\nOpen Prizm to view it:\n${viewUrl}\n`;
  const htmlContent = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #14121B; color: #F5F3FA; border-radius: 16px; border: 1px solid #2A2638;">
      <div style="font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #8B75C9; font-weight: 700; margin-bottom: 12px;">Prizm Studio</div>
      <h2 style="font-size: 20px; line-height: 1.3; margin: 0 0 12px 0; color: #FFFFFF;">${headline}</h2>
      <p style="font-size: 14px; line-height: 1.6; color: #B8B2CC; margin: 0 0 22px 0;">
        For your privacy, message content is end-to-end encrypted and never previewed by email. Click below to open Prizm.
      </p>
      <a href="${viewUrl}" style="display: inline-block; padding: 12px 22px; background: #8B75C9; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; border-radius: 10px;">
        ${actionLabel}
      </a>
    </div>
  `;

  if (Array.isArray((globalThis as any).__PRIZM_TEST_EMAILS)) {
    (globalThis as any).__PRIZM_TEST_EMAILS.push({
      from: NOREPLY_EMAIL,
      fromHeader: PRIZM_NOTIFICATION_SENDER,
      to: recipientEmail,
      subject,
      textContent,
      htmlContent,
      viewUrl,
      kind: opts.kind,
    });
  }

  const hasBrevo = Boolean(env.BREVO_API_KEY && !String(env.BREVO_API_KEY).includes('placeholder'));
  const hasResend = Boolean(env.RESEND_API_KEY && !String(env.RESEND_API_KEY).includes('placeholder'));
  if (!hasBrevo && !hasResend) {
    return;
  }

  try {
    await sendTransactionalEmail(
      recipientEmail,
      safeRecipient,
      subject,
      textContent,
      htmlContent,
      env,
      'community notification email',
      PRIZM_NOTIFICATION_SENDER
    );
  } catch {
    // Non-blocking best-effort email dispatch
  }
}

function isStaffAdminAccess(adminAccess: AdminAccessSummary | null | undefined): boolean {
  return Boolean(adminAccess && ['owner', 'admin', 'moderator'].includes(adminAccess.role));
}

function parseE2eePublicKeyJson(raw: unknown): Record<string, any> | null {
  if (!raw) return null;
  let parsed: any = raw;
  if (typeof raw === 'string') {
    if (!raw.trim()) return null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  if (typeof parsed.kty !== 'string' || typeof parsed.crv !== 'string') return null;
  if (typeof parsed.x !== 'string' || typeof parsed.y !== 'string') return null;
  return {
    kty: String(parsed.kty),
    crv: String(parsed.crv),
    x: String(parsed.x),
    y: String(parsed.y),
    ext: true,
  };
}

function parseE2eeKeyBackupJson(raw: unknown): Record<string, any> | null {
  if (!raw) return null;
  let parsed: any = raw;
  if (typeof raw === 'string') {
    if (!raw.trim()) return null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  if (
    typeof parsed.saltB64 !== 'string' ||
    typeof parsed.ivB64 !== 'string' ||
    typeof parsed.ciphertextB64 !== 'string'
  ) {
    return null;
  }
  const clean = {
    v: Number(parsed.v || 1),
    alg: typeof parsed.alg === 'string' ? parsed.alg.slice(0, 40) : 'PBKDF2-AES-GCM',
    iterations: Math.max(10000, Math.min(1000000, Number(parsed.iterations || 120000))),
    saltB64: String(parsed.saltB64),
    ivB64: String(parsed.ivB64),
    ciphertextB64: String(parsed.ciphertextB64),
  };
  if (JSON.stringify(clean).length > 16384) return null;
  return clean;
}

const DM_RETENTION_MODES = new Set(['never', '24h', 'after_viewing']);
const DM_EDIT_WINDOW_MS = 15 * 60 * 1000;

function resolveEffectiveDmRetention(
  threadStateRow: any,
  userPrefs: Record<string, any> | null | undefined
): 'never' | '24h' | 'after_viewing' {
  const threadMode = typeof threadStateRow?.retention_mode === 'string' ? threadStateRow.retention_mode : '';
  if (DM_RETENTION_MODES.has(threadMode)) return threadMode as 'never' | '24h' | 'after_viewing';
  const prefMode = typeof userPrefs?.dmRetention === 'string' ? userPrefs.dmRetention : '';
  if (DM_RETENTION_MODES.has(prefMode)) return prefMode as 'never' | '24h' | 'after_viewing';
  return 'never';
}

function computeDmVisibleAfterIso(
  threadStateRow: any,
  retentionMode: 'never' | '24h' | 'after_viewing',
  nowIso: string
): string | null {
  let cutoffMs = 0;
  for (const ts of [threadStateRow?.cleared_before_at, threadStateRow?.deleted_at]) {
    if (typeof ts === 'string' && ts) {
      const ms = Date.parse(ts);
      if (Number.isFinite(ms) && ms > cutoffMs) cutoffMs = ms;
    }
  }
  if (retentionMode === '24h') {
    const nowMs = Date.parse(nowIso) || Date.now();
    const windowStartMs = nowMs - 24 * 60 * 60 * 1000;
    if (windowStartMs > cutoffMs) cutoffMs = windowStartMs;
  }
  return cutoffMs > 0 ? new Date(cutoffMs).toISOString() : null;
}

async function getFollowCountsForUser(
  db: any,
  userId: string
): Promise<{ followersCount: number; followingCount: number }> {
  if (!db || !userId) return { followersCount: 0, followingCount: 0 };
  try {
    const [followersRow, followingRow] = await Promise.all([
      db.prepare(`SELECT COUNT(*) AS cnt FROM user_follows WHERE following_id = ?`).bind(userId).first(),
      db.prepare(`SELECT COUNT(*) AS cnt FROM user_follows WHERE follower_id = ?`).bind(userId).first(),
    ]);
    return {
      followersCount: Number(followersRow?.cnt || 0),
      followingCount: Number(followingRow?.cnt || 0),
    };
  } catch {
    return { followersCount: 0, followingCount: 0 };
  }
}

function enforceNotFrozen(userRow: any): Response | null {
  if (!userRow) return null;
  const isFrozen = userRow.account_status === 'frozen' || Boolean(userRow.frozen_at);
  if (!isFrozen) return null;
  return json(
    {
      ok: false,
      code: 'ACCOUNT_FROZEN',
      appealEmail: APPEAL_EMAIL,
      frozenReason: userRow.frozen_reason || '',
      error:
        `Your account is currently frozen. You can continue making and saving colors and palettes, while creating posts, commenting, adding friends, and sending messages are blocked. Appeals may be sent to ${APPEAL_EMAIL}.`,
    },
    403
  );
}

function makeConversationKey(uidA: string, uidB: string): string {
  return [String(uidA), String(uidB)].sort().join(':');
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
  // A lifetime purchase is never replaced: it waits underneath and comes back if the subscription ends.
  const heldForLife = lifetimeTierOf(userRow) || (isRecurringTier(planId) && !isRecurringTier(userRow.plan_tier) && isPaidTier(userRow.plan_tier) && userRow.plan_tier !== 'owner' ? userRow.plan_tier : null);
  if (heldForLife && heldForLife !== existingBilling.lifetimeTier) billingMetaPatch = { ...billingMetaPatch, lifetimeTier: heldForLife };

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
  adminAccess?: AdminAccessSummary | null,
  extra?: { assignedBadges?: UserAssignedBadge[]; viewerIsStaff?: boolean }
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

  const accountStatus: 'active' | 'frozen' | 'suspended' = row.suspended_at
    ? 'suspended'
    : row.frozen_at || row.account_status === 'frozen'
      ? 'frozen'
      : 'active';

  const result: UserProfile = {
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
    lifetimeTier: lifetimeTierOf(row),
    createdAt: row.created_at,
    isOwner: summary.isOwner,
    isCoOwner: summary.isCoOwner,
    isAdmin: summary.isAdmin,
    isModerator: summary.isModerator,
    isPro: summary.isPro,
    badge: summary.badge,
    customBadge: summary.customBadge,
    customBadgeLabel: summary.customBadgeLabel,
    effectivePlanLabel: summary.effectivePlanLabel,
    assignedBadges: extra?.assignedBadges || [],
    accountStatus,
    frozenAt: row.frozen_at || null,
    frozenReason: row.frozen_reason || '',
    suspendedAt: row.suspended_at || null,
    suspendedReason: row.suspended_reason || '',
    e2eePublicKey: parseE2eePublicKeyJson(row.e2ee_public_key_json),
    e2eeKeyBackup: parseE2eeKeyBackupJson(row.e2ee_key_backup_json) as EncryptedE2eeBackup | null,
    adminAccess: resolvedAdminAccess,
  };

  if (extra?.viewerIsStaff) {
    result.watchlisted = Boolean(row.watchlisted_at);
  }

  return result;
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

function sanitizePublicAuthor(
  row: any,
  env: any = {},
  nowIso: string = new Date().toISOString(),
  extra?: { assignedBadges?: UserAssignedBadge[]; viewerIsStaff?: boolean }
): Record<string, any> {
  const summary = resolveUserIdentitySummary(row, env, nowIso, {
    adminRole: row.admin_role ?? row.author_admin_role ?? null,
    customBadge: row.custom_badge ?? row.author_custom_badge ?? null,
    customBadgeLabel: row.custom_badge_label ?? row.author_custom_badge_label ?? null,
  });
  const authorObj: Record<string, any> = {
    id: row.peer_id || row.id,
    username: row.username,
    displayName: row.display_name,
    avatarDataUrl: row.avatar_data_url || '',
    bio: row.bio || '',
    planTier: summary.effectiveTier,
    isPro: summary.isPro,
    badge: summary.badge,
    isOwner: summary.isOwner,
    isCoOwner: summary.isCoOwner,
    isAdmin: summary.isAdmin,
    isModerator: summary.isModerator,
    customBadge: summary.customBadge,
    customBadgeLabel: summary.customBadgeLabel,
    effectivePlanLabel: summary.effectivePlanLabel,
    assignedBadges: extra?.assignedBadges || [],
  };
  const pubKey = parseE2eePublicKeyJson(row.e2ee_public_key_json);
  if (pubKey) {
    authorObj.e2eePublicKey = pubKey;
  }
  // Watchlist badge is visible strictly to Owners, Admins, and Moderators
  if (extra?.viewerIsStaff) {
    authorObj.watchlisted = Boolean(row.watchlisted_at);
  }
  return authorObj;
}

function mapFriendRequestRow(
  row: any,
  env: any = {},
  nowIso: string = new Date().toISOString(),
  extra?: { assignedBadges?: UserAssignedBadge[]; viewerIsStaff?: boolean }
): FriendRequestRecord {
  const peer = sanitizePublicAuthor(row, env, nowIso, extra);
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

async function resolveSessionState(
  request: Request,
  env: Env
): Promise<{
  user: any;
  realUser: any;
  supportSession: SupportSessionInfo | null;
  supportSessionEnded: boolean;
  suspendedUser: any;
}> {
  if (!env?.DB) {
    return { user: null, realUser: null, supportSession: null, supportSessionEnded: false, suspendedUser: null };
  }
  const token = parseSessionCookie(request);
  if (!token) {
    return { user: null, realUser: null, supportSession: null, supportSessionEnded: false, suspendedUser: null };
  }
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
    return { user: null, realUser: null, supportSession: null, supportSessionEnded: false, suspendedUser: row };
  }
  if (!row) {
    return { user: null, realUser: null, supportSession: null, supportSessionEnded: false, suspendedUser: null };
  }

  // If a forced password reset is active on this account, invalidate its session immediately.
  const actorPrefs = readRawPreferences(row);
  if (actorPrefs._forcePasswordReset) {
    try {
      await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(row.id).run();
    } catch {
      // ignore
    }
    return { user: null, realUser: null, supportSession: null, supportSessionEnded: false, suspendedUser: null };
  }

  // Optional audited support session ("View as @user"): strictly Owner/Co-Owner/Admin only,
  // verified on every request against the target user's live active session.
  const rawSupportToken = parseSupportSessionCookie(request);
  if (!rawSupportToken) {
    return { user: row, realUser: row, supportSession: null, supportSessionEnded: false, suspendedUser: null };
  }

  const clearStoredSupport = async (reason: string, targetId?: string | null, targetUsername?: string | null) => {
    try {
      if (actorPrefs._supportSession) {
        delete actorPrefs._supportSession;
        await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
          .bind(JSON.stringify(actorPrefs), row.id)
          .run();
        if (targetId) {
          await recordAuditLog(
            env.DB,
            row,
            'user.support_session.end',
            'user',
            targetId,
            { username: targetUsername || '', reason },
            nowIso
          );
        }
      }
    } catch {
      // ignore cleanup failure
    }
  };

  const storedSupport = actorPrefs._supportSession;
  if (!storedSupport || !storedSupport.tokenHash || !storedSupport.targetUserId || !storedSupport.expiresAt) {
    return { user: row, realUser: row, supportSession: null, supportSessionEnded: true, suspendedUser: null };
  }

  const nowMs = Date.parse(nowIso) || Date.now();
  const actorAccess = await getAdminAccessForUser(env.DB, row, nowIso);
  const canUseSupport =
    actorAccess?.role === 'owner' || actorAccess?.role === 'co_owner' || actorAccess?.role === 'admin';
  const expectedSupportHash = await sha256Hex(`support:${rawSupportToken}${env.SESSION_SECRET || ''}`);

  if (!canUseSupport || expectedSupportHash !== storedSupport.tokenHash) {
    await clearStoredSupport('expired_or_invalid', storedSupport.targetUserId, storedSupport.targetUsername);
    return { user: row, realUser: row, supportSession: null, supportSessionEnded: true, suspendedUser: null };
  }

  const takeover = await readSupportTakeover(env.DB, storedSupport.targetUserId);
  if (!takeover || (storedSupport.id && takeover.id !== storedSupport.id) || takeover.tokenHash !== expectedSupportHash) {
    await clearStoredSupport('ended', storedSupport.targetUserId, storedSupport.targetUsername);
    return { user: row, realUser: row, supportSession: null, supportSessionEnded: true, suspendedUser: null };
  }

  // While pending client approval, keep the admin in their own session until approved!
  if (takeover.status === 'pending') {
    if (nowMs > Date.parse(takeover.requestExpiresAt)) {
      await writeSupportTakeover(
        env.DB,
        { ...takeover, status: 'ended', endedAt: nowIso, endedBy: 'system' },
        row.id,
        nowIso
      );
      await clearStoredSupport('request_expired', storedSupport.targetUserId, storedSupport.targetUsername);
      return { user: row, realUser: row, supportSession: null, supportSessionEnded: true, suspendedUser: null };
    }
    return { user: row, realUser: row, supportSession: null, supportSessionEnded: false, suspendedUser: null };
  }

  if (takeover.status !== 'active' || !takeover.expiresAt || nowMs > Date.parse(takeover.expiresAt)) {
    if (takeover.status === 'active') {
      await writeSupportTakeover(
        env.DB,
        { ...takeover, status: 'ended', endedAt: nowIso, endedBy: 'system' },
        row.id,
        nowIso
      );
    }
    await clearStoredSupport(
      takeover.status === 'declined' ? 'declined' : takeover.endedBy || 'expired',
      storedSupport.targetUserId,
      storedSupport.targetUsername
    );
    return { user: row, realUser: row, supportSession: null, supportSessionEnded: true, suspendedUser: null };
  }

  const targetRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`)
    .bind(storedSupport.targetUserId)
    .first();
  if (!targetRow || targetRow.suspended_at) {
    await writeSupportTakeover(
      env.DB,
      { ...takeover, status: 'ended', endedAt: nowIso, endedBy: 'system' },
      row.id,
      nowIso
    );
    await clearStoredSupport('target_unavailable', storedSupport.targetUserId, storedSupport.targetUsername);
    return { user: row, realUser: row, supportSession: null, supportSessionEnded: true, suspendedUser: null };
  }

  const targetPrefs = readRawPreferences(targetRow);
  if (targetPrefs._forcePasswordReset) {
    await writeSupportTakeover(
      env.DB,
      { ...takeover, status: 'ended', endedAt: nowIso, endedBy: 'system' },
      row.id,
      nowIso
    );
    await clearStoredSupport('target_password_reset_forced', targetRow.id, targetRow.username);
    return { user: row, realUser: row, supportSession: null, supportSessionEnded: true, suspendedUser: null };
  }

  // Enforce active-session requirement on every request: if the target user signs out or
  // their session expires/is revoked, support access terminates immediately.
  const activeTargetSess = await env.DB.prepare(
    `SELECT COUNT(*) AS cnt FROM sessions WHERE user_id = ? AND expires_at > ?`
  )
    .bind(targetRow.id, nowIso)
    .first();
  if (Number(activeTargetSess?.cnt || 0) <= 0) {
    await writeSupportTakeover(
      env.DB,
      { ...takeover, status: 'ended', endedAt: nowIso, endedBy: 'system' },
      row.id,
      nowIso
    );
    await clearStoredSupport('target_session_inactive', targetRow.id, targetRow.username);
    return { user: row, realUser: row, supportSession: null, supportSessionEnded: true, suspendedUser: null };
  }

  return {
    user: targetRow,
    realUser: row,
    supportSession: toPublicSupportSessionInfo(takeover),
    supportSessionEnded: false,
    suspendedUser: null,
  };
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

  const [
    colorsRes,
    palettesRes,
    friendsRes,
    incomingReqRes,
    outgoingReqRes,
    pmRes,
    adminAccess,
    siteStatus,
    unreadDmRes,
    pendingDmReqRes,
    followCounts,
    bioMentions,
  ] = await Promise.all([
    env.DB.prepare(`SELECT * FROM saved_colors WHERE user_id = ? ORDER BY created_at DESC`).bind(uid).all(),
    env.DB.prepare(`SELECT * FROM saved_palettes WHERE user_id = ? ORDER BY updated_at DESC`).bind(uid).all(),
    env.DB.prepare(
      `SELECT u.id, u.username, u.display_name, u.avatar_data_url, u.bio, u.plan_tier, u.premium_expires_at, u.email, u.watchlisted_at, u.e2ee_public_key_json, au.role AS admin_role, au.custom_badge, au.custom_badge_label FROM friends f JOIN users u ON u.id = f.friend_id LEFT JOIN admin_users au ON au.user_id = u.id WHERE f.user_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f.friend_id AND f2.friend_id = f.user_id) ORDER BY f.created_at DESC`
    )
      .bind(uid)
      .all(),
    env.DB.prepare(
      `SELECT fr.id AS req_id, fr.sender_id, fr.recipient_id, fr.status, fr.created_at, fr.responded_at, u.id AS peer_id, u.username, u.display_name, u.avatar_data_url, u.bio, u.plan_tier, u.premium_expires_at, u.email, u.watchlisted_at, u.e2ee_public_key_json, au.role AS admin_role, au.custom_badge, au.custom_badge_label FROM friend_requests fr JOIN users u ON u.id = fr.sender_id LEFT JOIN admin_users au ON au.user_id = u.id WHERE fr.recipient_id = ? AND fr.status = 'pending' ORDER BY fr.created_at DESC`
    )
      .bind(uid)
      .all(),
    env.DB.prepare(
      `SELECT fr.id AS req_id, fr.sender_id, fr.recipient_id, fr.status, fr.created_at, fr.responded_at, u.id AS peer_id, u.username, u.display_name, u.avatar_data_url, u.bio, u.plan_tier, u.premium_expires_at, u.email, u.watchlisted_at, u.e2ee_public_key_json, au.role AS admin_role, au.custom_badge, au.custom_badge_label FROM friend_requests fr JOIN users u ON u.id = fr.recipient_id LEFT JOIN admin_users au ON au.user_id = u.id WHERE fr.sender_id = ? AND fr.status = 'pending' ORDER BY fr.created_at DESC`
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
    env.DB.prepare(
      `SELECT COUNT(*) AS cnt FROM direct_messages WHERE recipient_id = ? AND request_status = 'accepted' AND read_at IS NULL`
    )
      .bind(uid)
      .first(),
    env.DB.prepare(
      `SELECT COUNT(DISTINCT sender_id) AS cnt FROM direct_messages WHERE recipient_id = ? AND request_status = 'pending'`
    )
      .bind(uid)
      .first(),
    getFollowCountsForUser(env.DB, uid),
    resolveExistingMentionHandles(env.DB, [userRow.bio || '']),
  ]);

  const viewerIsStaff = isStaffAdminAccess(adminAccess);
  const allRelatedUserIds = [
    uid,
    ...(friendsRes.results || []).map((f: any) => String(f.id)),
    ...(incomingReqRes.results || []).map((r: any) => String(r.peer_id)),
    ...(outgoingReqRes.results || []).map((r: any) => String(r.peer_id)),
  ];
  const badgesMap = await loadUserBadgesMap(env.DB, allRelatedUserIds);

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

  const friends = (friendsRes.results || []).map((f: any) =>
    sanitizePublicAuthor(f, env, nowIso, {
      assignedBadges: badgesMap.get(String(f.id)) || [],
      viewerIsStaff,
    })
  );
  const friendRequests = {
    incoming: (incomingReqRes.results || []).map((r: any) =>
      mapFriendRequestRow(r, env, nowIso, {
        assignedBadges: badgesMap.get(String(r.peer_id)) || [],
        viewerIsStaff,
      })
    ),
    outgoing: (outgoingReqRes.results || []).map((r: any) =>
      mapFriendRequestRow(r, env, nowIso, {
        assignedBadges: badgesMap.get(String(r.peer_id)) || [],
        viewerIsStaff,
      })
    ),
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
  const user = sanitizeUserRow(userRow, env, nowIso, adminAccess, {
    assignedBadges: badgesMap.get(uid) || [],
    viewerIsStaff,
  });
  if (user) {
    user.aiQuota = aiQuota;
    user.savedPaymentMethods = savedPaymentMethods;
    user.adminAccess = adminAccess;
    user.followersCount = followCounts.followersCount;
    user.followingCount = followCounts.followingCount;
    user.bioMentions = bioMentions;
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
    unreadMessagesCount: Number(unreadDmRes?.cnt || 0),
    pendingMessageRequestsCount: Number(pendingDmReqRes?.cnt || 0),
  };
}

function mapPostRow(
  r: any,
  env: any = {},
  nowIso: string = new Date().toISOString(),
  extra?: { assignedBadges?: UserAssignedBadge[]; viewerIsStaff?: boolean; resolvedMentionSet?: Set<string> }
): any {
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

  const authorIsStaff = authorSummary.isOwner || authorSummary.isAdmin || authorSummary.isModerator;
  let parsedStyle: PostStyleConfig | null = null;
  if (authorIsStaff && r.style_json && r.style_json !== '{}') {
    try {
      parsedStyle = sanitizePostStyleConfig(JSON.parse(r.style_json));
    } catch {
      parsedStyle = null;
    }
  }

  const authorObj: Record<string, any> = {
    id: r.author_id,
    username: r.author_username,
    displayName: r.author_display_name,
    avatarDataUrl: avatarUrlFor(r.author_id, r.author_avatar),
    planTier: authorSummary.effectiveTier,
    isPro: authorSummary.isPro,
    badge: authorSummary.badge,
    isOwner: authorSummary.isOwner,
    isCoOwner: authorSummary.isCoOwner,
    isAdmin: authorSummary.isAdmin,
    isModerator: authorSummary.isModerator,
    customBadge: authorSummary.customBadge,
    customBadgeLabel: authorSummary.customBadgeLabel,
    effectivePlanLabel: authorSummary.effectivePlanLabel,
    assignedBadges: extra?.assignedBadges || [],
  };
  if (extra?.viewerIsStaff) {
    authorObj.watchlisted = Boolean(r.author_watchlisted_at);
  }

  const postMentionSet = extra?.resolvedMentionSet;
  const mentionedUsernames = postMentionSet
    ? extractMentionHandles(`${r.title || ''}\n${r.caption || ''}`).filter((h) =>
        postMentionSet.has(h)
      )
    : [];
  const postImageList = parseStoredPostImages(r.images_json, r.image_data_url);

  return {
    id: r.id,
    kind: r.kind,
    title: r.title,
    caption: r.caption,
    mentionedUsernames,
    colors,
    tags,
    style: parsedStyle,
    // The first image used to be sent twice (here and in `images`), doubling feed downloads.
    // Clients read `images`; `imageDataUrl` stays only for legacy posts that have no images list.
    imageDataUrl: postImageList.length ? null : r.image_data_url || null,
    images: postImageList,
    file: parseStoredPostFile(r.file_json),
    codeSnippet: r.code_snippet || null,
    codeLanguage: r.code_language || null,
    createdAt: r.created_at,
    author: authorObj,
    likeCount: Number(r.like_count || 0),
    saveCount: Number(r.save_count || 0),
    commentCount: Number(r.comment_count || 0),
    likedByMe: Boolean(r.liked_by_me),
    savedByMe: Boolean(r.saved_by_me),
  };
}

function mapCommentRow(
  r: any,
  env: Env,
  nowIso: string,
  extra?: {
    assignedBadges?: UserAssignedBadge[];
    viewerIsStaff?: boolean;
    viewerUserId?: string | null;
    resolvedMentionSet?: Set<string>;
  }
): PostComment {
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

  const author: PostComment['author'] = {
    id: r.author_id,
    username: r.author_username,
    displayName: r.author_display_name,
    avatarDataUrl: avatarUrlFor(r.author_id, r.author_avatar),
    planTier: authorSummary.effectiveTier,
    isPro: authorSummary.isPro,
    badge: authorSummary.badge,
    isOwner: authorSummary.isOwner,
    isCoOwner: authorSummary.isCoOwner,
    isAdmin: authorSummary.isAdmin,
    isModerator: authorSummary.isModerator,
    customBadge: authorSummary.customBadge,
    customBadgeLabel: authorSummary.customBadgeLabel,
    effectivePlanLabel: authorSummary.effectivePlanLabel,
    assignedBadges: extra?.assignedBadges || [],
  };

  if (extra?.viewerIsStaff) {
    author.watchlisted = Boolean(r.author_watchlisted_at);
  }

  const isAuthor = Boolean(extra?.viewerUserId && extra.viewerUserId === r.author_id);

  const commentMentionSet = extra?.resolvedMentionSet;
  const mentionedUsernames = commentMentionSet
    ? extractMentionHandles(r.body || '').filter((h) => commentMentionSet.has(h))
    : [];

  return {
    id: r.id,
    postId: r.post_id,
    parentId: r.parent_id || null,
    body: r.body,
    mentionedUsernames,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    likeCount: Number(r.like_count || 0),
    likedByMe: Boolean(r.liked_by_me),
    canEdit: isAuthor,
    canDelete: isAuthor || Boolean(extra?.viewerIsStaff),
    author,
  };
}

/** Load emoji reaction summaries for every message in one conversation (one query). */
async function loadConversationReactions(
  db: any,
  conversationKey: string,
  viewerId: string
): Promise<Map<string, ReactionSummary[]>> {
  try {
    const res = await db
      .prepare(
        `SELECT r.message_id, r.user_id, r.emoji, r.created_at FROM dm_reactions r WHERE r.message_id IN (SELECT id FROM direct_messages WHERE conversation_key = ?) ORDER BY r.created_at ASC`
      )
      .bind(conversationKey)
      .all();
    return summarizeReactions(res?.results || [], viewerId);
  } catch {
    return new Map();
  }
}

function mapDirectMessageRow(row: any, reactions?: ReactionSummary[]) {
  return {
    reactions: reactions || [],
    id: row.id,
    conversationKey: row.conversation_key,
    senderId: row.sender_id,
    recipientId: row.recipient_id,
    isRequest: Boolean(row.is_request),
    requestStatus: row.request_status || 'accepted',
    encryptedPayloadJson:
      typeof row.encrypted_payload_json === 'string'
        ? row.encrypted_payload_json
        : JSON.stringify(row.encrypted_payload_json || {}),
    senderPubJwk:
      typeof row.sender_pub_jwk === 'string'
        ? row.sender_pub_jwk
        : JSON.stringify(row.sender_pub_jwk || {}),
    recipientPubJwk: row.recipient_pub_jwk
      ? typeof row.recipient_pub_jwk === 'string'
        ? row.recipient_pub_jwk
        : JSON.stringify(row.recipient_pub_jwk)
      : null,
    iv: row.iv,
    createdAt: row.created_at,
    readAt: row.read_at || null,
    editedAt: row.edited_at || null,
    deletedAt: row.deleted_at || null,
  };
}

/** Sign-in, sign-up and account-recovery endpoints: the tight per-IP limit (AUTH_LIMITER). */
const AUTH_RATE_LIMITED_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/forgot-password',
  '/api/auth/verify-reset-code',
  '/api/auth/reset-password',
  '/api/auth/request-code',
  '/api/auth/verify-code',
  '/api/auth/change-password',
  '/api/admin/step-up/request',
]);

/**
 * Cloudflare Workers rate limiting, keyed by the visitor's IP (CF-Connecting-IP).
 * Only requests that change data are counted; reads are free. The Stripe webhook is exempt.
 * Bindings come from wrangler.jsonc ("ratelimits"); without them (tests, local preview) nothing is limited.
 * Returns a 429 response when the caller is over the limit, otherwise null.
 */
export async function checkIpRateLimit(env: any, request: Request, path: string, method: string): Promise<Response | null> {
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return null;
  if (!path.startsWith('/api/') || path === '/api/billing/webhook' || path === '/api/support-takeover/telemetry') return null;
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return null;
  const isAuth = AUTH_RATE_LIMITED_PATHS.has(path);
  const limiter = isAuth ? env?.AUTH_LIMITER : env?.API_LIMITER;
  if (!limiter || typeof limiter.limit !== 'function') return null;
  try {
    const { success } = await limiter.limit({ key: `${isAuth ? 'auth' : 'api'}:${ip}` });
    if (success) return null;
  } catch {
    return null; // never lock people out because the limiter itself failed
  }
  return json(
    {
      ok: false,
      code: 'RATE_LIMITED',
      error: isAuth
        ? 'Too many attempts from your connection. Wait a minute, then try again.'
        : 'You are doing that too fast. Wait a minute, then try again.',
      retryAfterSeconds: 60,
    },
    429
  );
}

export async function handleApiRequest(request: Request, env: Env = {} as Env, ctx?: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  // Per-IP rate limits on requests that change data (security review: IP-based rate limiting).
  const limited = await checkIpRateLimit(env, request, path, method);
  if (limited) return limited;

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

  // Public avatar images (linked from posts, comments, and announcements; cached by the browser).
  const avatarMatch = /^\/api\/avatars\/([A-Za-z0-9_-]{1,80})$/.exec(path);
  if (avatarMatch && method === 'GET') {
    if (!env?.DB) return new Response('Not found', { status: 404 });
    const row = await env.DB.prepare(`SELECT avatar_data_url FROM users WHERE id = ? LIMIT 1`)
      .bind(avatarMatch[1])
      .first();
    const image = avatarImageResponse(row?.avatar_data_url, url.searchParams.has('v'));
    return image || new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }

  // Public Site Status endpoint
  if (path === '/api/site-status' && method === 'GET') {
    return json({
      ok: true,
      siteStatus: await getSiteControls(env?.DB),
      // Public Turnstile site key for the sign-up bot check (null = check switched off).
      turnstileSiteKey: isTurnstileEnabled(env) ? String(env.TURNSTILE_SITE_KEY) : null,
    });
  }

  // Lightweight badge revision token so clients can live-refresh badges, tooltips & ranking
  if (path === '/api/badges/revision' && method === 'GET') {
    if (!env?.DB) return json({ ok: true, revision: '0' });
    const [badgeRow, assignRow, staffRow] = await Promise.all([
      env.DB.prepare(
        `SELECT COUNT(*) AS cnt, COALESCE(MAX(updated_at), '') AS latest, COALESCE(SUM(rank), 0) AS rank_sum FROM badges`
      ).first(),
      env.DB.prepare(
        `SELECT COUNT(*) AS cnt, COALESCE(MAX(created_at), '') AS latest FROM user_badges`
      ).first(),
      // Staff role / crest changes (e.g. assigning Maggie's crest) also change visible badges.
      env.DB.prepare(
        `SELECT COUNT(*) AS cnt, COALESCE(MAX(updated_at), '') AS latest FROM admin_users`
      )
        .first()
        .catch(() => null),
    ]);
    const revision = [
      Number((badgeRow as any)?.cnt ?? 0),
      String((badgeRow as any)?.latest ?? ''),
      Number((badgeRow as any)?.rank_sum ?? 0),
      Number((assignRow as any)?.cnt ?? 0),
      String((assignRow as any)?.latest ?? ''),
      Number((staffRow as any)?.cnt ?? 0),
      String((staffRow as any)?.latest ?? ''),
    ].join('|');
    return json({ ok: true, revision });
  }

  // Owner's live Google Sheet: read-only, token-authenticated (no session cookie), see dataExport.ts.
  if (path === LIVE_SHEET_EXPORT_PATH) {
    return handleLiveSheetExport(request, env, getNowIso(env));
  }

  // Image Eyedropper: read pixels from image links whose site blocks cross-site reads (see imageProxy.ts).
  if (path === IMAGE_PROXY_PATH) {
    return handleImageProxy(request);
  }

  // Pre-load session user if available so AI endpoints & guest fallbacks can meter accurately
  const {
    user: currentUser,
    realUser,
    supportSession,
    supportSessionEnded,
    suspendedUser: suspendedSessionUser,
  } = await resolveSessionState(request, env);
  const nowIso = getNowIso(env);

  let siteStatus = DEFAULT_SITE_CONTROLS;
  let adminAccess: AdminAccessSummary | null = null;
  if (env?.DB) {
    siteStatus = await getSiteControls(env.DB);
    if (currentUser) {
      adminAccess = await getAdminAccessForUser(env.DB, currentUser, nowIso);
    }
  }
  const viewerIsStaff = isStaffAdminAccess(adminAccess);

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
      path === '/api/auth/exit-support-session' ||
      path === '/api/support-takeover/respond' ||
      path === '/api/support-takeover/end' ||
      path === '/api/support-takeover/telemetry' ||
      path === '/api/auth/forgot-password' ||
      path === '/api/auth/verify-reset-code' ||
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
    if (supportSession) {
      return json(
        {
          ok: false,
          code: 'SUPPORT_SESSION_ACTIVE',
          error: 'Exit the active support session before accessing Administrator Tools.',
        },
        403
      );
    }
    return handleAdminRequest(
      request,
      path,
      method,
      env,
      currentUser,
      nowIso,
      (toEmail, recipientName, subject, textContent, htmlContent, failureContext) =>
        sendTransactionalEmail(toEmail, recipientName, subject, textContent, htmlContent, env, failureContext)
    );
  }

  // Developer Portal Engine Delegation
  if (path === '/api/portal' || path.startsWith('/api/portal/')) {
    return handlePortalRequest(request, url, env, currentUser, adminAccess, (subject, text, html) =>
      sendTransactionalEmail(SUPPORT_EMAIL, 'Prizm Support', subject, text, html, env, 'marketplace bulk-access alert')
    );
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
      `SELECT pick_date, hex, name, created_at FROM daily_color_history WHERE pick_date <= ? ORDER BY pick_date DESC LIMIT 7`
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
                  `Daily AI credit quota exceeded for today. You used your ${entitlements.dailyFreeMoodUses} free mood generations and have insufficient AI credits (40 credits needed). Credits reset at 00:00 UTC. Prizm Full includes unlimited mood generations.`,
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
              error: `Daily AI credit quota exceeded for today (${cost} credits needed, ${quota.creditsRemaining} remaining). Credits reset at 00:00 UTC. Any paid plan gives 1,500 a day and Prizm Full 3,000.`,
              aiQuota: quota,
            },
            402
          );
        }
      }

      aiQuota = await getUserAiQuota(currentUser.id, tier, entitlements, env);
    }

    // Safety layer 1 (aiSafety.ts): patterns. Sexual content involving minors is refused without calling any model.
    const patternFlags = detectSafetyPatterns(message);
    const chatHistory = Array.isArray(body?.history) ? body.history : [];
    const saveFlags = (flags: SafetyFlag[], reply: string) =>
      recordAiSafetyFlags(env?.DB, currentUser, flags, {
        message,
        reply,
        history: chatHistory,
        nowIso,
        exempt: Boolean(entitlements.unlimited),
        alertOwner: (subject, text, html) =>
          sendTransactionalEmail(SUPPORT_EMAIL, 'Prizm Support', subject, text, html, env, 'Prizm AI safety alert'),
      });
    if (patternFlags.some((f) => f.severity === 'critical')) {
      await saveFlags(patternFlags, SAFETY_REFUSAL);
      return json({
        ok: true,
        reply: SAFETY_REFUSAL,
        swatches: [],
        cssSnippet: null,
        mode: 'general',
        proLockedFormat: null,
        creditCost: 0,
        aiEngine: 'prizm-core',
        aiQuota,
      });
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
      currentPage: typeof body?.currentPage === 'string' ? body.currentPage : '',
      activeColor: body?.activeColor || '#8B75C9',
      activePalette: body?.activePalette,
      history: body?.history || [],
      imageDataUrl: body?.imageDataUrl || null,
      extractedImageColors: Array.isArray(body?.extractedImageColors) ? body.extractedImageColors : [],
      baseResult: result,
    });

    // Safety layer 2: Gemini's verdict. Only flagged messages are saved.
    const { safetyFlags = [], ...reply } = enhanced;
    // Prizm Core (no cloud model) can't talk someone through a crisis, so it gives the crisis line instead.
    if (reply.aiEngine === 'prizm-core' && patternFlags.some((f) => f.category === 'self_harm')) {
      reply.reply = SAFETY_REFUSAL.replace("I can't help with that.", "I'm sorry you're going through this, and you don't have to face it alone.");
    }
    await saveFlags([...patternFlags, ...safetyFlags], reply.reply);

    return json({ ok: true, ...reply, aiQuota });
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
        if (userId && ACTIVATABLE_PLANS.has(planId)) {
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
          const planId = ACTIVATABLE_PLANS.has(rawPlanId)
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
        const userRow: any = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userId).first();
        const currentSub = readRawPreferences(userRow)?._billing?.stripeSubscriptionId;
        // Switching plans cancels the old subscription; its deletion must not end the new one.
        if (userRow && isRecurringTier(userRow.plan_tier) && (!currentSub || !sub.id || currentSub === sub.id)) {
          await endSubscription(env, userRow);
        }
      }
    } else if (event?.type === 'charge.refunded') {
      const charge = event.data?.object || {};
      await applyPortalWebhookChargeRefunded(charge, env);
    }

    return json({ ok: true, received: true });
  }

  // 5. Public Updates Changelog Read
  if (path === '/api/updates' && method === 'GET') {
    const rowsRes = await env.DB.prepare(
      `SELECT su.*, u.username AS author_username, u.display_name AS author_display_name
       FROM site_updates su
       LEFT JOIN users u ON u.id = su.author_id
       ORDER BY su.happened_at DESC, su.created_at DESC
       LIMIT 100`
    ).all();

    const updates = (rowsRes.results || []).map((row: any) => ({
      id: row.id,
      version: row.version || '',
      category: row.category || 'release',
      title: row.title,
      summaryWhat: row.summary_what,
      happenedAt: row.happened_at,
      authorId: row.author_id || null,
      authorUsername: row.author_username || null,
      authorDisplayName: row.author_display_name || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    return json({ ok: true, updates });
  }

  // Mention existence resolution for DM/client text
  if (path === '/api/users/resolve-mentions' && method === 'POST') {
    const body = await parseJson(request);
    const rawHandles = Array.isArray(body?.handles) ? body.handles : [];
    const normalizedTexts = rawHandles
      .slice(0, 30)
      .map((h: any) => `@${String(h || '').trim().replace(/^@/, '')}`);
    const resolved = await resolveExistingMentionHandles(env.DB, normalizedTexts);
    return json({ ok: true, resolved });
  }

  // Public User Profile View (locks socials/stats/posts unless viewer is self or mutual friend)
  const publicProfileMatch = path.match(/^\/api\/profile\/([^/]+)$/);
  if (publicProfileMatch && method === 'GET') {
    const rawHandle = safeDecodeUriComponent(publicProfileMatch[1]);
    const cleanHandle = rawHandle ? rawHandle.trim().replace(/^@/, '').toLowerCase() : '';
    if (!cleanHandle) {
      return json({ ok: false, error: 'Invalid username.' }, 400);
    }

    const targetRow = await env.DB.prepare(
      `SELECT u.*, au.role AS admin_role, au.custom_badge, au.custom_badge_label
       FROM users u
       LEFT JOIN admin_users au ON au.user_id = u.id
       WHERE LOWER(u.username) = ? LIMIT 1`
    )
      .bind(cleanHandle)
      .first();

    if (!targetRow) {
      return json({ ok: false, error: `Profile "@${cleanHandle}" was not found.` }, 404);
    }
    if (targetRow.suspended_at && !viewerIsStaff) {
      return json({ ok: false, code: 'ACCOUNT_SUSPENDED', error: 'This user account is suspended.' }, 403);
    }

    const targetId = String(targetRow.id);
    const isSelf = Boolean(currentUser && currentUser.id === targetId);

    const [
      mutualRow,
      friendReqRow,
      followingRow,
      followsMeRow,
      followCounts,
      badgeMap,
      bioMentions,
    ] = await Promise.all([
      currentUser && !isSelf
        ? env.DB.prepare(
            `SELECT 1 AS linked FROM friends f1 WHERE f1.user_id = ? AND f1.friend_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f1.friend_id AND f2.friend_id = f1.user_id) LIMIT 1`
          )
            .bind(currentUser.id, targetId)
            .first()
        : Promise.resolve(null),
      currentUser && !isSelf
        ? env.DB.prepare(
            `SELECT id, sender_id, recipient_id FROM friend_requests WHERE ((sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)) AND status = 'pending' LIMIT 1`
          )
            .bind(currentUser.id, targetId, targetId, currentUser.id)
            .first()
        : Promise.resolve(null),
      currentUser && !isSelf
        ? env.DB.prepare(
            `SELECT 1 AS yes FROM user_follows WHERE follower_id = ? AND following_id = ? LIMIT 1`
          )
            .bind(currentUser.id, targetId)
            .first()
        : Promise.resolve(null),
      currentUser && !isSelf
        ? env.DB.prepare(
            `SELECT 1 AS yes FROM user_follows WHERE follower_id = ? AND following_id = ? LIMIT 1`
          )
            .bind(targetId, currentUser.id)
            .first()
        : Promise.resolve(null),
      getFollowCountsForUser(env.DB, targetId),
      loadUserBadgesMap(env.DB, [targetId]),
      resolveExistingMentionHandles(env.DB, [targetRow.bio || '']),
    ]);

    const isFriend = Boolean(mutualRow);
    const profileLocked = !isSelf && !isFriend;
    const friendRequestStatus = isFriend
      ? 'accepted'
      : friendReqRow
        ? friendReqRow.sender_id === currentUser?.id
          ? 'outgoing_pending'
          : 'incoming_pending'
        : 'none';

    const publicAuthor = sanitizePublicAuthor(targetRow, env, nowIso, {
      assignedBadges: badgeMap.get(targetId) || [],
      viewerIsStaff,
    });
    publicAuthor.bioMentions = bioMentions;

    let stats: any = null;
    let recentPosts: any[] = [];
    if (!profileLocked) {
      let socials = { instagram: '', dribbble: '', twitter: '', website: '' };
      try {
        socials = { ...socials, ...(JSON.parse(targetRow.socials_json || '{}') || {}) };
      } catch {
        socials = { instagram: '', dribbble: '', twitter: '', website: '' };
      }
      publicAuthor.socials = socials;
      publicAuthor.createdAt = targetRow.created_at;

      const viewerUid = currentUser ? currentUser.id : '';
      const [
        postsCntRow,
        friendsCntRow,
        colorsCntRow,
        palettesCntRow,
        postsRes,
      ] = await Promise.all([
        env.DB.prepare(`SELECT COUNT(*) AS cnt FROM posts WHERE author_id = ?`).bind(targetId).first(),
        env.DB.prepare(
          `SELECT COUNT(*) AS cnt FROM friends f1 WHERE f1.user_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f1.friend_id AND f2.friend_id = f1.user_id)`
        )
          .bind(targetId)
          .first(),
        env.DB.prepare(`SELECT COUNT(*) AS cnt FROM saved_colors WHERE user_id = ?`).bind(targetId).first(),
        env.DB.prepare(`SELECT COUNT(*) AS cnt FROM saved_palettes WHERE user_id = ?`).bind(targetId).first(),
        env.DB.prepare(
          `SELECT p.*, u.username AS author_username, u.display_name AS author_display_name, u.avatar_data_url AS author_avatar,
            u.plan_tier AS author_plan_tier, u.premium_expires_at AS author_premium_expires_at, u.email AS author_email,
            u.watchlisted_at AS author_watchlisted_at,
            au.role AS author_admin_role, au.custom_badge AS author_custom_badge, au.custom_badge_label AS author_custom_badge_label,
            (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = p.id) AS like_count,
            (SELECT COUNT(*) FROM post_saves ps WHERE ps.post_id = p.id) AS save_count,
            (SELECT COUNT(*) FROM post_comments pc WHERE pc.post_id = p.id) AS comment_count,
            (SELECT COUNT(*) FROM post_likes pl2 WHERE pl2.post_id = p.id AND pl2.user_id = ?) AS liked_by_me,
            (SELECT COUNT(*) FROM post_saves ps2 WHERE ps2.post_id = p.id AND ps2.user_id = ?) AS saved_by_me
           FROM posts p
           JOIN users u ON u.id = p.author_id
           LEFT JOIN admin_users au ON au.user_id = u.id
           WHERE p.author_id = ?
           ORDER BY p.created_at DESC
           LIMIT 6`
        )
          .bind(viewerUid, viewerUid, targetId)
          .all(),
      ]);

      stats = {
        postsCount: Number(postsCntRow?.cnt || 0),
        friendsCount: Number(friendsCntRow?.cnt || 0),
        savedColorsCount: Number(colorsCntRow?.cnt || 0),
        savedPalettesCount: Number(palettesCntRow?.cnt || 0),
      };

      const rawPosts = postsRes.results || [];
      const postMentions = await resolveExistingMentionHandles(
        env.DB,
        rawPosts.map((p: any) => `${p?.title || ''}\n${p?.caption || ''}`)
      );
      const resolvedMentionSet = new Set(postMentions);
      recentPosts = rawPosts.map((p: any) =>
        mapPostRow(p, env, nowIso, {
          assignedBadges: badgeMap.get(targetId) || [],
          viewerIsStaff,
          resolvedMentionSet,
        })
      );
    } else {
      publicAuthor.socials = null;
      publicAuthor.createdAt = null;
    }

    return json({
      ok: true,
      user: publicAuthor,
      isSelf,
      isFriend,
      isFollowing: Boolean(followingRow),
      followsMe: Boolean(followsMeRow),
      friendRequestStatus,
      friendRequestId: friendReqRow ? String(friendReqRow.id) : null,
      followersCount: followCounts.followersCount,
      followingCount: followCounts.followingCount,
      profileLocked,
      stats,
      recentPosts,
    });
  }

  // Public User Search (for Profile Discovery, DM & Profile Sharing)
  if (path === '/api/users/search' && method === 'GET') {
    const q = String(url.searchParams.get('q') || '').trim().replace(/^@/, '').toLowerCase();
    const likePattern = `%${q}%`;
    const rowsRes = q
      ? await env.DB.prepare(
          `SELECT u.id, u.username, u.display_name, u.avatar_data_url, u.bio, u.plan_tier, u.premium_expires_at, u.watchlisted_at, u.e2ee_public_key_json, au.role AS admin_role, au.custom_badge, au.custom_badge_label
           FROM users u
           LEFT JOIN admin_users au ON au.user_id = u.id
           WHERE u.suspended_at IS NULL AND (LOWER(u.username) LIKE ? OR LOWER(u.display_name) LIKE ?)
           ORDER BY LOWER(u.username) ASC
           LIMIT 12`
        )
          .bind(likePattern, likePattern)
          .all()
      : await env.DB.prepare(
          `SELECT u.id, u.username, u.display_name, u.avatar_data_url, u.bio, u.plan_tier, u.premium_expires_at, u.watchlisted_at, u.e2ee_public_key_json, au.role AS admin_role, au.custom_badge, au.custom_badge_label
           FROM users u
           LEFT JOIN admin_users au ON au.user_id = u.id
           WHERE u.suspended_at IS NULL
           ORDER BY u.created_at DESC
           LIMIT 12`
        ).all();

    const rawUsers = rowsRes.results || [];
    const targetIds = rawUsers.map((r: any) => String(r.id));
    const [badgeMap, friendRes, followRes] = await Promise.all([
      loadUserBadgesMap(env.DB, targetIds),
      currentUser
        ? env.DB.prepare(
            `SELECT f1.friend_id FROM friends f1 WHERE f1.user_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f1.friend_id AND f2.friend_id = f1.user_id)`
          )
            .bind(currentUser.id)
            .all()
        : Promise.resolve({ results: [] }),
      currentUser
        ? env.DB.prepare(`SELECT following_id FROM user_follows WHERE follower_id = ?`)
            .bind(currentUser.id)
            .all()
        : Promise.resolve({ results: [] }),
    ]);
    const friendSet = new Set((friendRes?.results || []).map((r: any) => String(r.friend_id)));
    const followSet = new Set((followRes?.results || []).map((r: any) => String(r.following_id)));
    const users = rawUsers.map((r: any) => {
      const uid = String(r.id);
      const author = sanitizePublicAuthor(r, env, nowIso, {
        assignedBadges: badgeMap.get(uid) || [],
        viewerIsStaff,
      });
      author.isFriend = friendSet.has(uid);
      author.isFollowing = followSet.has(uid);
      return author;
    });
    return json({ ok: true, users });
  }

  // Public Post Comments Read
  const postCommentsMatch = path.match(/^\/api\/posts\/([^/]+)\/comments$/);
  if (postCommentsMatch && method === 'GET') {
    const postId = safeDecodeUriComponent(postCommentsMatch[1]);
    if (!postId) return json({ ok: false, error: 'Invalid post identifier.' }, 400);

    const postExists = await env.DB.prepare(`SELECT id FROM posts WHERE id = ? LIMIT 1`).bind(postId).first();
    if (!postExists) return json({ ok: false, error: 'Post not found.' }, 404);

    const uid = currentUser ? currentUser.id : '';
    const commentsRes = await env.DB.prepare(
      `SELECT c.*, u.username AS author_username, u.display_name AS author_display_name, u.avatar_data_url AS author_avatar,
        u.plan_tier AS author_plan_tier, u.premium_expires_at AS author_premium_expires_at, u.email AS author_email,
        u.watchlisted_at AS author_watchlisted_at,
        au.role AS author_admin_role, au.custom_badge AS author_custom_badge, au.custom_badge_label AS author_custom_badge_label,
        (SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = c.id) AS like_count,
        (SELECT COUNT(*) FROM comment_likes cl2 WHERE cl2.comment_id = c.id AND cl2.user_id = ?) AS liked_by_me
       FROM post_comments c
       JOIN users u ON u.id = c.author_id
       LEFT JOIN admin_users au ON au.user_id = u.id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`
    )
      .bind(uid, postId)
      .all();

    const rawComments = commentsRes.results || [];
    const [badgeMap, commentMentions] = await Promise.all([
      loadUserBadgesMap(
        env.DB,
        rawComments.map((r: any) => String(r.author_id))
      ),
      resolveExistingMentionHandles(
        env.DB,
        rawComments.map((r: any) => String(r.body || ''))
      ),
    ]);
    const resolvedMentionSet = new Set(commentMentions);
    const comments = rawComments.map((r: any) =>
      mapCommentRow(r, env, nowIso, {
        assignedBadges: badgeMap.get(String(r.author_id)) || [],
        viewerIsStaff,
        viewerUserId: uid || null,
        resolvedMentionSet,
      })
    );
    return json({ ok: true, comments });
  }

  // 5. Public Community Feed Read
  // Announcements only (the site banner). Loading them used to download the whole feed.
  if (path === '/api/announcements' && method === 'GET') {
    const announcements = env?.DB
      ? await listActivePublicAnnouncements(env.DB, env, getNowIso(env))
      : [];
    return json({ ok: true, announcements });
  }

  if (path === '/api/posts' && method === 'GET') {
    const uid = currentUser ? currentUser.id : '';
    const filter = (url.searchParams.get('filter') || 'all').toLowerCase();
    const rawQuery = (url.searchParams.get('q') || '').trim();
    const nowIso = getNowIso(env);

    const announcements = env?.DB
      ? await listActivePublicAnnouncements(env.DB, env, nowIso)
      : [];

    // Paging: `limit` (1–50) + `cursor` ("<createdAt>|<id>" of the last post already shown).
    // Without `limit` every matching post is returned (older clients).
    const limitParam = url.searchParams.get('limit');
    const pageLimit = limitParam ? Math.min(50, Math.max(1, Math.floor(Number(limitParam)) || 20)) : 0;
    const cursorRaw = String(url.searchParams.get('cursor') || '');
    const cursorSep = cursorRaw.lastIndexOf('|');
    const cursorAt = cursorSep > 0 ? cursorRaw.slice(0, cursorSep) : '';
    const cursorId = cursorSep > 0 ? cursorRaw.slice(cursorSep + 1) : '';
    const authorFilter = String(url.searchParams.get('author') || '').trim();

    // 1. Light scan for filtering/search: text, counts, and media flags only. Images, files, and
    //    avatars (the heavy part) are loaded afterwards for just the page being returned.
    const rowsRes = await env.DB.prepare(
      `SELECT p.id, p.author_id, p.kind, p.title, p.caption, p.colors_json, p.tags_json, p.style_json,
        p.code_snippet, p.code_language, p.created_at,
        (p.image_data_url IS NOT NULL AND p.image_data_url <> '') AS has_legacy_image,
        (p.images_json IS NOT NULL AND p.images_json <> '[]') AS has_images,
        (p.file_json IS NOT NULL AND p.file_json <> '') AS has_file,
        u.username AS author_username, u.display_name AS author_display_name,
        u.plan_tier AS author_plan_tier, u.premium_expires_at AS author_premium_expires_at, u.email AS author_email,
        u.watchlisted_at AS author_watchlisted_at,
        au.role AS author_admin_role, au.custom_badge AS author_custom_badge, au.custom_badge_label AS author_custom_badge_label,
        (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = p.id) AS like_count,
        (SELECT COUNT(*) FROM post_saves ps WHERE ps.post_id = p.id) AS save_count,
        (SELECT COUNT(*) FROM post_comments pc WHERE pc.post_id = p.id) AS comment_count,
        (SELECT COUNT(*) FROM post_likes pl2 WHERE pl2.post_id = p.id AND pl2.user_id = ?) AS liked_by_me,
        (SELECT COUNT(*) FROM post_saves ps2 WHERE ps2.post_id = p.id AND ps2.user_id = ?) AS saved_by_me
      FROM posts p
      JOIN users u ON u.id = p.author_id
      LEFT JOIN admin_users au ON au.user_id = u.id
      ORDER BY p.created_at DESC, p.id DESC`
    )
      .bind(uid, uid)
      .all();

    const rawPostRows = rowsRes.results || [];
    const hasMediaById = new Map<string, boolean>();
    for (const r of rawPostRows) {
      hasMediaById.set(
        String(r.id),
        Boolean(
          Number(r.has_images) ||
            Number(r.has_legacy_image) ||
            Number(r.has_file) ||
            (typeof r.images_json === 'string' && r.images_json !== '[]' && r.images_json !== '') ||
            r.image_data_url ||
            r.file_json
        )
      );
    }
    const [postAuthorBadges, postMentions] = await Promise.all([
      loadUserBadgesMap(
        env.DB,
        rawPostRows.map((r: any) => String(r.author_id))
      ),
      resolveExistingMentionHandles(
        env.DB,
        rawPostRows.map((r: any) => `${r?.title || ''}\n${r?.caption || ''}`)
      ),
    ]);
    const resolvedMentionSet = new Set(postMentions);

    let posts: any[] = rawPostRows.map((r: any) =>
      mapPostRow(r, env, nowIso, {
        assignedBadges: postAuthorBadges.get(String(r.author_id)) || [],
        viewerIsStaff,
        resolvedMentionSet,
      })
    );
    if (filter === 'palettes') posts = posts.filter((p) => p.kind === 'palette');
    else if (filter === 'colors') posts = posts.filter((p) => p.kind === 'color');
    else if (filter === 'projects') {
      posts = posts.filter((p) =>
        Boolean(hasMediaById.get(String(p.id)) || p.codeSnippet || p.kind === 'note')
      );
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

    if (authorFilter) posts = posts.filter((p) => String(p.author?.id || '') === authorFilter);

    // Newest first, ties broken by id, so the cursor is stable.
    posts.sort((a, b) =>
      a.createdAt === b.createdAt
        ? String(b.id).localeCompare(String(a.id))
        : String(b.createdAt).localeCompare(String(a.createdAt))
    );
    if (cursorAt) {
      posts = posts.filter(
        (p) => p.createdAt < cursorAt || (p.createdAt === cursorAt && String(p.id) < cursorId)
      );
    }
    const hasMore = pageLimit > 0 && posts.length > pageLimit;
    if (pageLimit > 0) posts = posts.slice(0, pageLimit);
    const lastPost = posts[posts.length - 1];
    const nextCursor = hasMore && lastPost ? `${lastPost.createdAt}|${lastPost.id}` : null;

    // 2. Heavy fields (images, file, author avatar) for just this page.
    if (posts.length > 0) {
      const ids = posts.map((p) => String(p.id));
      const placeholders = ids.map(() => '?').join(', ');
      const heavyRes = await env.DB.prepare(
        `SELECT p.id, p.image_data_url, p.images_json, p.file_json, u.avatar_data_url AS author_avatar FROM posts p JOIN users u ON u.id = p.author_id WHERE p.id IN (${placeholders})`
      )
        .bind(...ids)
        .all();
      const heavyById = new Map<string, any>();
      for (const h of heavyRes.results || []) heavyById.set(String(h.id), h);
      posts = posts.map((p) => {
        const h = heavyById.get(String(p.id));
        if (!h) return p;
        const images = parseStoredPostImages(h.images_json, h.image_data_url);
        return {
          ...p,
          images,
          imageDataUrl: images.length ? null : h.image_data_url || null,
          file: parseStoredPostFile(h.file_json),
          author: { ...p.author, avatarDataUrl: avatarUrlFor(p.author?.id, h.author_avatar) },
        };
      });
    }

    return json({ ok: true, posts, announcements, nextCursor, hasMore });
  }

  // 6. Auth Endpoints
  if (path === '/api/auth/me' && method === 'GET') {
    if (!currentUser) {
      const suspendedAccount = suspendedSessionUser
        ? {
            suspended: true,
            username: suspendedSessionUser.username,
            displayName: suspendedSessionUser.display_name || suspendedSessionUser.username,
            reason: suspendedSessionUser.suspended_reason || 'Account suspended by moderation.',
            suspendedAt: suspendedSessionUser.suspended_at || null,
            appealEmail: APPEAL_EMAIL,
          }
        : null;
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
        unreadMessagesCount: 0,
        pendingMessageRequestsCount: 0,
        ...(suspendedAccount ? { suspendedAccount } : {}),
      });
    }
    const bundle = await loadUserBundle(currentUser, env);
    const headers: Record<string, string> = {};
    if (supportSessionEnded) {
      headers['Set-Cookie'] = makeSupportSessionCookieHeader('', request.url, true);
    }
    return json(
      {
        ok: true,
        authenticated: true,
        ...bundle,
        supportSession: supportSession || null,
        ...(supportSessionEnded ? { supportSessionEnded: true } : {}),
      },
      200,
      headers
    );
  }

  if (path === '/api/auth/exit-support-session' && method === 'POST') {
    const clearCookie = makeSupportSessionCookieHeader('', request.url, true);
    if (!realUser) {
      return json({ ok: true, supportSession: null }, 200, { 'Set-Cookie': clearCookie });
    }
    const actorPrefs = readRawPreferences(realUser);
    const prevSupport = actorPrefs._supportSession;
    if (prevSupport) {
      if (prevSupport.targetUserId) {
        const existingTakeover = await readSupportTakeover(env.DB, prevSupport.targetUserId);
        if (
          existingTakeover &&
          (!prevSupport.id || existingTakeover.id === prevSupport.id) &&
          (existingTakeover.status === 'active' || existingTakeover.status === 'pending')
        ) {
          await writeSupportTakeover(
            env.DB,
            { ...existingTakeover, status: 'ended', endedAt: nowIso, endedBy: 'admin' },
            realUser.id,
            nowIso
          );
        }
      }
      delete actorPrefs._supportSession;
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(actorPrefs), realUser.id)
        .run();
      await recordAuditLog(
        env.DB,
        realUser,
        'user.support_session.end',
        'user',
        prevSupport.targetUserId || realUser.id,
        { username: prevSupport.targetUsername || '', reason: 'exited_by_admin' },
        nowIso
      );
    }
    const freshAdminRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`)
      .bind(realUser.id)
      .first();
    const bundle = await loadUserBundle(freshAdminRow || realUser, env);
    return json(
      { ok: true, authenticated: true, ...bundle, supportSession: null },
      200,
      { 'Set-Cookie': clearCookie }
    );
  }

  // Live Support Takeover: status polling (for both waiting/active admin AND target client)
  if (path === '/api/support-takeover/status' && method === 'GET') {
    if (!currentUser || !realUser) {
      return json({ ok: true, role: 'none', takeover: null });
    }
    const nowMs = Date.parse(nowIso) || Date.now();

    // Case 1: Admin actively viewing as target user
    if (supportSession?.active) {
      return json({ ok: true, role: 'admin', takeover: supportSession });
    }

    // Case 2: Admin waiting on a pending takeover request (or seeing its outcome)
    const realPrefs = readRawPreferences(realUser);
    const storedAdminSupport = realPrefs._supportSession;
    if (storedAdminSupport?.targetUserId) {
      const takeover = await readSupportTakeover(env.DB, storedAdminSupport.targetUserId);
      if (takeover && (!storedAdminSupport.id || takeover.id === storedAdminSupport.id)) {
        if (takeover.status === 'pending' && nowMs > Date.parse(takeover.requestExpiresAt)) {
          const expired = { ...takeover, status: 'ended' as const, endedAt: nowIso, endedBy: 'system' as const };
          await writeSupportTakeover(env.DB, expired, realUser.id, nowIso);
          delete realPrefs._supportSession;
          await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
            .bind(JSON.stringify(realPrefs), realUser.id)
            .run();
          return json(
            { ok: true, role: 'admin', takeover: toPublicSupportSessionInfo(expired) },
            200,
            { 'Set-Cookie': makeSupportSessionCookieHeader('', request.url, true) }
          );
        }
        if (takeover.status === 'declined' || takeover.status === 'ended') {
          delete realPrefs._supportSession;
          await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
            .bind(JSON.stringify(realPrefs), realUser.id)
            .run();
          return json(
            { ok: true, role: 'admin', takeover: toPublicSupportSessionInfo(takeover) },
            200,
            { 'Set-Cookie': makeSupportSessionCookieHeader('', request.url, true) }
          );
        }
        return json({ ok: true, role: 'admin', takeover: toPublicSupportSessionInfo(takeover) });
      }
    }

    // Case 3: Target client checking for an incoming pending or active takeover on their own account
    const clientTakeover = await readSupportTakeover(env.DB, currentUser.id);
    if (!clientTakeover) {
      return json({ ok: true, role: 'none', takeover: null });
    }
    if (clientTakeover.status === 'pending' && nowMs > Date.parse(clientTakeover.requestExpiresAt)) {
      const expired = { ...clientTakeover, status: 'ended' as const, endedAt: nowIso, endedBy: 'system' as const };
      await writeSupportTakeover(env.DB, expired, currentUser.id, nowIso);
      return json({ ok: true, role: 'client', takeover: toPublicSupportSessionInfo(expired) });
    }
    if (clientTakeover.status === 'active' && clientTakeover.expiresAt && nowMs > Date.parse(clientTakeover.expiresAt)) {
      const expired = { ...clientTakeover, status: 'ended' as const, endedAt: nowIso, endedBy: 'system' as const };
      await writeSupportTakeover(env.DB, expired, currentUser.id, nowIso);
      return json({ ok: true, role: 'client', takeover: toPublicSupportSessionInfo(expired) });
    }
    if (clientTakeover.status === 'pending' || clientTakeover.status === 'active') {
      return json({ ok: true, role: 'client', takeover: toPublicSupportSessionInfo(clientTakeover) });
    }
    // Report recently ended/declined state briefly (within 15s) so client UI can show a clean exit toast
    const endedAtMs = clientTakeover.endedAt ? Date.parse(clientTakeover.endedAt) : 0;
    if (endedAtMs && nowMs - endedAtMs < 15_000) {
      return json({ ok: true, role: 'client', takeover: toPublicSupportSessionInfo(clientTakeover) });
    }
    return json({ ok: true, role: 'none', takeover: null });
  }

  // Live Support Takeover: target client approves or declines a pending request
  if (path === '/api/support-takeover/respond' && method === 'POST') {
    if (!currentUser) {
      return json({ ok: false, code: 'AUTH_REQUIRED', error: 'Authentication required.' }, 401);
    }
    if (supportSession) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Cannot respond during an active support session.' }, 403);
    }
    const body = await parseJson(request);
    const decision = String(body?.decision || '').trim().toLowerCase();
    const takeoverId = body?.takeoverId ? String(body.takeoverId).trim() : '';
    if (decision !== 'approve' && decision !== 'decline') {
      return json({ ok: false, error: 'Decision must be "approve" or "decline".' }, 400);
    }

    const takeover = await readSupportTakeover(env.DB, currentUser.id);
    if (!takeover || takeover.targetUserId !== currentUser.id || takeover.status !== 'pending') {
      return json({ ok: false, error: 'No pending takeover request found.' }, 404);
    }
    if (takeoverId && takeover.id !== takeoverId) {
      return json({ ok: false, error: 'Takeover request no longer matches.' }, 409);
    }

    const nowMs = Date.parse(nowIso) || Date.now();
    if (nowMs > Date.parse(takeover.requestExpiresAt)) {
      const expired = { ...takeover, status: 'ended' as const, endedAt: nowIso, endedBy: 'system' as const };
      await writeSupportTakeover(env.DB, expired, currentUser.id, nowIso);
      return json({ ok: false, code: 'EXPIRED', error: 'This takeover request has expired.' }, 410);
    }

    if (decision === 'decline') {
      const declined = {
        ...takeover,
        status: 'declined' as const,
        endedAt: nowIso,
        endedBy: 'client' as const,
      };
      await writeSupportTakeover(env.DB, declined, currentUser.id, nowIso);
      await recordAuditLog(
        env.DB,
        { id: takeover.adminUserId, username: takeover.adminUsername },
        'user.support_session.declined',
        'user',
        currentUser.id,
        { takeoverId: takeover.id, username: currentUser.username },
        nowIso
      );
      return json({ ok: true, status: 'declined', takeover: toPublicSupportSessionInfo(declined) });
    }

    // Approved! Activate takeover for 30 minutes and update admin's _supportSession expiry.
    const expiresAt = new Date(nowMs + SUPPORT_TAKEOVER_ACTIVE_TTL_MS).toISOString();
    const activeRecord = {
      ...takeover,
      status: 'active' as const,
      approvedAt: nowIso,
      expiresAt,
      telemetry: {
        xPct: 50,
        yPct: 50,
        page: 'profile',
        path: '/profile',
        lastClick: null,
        typing: null,
        updatedAt: nowIso,
      },
    };
    await writeSupportTakeover(env.DB, activeRecord, currentUser.id, nowIso);

    const adminRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`)
      .bind(takeover.adminUserId)
      .first();
    if (adminRow) {
      const adminPrefs = readRawPreferences(adminRow);
      if (adminPrefs._supportSession && adminPrefs._supportSession.id === takeover.id) {
        adminPrefs._supportSession.expiresAt = expiresAt;
        await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
          .bind(JSON.stringify(adminPrefs), adminRow.id)
          .run();
      }
    }

    await recordAuditLog(
      env.DB,
      { id: takeover.adminUserId, username: takeover.adminUsername },
      'user.support_session.start',
      'user',
      currentUser.id,
      { takeoverId: takeover.id, username: currentUser.username, approvedByClient: true, expiresAt },
      nowIso
    );

    return json({ ok: true, status: 'active', takeover: toPublicSupportSessionInfo(activeRecord) });
  }

  // Live Support Takeover: admin broadcasts live cursor, click, page, and typing telemetry
  if (path === '/api/support-takeover/telemetry' && method === 'POST') {
    if (!supportSession?.active || !realUser) {
      return json(
        { ok: false, ended: true, error: 'Support takeover is no longer active.' },
        410,
        { 'Set-Cookie': makeSupportSessionCookieHeader('', request.url, true) }
      );
    }
    const takeover = await readSupportTakeover(env.DB, supportSession.targetUserId);
    if (!takeover || takeover.status !== 'active' || (supportSession.id && takeover.id !== supportSession.id)) {
      return json(
        {
          ok: false,
          ended: true,
          endedBy: takeover?.endedBy || 'system',
          error: 'Support takeover has ended.',
        },
        410,
        { 'Set-Cookie': makeSupportSessionCookieHeader('', request.url, true) }
      );
    }
    const body = await parseJson(request);
    const nextTelemetry = sanitizeSupportTelemetry(body, nowIso, takeover.telemetry);
    await writeSupportTakeover(
      env.DB,
      { ...takeover, telemetry: nextTelemetry },
      realUser.id,
      nowIso
    );
    return json({ ok: true, status: 'active', updatedAt: nowIso });
  }

  // Live Support Takeover: either the client OR the admin can end/cancel immediately with zero approval needed
  if (path === '/api/support-takeover/end' && method === 'POST') {
    if (!currentUser || !realUser) {
      return json({ ok: false, code: 'AUTH_REQUIRED', error: 'Authentication required.' }, 401);
    }
    const clearCookie = makeSupportSessionCookieHeader('', request.url, true);

    // Case A: Admin ending their own active or pending takeover (no client approval needed)
    const realPrefs = readRawPreferences(realUser);
    if (supportSession?.active || realPrefs._supportSession?.targetUserId) {
      const targetId = supportSession?.targetUserId || realPrefs._supportSession.targetUserId;
      const targetUsername = supportSession?.targetUsername || realPrefs._supportSession.targetUsername || '';
      const existingTakeover = await readSupportTakeover(env.DB, targetId);
      if (existingTakeover && (existingTakeover.status === 'active' || existingTakeover.status === 'pending')) {
        await writeSupportTakeover(
          env.DB,
          { ...existingTakeover, status: 'ended', endedAt: nowIso, endedBy: 'admin' },
          realUser.id,
          nowIso
        );
      }
      if (realPrefs._supportSession) {
        delete realPrefs._supportSession;
        await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
          .bind(JSON.stringify(realPrefs), realUser.id)
          .run();
      }
      await recordAuditLog(
        env.DB,
        realUser,
        'user.support_session.end',
        'user',
        targetId,
        { username: targetUsername, reason: 'ended_by_admin' },
        nowIso
      );
      const freshAdminRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`)
        .bind(realUser.id)
        .first();
      const bundle = await loadUserBundle(freshAdminRow || realUser, env);
      return json(
        { ok: true, endedBy: 'admin', authenticated: true, ...bundle, supportSession: null },
        200,
        { 'Set-Cookie': clearCookie }
      );
    }

    // Case B: Target client ending an active or pending takeover at any point they choose
    const clientTakeover = await readSupportTakeover(env.DB, currentUser.id);
    if (clientTakeover && (clientTakeover.status === 'active' || clientTakeover.status === 'pending')) {
      await writeSupportTakeover(
        env.DB,
        { ...clientTakeover, status: 'ended', endedAt: nowIso, endedBy: 'client' },
        currentUser.id,
        nowIso
      );
      const adminRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`)
        .bind(clientTakeover.adminUserId)
        .first();
      if (adminRow) {
        const adminPrefs = readRawPreferences(adminRow);
        if (adminPrefs._supportSession && adminPrefs._supportSession.id === clientTakeover.id) {
          delete adminPrefs._supportSession;
          await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
            .bind(JSON.stringify(adminPrefs), adminRow.id)
            .run();
        }
      }
      await recordAuditLog(
        env.DB,
        { id: clientTakeover.adminUserId, username: clientTakeover.adminUsername },
        'user.support_session.end',
        'user',
        currentUser.id,
        { takeoverId: clientTakeover.id, username: currentUser.username, reason: 'ended_by_client' },
        nowIso
      );
    }
    return json({ ok: true, endedBy: 'client', status: 'ended' });
  }

  if (path === '/api/auth/register' && method === 'POST') {
    const body = await parseJson(request);

    // Bot check (Cloudflare Turnstile), only when the owner has set both Turnstile keys.
    if (isTurnstileEnabled(env)) {
      const human = await verifyTurnstileToken(env, body?.turnstileToken, request.headers.get('CF-Connecting-IP'));
      if (!human) {
        return json(
          {
            ok: false,
            code: 'BOT_CHECK_FAILED',
            error: 'Please complete the security check, then try again.',
          },
          400
        );
      }
    }

    // Only password accounts. Prizm has no real Google/Apple/Microsoft sign-in (OAuth), so a
    // "provider" sent by the browser proves nothing and is ignored: every account needs a password.
    const provider = 'local';
    const rawUsername = String(body?.username || '').trim().replace(/^@/, '');
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(rawUsername)) {
      return json({ ok: false, error: 'Username must be 3–24 characters using letters, numbers, or underscores.' }, 400);
    }

    const email = String(body?.email || '').trim().toLowerCase() || null;
    const phone = String(body?.phone || '').trim() || null;

    const password = String(body?.password || '');
    if (password.length < 6) {
      return json({ ok: false, error: 'Password must be at least 6 characters.' }, 400);
    }

    // Permanent ban blocklist enforcement (no appeals permitted)
    const normalizedPhone = phone ? phone.replace(/[^+\d]/g, '').trim() : '';
    const bannedUserMatch = await env.DB.prepare(
      `SELECT reason FROM banned_identifiers WHERE kind = 'username' AND normalized_value = ? LIMIT 1`
    )
      .bind(rawUsername.toLowerCase())
      .first();
    if (bannedUserMatch) {
      return json(
        {
          ok: false,
          code: 'ACCOUNT_BANNED',
          error: 'This username is permanently banned and cannot be registered. Appeals are not permitted.',
        },
        403
      );
    }
    if (email) {
      const bannedEmailMatch = await env.DB.prepare(
        `SELECT reason FROM banned_identifiers WHERE kind = 'email' AND normalized_value = ? LIMIT 1`
      )
        .bind(email)
        .first();
      if (bannedEmailMatch) {
        return json(
          {
            ok: false,
            code: 'ACCOUNT_BANNED',
            error: 'This email address is permanently banned from Prizm Studio. Appeals are not permitted.',
          },
          403
        );
      }
    }
    if (normalizedPhone) {
      const bannedPhoneMatch = await env.DB.prepare(
        `SELECT reason FROM banned_identifiers WHERE kind = 'phone' AND normalized_value = ? LIMIT 1`
      )
        .bind(normalizedPhone)
        .first();
      if (bannedPhoneMatch) {
        return json(
          {
            ok: false,
            code: 'ACCOUNT_BANNED',
            error: 'This phone number is permanently banned from Prizm Studio. Appeals are not permitted.',
          },
          403
        );
      }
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

    const { salt, hash } = await hashPassword(password);
    const userId = `u_${crypto.randomUUID()}`;
    const displayName = String(body?.displayName || '').trim() || rawUsername;
    const nowIso = getNowIso(env);
    const parsedPubKey = parseE2eePublicKeyJson(body?.e2eePublicKey);
    const pubKeyJson = parsedPubKey ? JSON.stringify(parsedPubKey) : null;
    const parsedKeyBackup = parseE2eeKeyBackupJson(body?.e2eeKeyBackup);
    const keyBackupJson = parsedKeyBackup ? JSON.stringify(parsedKeyBackup) : null;

    await env.DB.prepare(
      `INSERT INTO users (id, username, display_name, email, phone, password_hash, password_salt, auth_provider, plan_tier, preferences_json, premium_expires_at, account_status, e2ee_public_key_json, e2ee_key_backup_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'free', '{}', NULL, 'active', ?, ?, ?)`
    )
      .bind(userId, rawUsername, displayName, email, phone, hash, salt, provider, pubKeyJson, keyBackupJson, nowIso)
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

    // Automated username keyword screening (account creation proceeds + watchlist + heads-up warning)
    let usernameWarning: { flagged: boolean; matchedKeywords: string[]; message: string } | null = null;
    try {
      const kwRes = await env.DB.prepare(
        `SELECT id, keyword, source_username, source_status, extracted_by FROM flagged_username_keywords`
      ).all();
      const kwRows = kwRes.results || [];
      if (kwRows.length > 0 && !isPermanentOwnerUsername(rawUsername)) {
        const matches = matchCandidateUsernameAgainstKeywords(rawUsername, kwRows as any);
        if (matches.length > 0) {
          const matchedWords = matches;
          const wlReason = `Auto-watchlisted on signup: matched flagged username keyword(s) (${matchedWords.join(', ')})`;
          await env.DB.prepare(
            `UPDATE users SET watchlisted_at = ?, watchlisted_reason = ?, watchlisted_by = 'system_keyword_guard' WHERE id = ?`
          )
            .bind(nowIso, wlReason, userId)
            .run();

          await Promise.all([
            env.DB.prepare(
              `INSERT INTO admin_audit_logs (id, actor_user_id, actor_username, action, target_type, target_id, details_json, created_at) VALUES (?, 'system_keyword_guard', 'system', 'user.keyword_watchlist_auto', 'user', ?, ?, ?)`
            )
              .bind(
                crypto.randomUUID(),
                userId,
                JSON.stringify({ username: rawUsername, matchedKeywords: matchedWords }),
                nowIso
              )
              .run(),
            env.DB.prepare(
              `INSERT INTO admin_notifications (id, kind, actor_user_id, actor_username, target_type, target_id, summary, details_json, is_read, created_at) VALUES (?, 'keyword_match_signup', ?, ?, 'user', ?, ?, ?, 0, ?)`
            )
              .bind(
                crypto.randomUUID(),
                userId,
                rawUsername,
                userId,
                `New signup @${rawUsername} matched flagged keyword(s): ${matchedWords.join(', ')} (auto-watchlisted)`,
                JSON.stringify({ username: rawUsername, matchedKeywords: matchedWords }),
                nowIso
              )
              .run(),
          ]);

          usernameWarning = {
            flagged: true,
            matchedKeywords: matchedWords,
            message:
              'Heads up: this username is similar to a previously moderated username keyword. Your account has been created, and moderation may review activity on this handle closely.',
          };
        }
      }
    } catch {
      // Safe fallback: never break signup on keyword check failure
    }

    const createdRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userId).first();
    const cookie = await createUserSession(userId, env, request.url);
    const bundle = await loadUserBundle(createdRow, env);
    return json(
      {
        ok: true,
        authenticated: true,
        ...bundle,
        ...(usernameWarning ? { usernameWarning } : {}),
      },
      201,
      { 'Set-Cookie': cookie }
    );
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

    // Password guessing guard: after LOGIN_MAX_FAILURES wrong passwords, sign-in to this account is
    // paused for 15 minutes (stored in the internal _loginGuard preference, never sent to clients).
    const loginPrefs = readRawPreferences(userRow);
    const loginGuard =
      loginPrefs._loginGuard && typeof loginPrefs._loginGuard === 'object'
        ? loginPrefs._loginGuard
        : { failures: 0, lockedUntil: null };
    const loginNowMs = Date.parse(nowIso) || Date.now();
    const loginLockedUntilMs = loginGuard.lockedUntil ? Date.parse(loginGuard.lockedUntil) : 0;
    if (loginLockedUntilMs && loginNowMs < loginLockedUntilMs) {
      const minutes = Math.max(1, Math.ceil((loginLockedUntilMs - loginNowMs) / 60000));
      return json(
        {
          ok: false,
          code: 'TOO_MANY_ATTEMPTS',
          error: `Too many incorrect passwords. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}, or reset your password.`,
          retryAfterSeconds: Math.ceil((loginLockedUntilMs - loginNowMs) / 1000),
        },
        429
      );
    }

    // Always check the password. (This used to skip it when the browser claimed a Google/Apple/
    // Microsoft "provider", which let anyone sign in as those accounts by username alone.)
    const valid = await verifyPassword(password, userRow.password_salt, userRow.password_hash);
    if (!valid) {
      const failures = Number(loginGuard.failures || 0) + 1;
      const locked = failures >= LOGIN_MAX_FAILURES;
      loginPrefs._loginGuard = {
        failures: locked ? 0 : failures,
        lockedUntil: locked ? new Date(loginNowMs + LOGIN_LOCK_MS).toISOString() : null,
      };
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(loginPrefs), userRow.id)
        .run();
      if (locked) {
        return json(
          {
            ok: false,
            code: 'TOO_MANY_ATTEMPTS',
            error: 'Too many incorrect passwords. Sign-in to this account is paused for 15 minutes, or reset your password.',
            retryAfterSeconds: Math.ceil(LOGIN_LOCK_MS / 1000),
          },
          429
        );
      }
      return json({ ok: false, error: 'Incorrect password.' }, 401);
    }
    if (loginPrefs._loginGuard) {
      delete loginPrefs._loginGuard;
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(loginPrefs), userRow.id)
        .run();
      userRow.preferences_json = JSON.stringify(loginPrefs);
    }

    // If an administrator forced a password reset on this account, block sign-in with the
    // old password and require completing the email recovery code reset flow.
    if (loginPrefs._forcePasswordReset) {
      return json(
        {
          ok: false,
          code: 'PASSWORD_RESET_REQUIRED',
          error:
            'Your current password has been disabled by an administrator. Reset your password using "Forgot password?" to sign in.',
          identifier: userRow.email || userRow.username,
        },
        403
      );
    }

    if (siteStatus.siteFrozen) {
      const loginAdminAccess = await getAdminAccessForUser(env.DB, userRow, nowIso);
      if (!loginAdminAccess) {
        return json({ ok: false, code: 'SITE_FROZEN', error: siteStatus.freezeMessage }, 503);
      }
    }

    if (userRow.suspended_at) {
      return json(
        {
          ok: false,
          code: 'ACCOUNT_SUSPENDED',
          error: `This account has been suspended. Every studio page is locked until you appeal via ${APPEAL_EMAIL}.`,
          suspendedAccount: {
            suspended: true,
            username: userRow.username,
            displayName: userRow.display_name || userRow.username,
            reason: userRow.suspended_reason || 'Account suspended by moderation.',
            suspendedAt: userRow.suspended_at,
            appealEmail: APPEAL_EMAIL,
          },
        },
        403
      );
    }

    const parsedPubKey = parseE2eePublicKeyJson(body?.e2eePublicKey);
    const parsedKeyBackup = parseE2eeKeyBackupJson(body?.e2eeKeyBackup);
    const hasExistingBackup = Boolean(parseE2eeKeyBackupJson(userRow.e2ee_key_backup_json));
    if (parsedPubKey && parsedKeyBackup) {
      await env.DB.prepare(`UPDATE users SET e2ee_public_key_json = ?, e2ee_key_backup_json = ? WHERE id = ?`)
        .bind(JSON.stringify(parsedPubKey), JSON.stringify(parsedKeyBackup), userRow.id)
        .run();
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userRow.id).first();
    } else if (parsedPubKey && !hasExistingBackup) {
      await env.DB.prepare(`UPDATE users SET e2ee_public_key_json = ? WHERE id = ?`)
        .bind(JSON.stringify(parsedPubKey), userRow.id)
        .run();
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userRow.id).first();
    } else if (parsedKeyBackup && !hasExistingBackup) {
      await env.DB.prepare(`UPDATE users SET e2ee_key_backup_json = ? WHERE id = ?`)
        .bind(JSON.stringify(parsedKeyBackup), userRow.id)
        .run();
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userRow.id).first();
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
    if (realUser) {
      const actorPrefs = readRawPreferences(realUser);
      if (actorPrefs._supportSession) {
        delete actorPrefs._supportSession;
        await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
          .bind(JSON.stringify(actorPrefs), realUser.id)
          .run();
      }
    }
    const headers = new Headers();
    headers.append('Set-Cookie', makeSessionCookieHeader('', request.url, true));
    headers.append('Set-Cookie', makeSupportSessionCookieHeader('', request.url, true));
    return Response.json({ ok: true }, { status: 200, headers });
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

  const verifyPasswordResetCode = async (
    lookup: string,
    code: string
  ): Promise<{ ok: true; userRow: any; rawPrefs: Record<string, any> } | { ok: false; response: Response }> => {
    if (!lookup) {
      return { ok: false, response: json({ ok: false, error: 'Enter your @username or email address.' }, 400) };
    }
    if (!/^\d{6}$/.test(code)) {
      return { ok: false, response: json({ ok: false, error: 'Enter the 6-digit password reset code.' }, 400) };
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
      return { ok: false, response: json({ ok: false, error: 'Invalid or expired password reset code.' }, 400) };
    }

    if (siteStatus.siteFrozen) {
      const targetAdminAccess = await getAdminAccessForUser(env.DB, userRow, nowIso);
      if (!targetAdminAccess) {
        return {
          ok: false,
          response: json({ ok: false, code: 'SITE_FROZEN', error: siteStatus.freezeMessage }, 503),
        };
      }
    }

    if (userRow.suspended_at) {
      return {
        ok: false,
        response: json({ ok: false, code: 'ACCOUNT_SUSPENDED', error: 'This account has been suspended.' }, 403),
      };
    }

    const rawPrefs = readRawPreferences(userRow);
    const resetState = rawPrefs._passwordReset;
    if (!resetState || !resetState.codeHash || !resetState.expiresAt) {
      return { ok: false, response: json({ ok: false, error: 'Invalid or expired password reset code.' }, 400) };
    }

    const nowMs = Date.parse(nowIso) || Date.now();
    if (nowMs > Date.parse(resetState.expiresAt)) {
      resetState.codeHash = null;
      resetState.expiresAt = null;
      rawPrefs._passwordReset = resetState;
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(rawPrefs), userRow.id)
        .run();
      return {
        ok: false,
        response: json({ ok: false, error: 'Password reset code has expired. Please request a new one.' }, 400),
      };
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
        return {
          ok: false,
          response: json(
            {
              ok: false,
              code: 'TOO_MANY_ATTEMPTS',
              error: 'Too many incorrect attempts. Please request a new reset code.',
            },
            429
          ),
        };
      }
      rawPrefs._passwordReset = resetState;
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(rawPrefs), userRow.id)
        .run();
      const remaining = 5 - attempts;
      return {
        ok: false,
        response: json(
          {
            ok: false,
            error: `Invalid reset code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
          },
          400
        ),
      };
    }

    return { ok: true, userRow, rawPrefs };
  };

  if (path === '/api/auth/verify-reset-code' && method === 'POST') {
    const body = await parseJson(request);
    const lookup = String(body?.email || body?.identifier || '').trim().replace(/^@/, '');
    const code = String(body?.code || '').trim();

    const verified = await verifyPasswordResetCode(lookup, code);
    if (!verified.ok) {
      return verified.response;
    }

    return json({ ok: true, verified: true }, 200);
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

    const verified = await verifyPasswordResetCode(lookup, code);
    if (!verified.ok) {
      return verified.response;
    }

    const { userRow, rawPrefs } = verified;
    const { salt, hash } = await hashPassword(newPassword);
    delete rawPrefs._passwordReset;
    // A successful reset also lifts any sign-in pause from wrong-password guesses and any forced reset block.
    delete rawPrefs._loginGuard;
    delete rawPrefs._forcePasswordReset;

    const parsedPubKey = parseE2eePublicKeyJson(body?.e2eePublicKey);
    const parsedKeyBackup = parseE2eeKeyBackupJson(body?.e2eeKeyBackup);
    if (parsedPubKey && parsedKeyBackup) {
      await env.DB.prepare(
        `UPDATE users SET password_hash = ?, password_salt = ?, preferences_json = ?, e2ee_public_key_json = ?, e2ee_key_backup_json = ? WHERE id = ?`
      )
        .bind(hash, salt, JSON.stringify(rawPrefs), JSON.stringify(parsedPubKey), JSON.stringify(parsedKeyBackup), userRow.id)
        .run();
    } else if (parsedKeyBackup) {
      await env.DB.prepare(
        `UPDATE users SET password_hash = ?, password_salt = ?, preferences_json = ?, e2ee_key_backup_json = ? WHERE id = ?`
      )
        .bind(hash, salt, JSON.stringify(rawPrefs), JSON.stringify(parsedKeyBackup), userRow.id)
        .run();
    } else {
      await env.DB.prepare(
        `UPDATE users SET password_hash = ?, password_salt = ?, preferences_json = ? WHERE id = ?`
      )
        .bind(hash, salt, JSON.stringify(rawPrefs), userRow.id)
        .run();
    }

    await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(userRow.id).run();

    return json({ ok: true, message: 'Your password has been updated. Sign in with your new password.' }, 200);
  }

  // All mutating personal/social endpoints require authenticated user
  if (!currentUser) {
    return json({ ok: false, code: 'AUTH_REQUIRED', error: 'Sign in or create an account to save, like, post, or manage preferences.' }, 401);
  }

  // Change password from the Profile page (requires the current password).
  // Re-wraps the E2EE key backup with the new password when the client supplies it, keeps the
  // current session, and signs out every other session. Passwords are never logged or echoed.
  if (path === '/api/auth/change-password' && method === 'POST') {
    if (supportSession) {
      return json(
        {
          ok: false,
          code: 'SUPPORT_SESSION_RESTRICTED',
          error: 'Password changes are disabled during an administrator support session.',
        },
        403
      );
    }
    const body = await parseJson(request);
    const currentPassword = String(body?.currentPassword || '');
    const newPassword = String(body?.newPassword || '');

    if ((currentUser.auth_provider || 'local') !== 'local' || !currentUser.password_hash) {
      return json({ ok: false, error: 'This account does not use a Prizm password.' }, 400);
    }

    const rawPrefs = readRawPreferences(currentUser);
    const changeState =
      rawPrefs._passwordChange && typeof rawPrefs._passwordChange === 'object'
        ? rawPrefs._passwordChange
        : { failures: 0, lockedUntil: null };
    const changeNowMs = Date.parse(nowIso) || Date.now();
    const lockedUntilMs = changeState.lockedUntil ? Date.parse(changeState.lockedUntil) : 0;
    if (lockedUntilMs && changeNowMs < lockedUntilMs) {
      const minutes = Math.max(1, Math.ceil((lockedUntilMs - changeNowMs) / 60000));
      return json(
        {
          ok: false,
          code: 'TOO_MANY_ATTEMPTS',
          error: `Too many incorrect attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
          retryAfterSeconds: Math.ceil((lockedUntilMs - changeNowMs) / 1000),
        },
        429
      );
    }

    if (!currentPassword) {
      return json({ ok: false, code: 'CURRENT_PASSWORD_REQUIRED', error: 'Enter your current password.' }, 400);
    }

    const currentOk = await verifyPassword(currentPassword, currentUser.password_salt, currentUser.password_hash);
    if (!currentOk) {
      const failures = Number(changeState.failures || 0) + 1;
      const locked = failures >= PASSWORD_CHANGE_MAX_FAILURES;
      rawPrefs._passwordChange = {
        failures: locked ? 0 : failures,
        lockedUntil: locked ? new Date(changeNowMs + PASSWORD_CHANGE_LOCK_MS).toISOString() : null,
      };
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(rawPrefs), currentUser.id)
        .run();
      const remaining = PASSWORD_CHANGE_MAX_FAILURES - failures;
      return json(
        {
          ok: false,
          code: locked ? 'TOO_MANY_ATTEMPTS' : 'INCORRECT_PASSWORD',
          error: locked
            ? 'Too many incorrect attempts. Password changes are paused for 15 minutes.'
            : `Your current password is incorrect. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        },
        locked ? 429 : 400
      );
    }

    if (newPassword.length < 6) {
      return json({ ok: false, code: 'WEAK_PASSWORD', error: 'New password must be at least 6 characters.' }, 400);
    }
    if (newPassword.length > 200) {
      return json({ ok: false, code: 'WEAK_PASSWORD', error: 'New password must be 200 characters or fewer.' }, 400);
    }
    if (newPassword === currentPassword) {
      return json(
        { ok: false, code: 'SAME_PASSWORD', error: 'Choose a new password that is different from your current one.' },
        400
      );
    }

    const { salt: newSalt, hash: newHash } = await hashPassword(newPassword);
    delete rawPrefs._passwordChange;
    const parsedKeyBackup = parseE2eeKeyBackupJson(body?.e2eeKeyBackup);
    if (parsedKeyBackup) {
      await env.DB.prepare(
        `UPDATE users SET password_hash = ?, password_salt = ?, preferences_json = ?, e2ee_key_backup_json = ? WHERE id = ?`
      )
        .bind(newHash, newSalt, JSON.stringify(rawPrefs), JSON.stringify(parsedKeyBackup), currentUser.id)
        .run();
    } else {
      await env.DB.prepare(`UPDATE users SET password_hash = ?, password_salt = ?, preferences_json = ? WHERE id = ?`)
        .bind(newHash, newSalt, JSON.stringify(rawPrefs), currentUser.id)
        .run();
    }

    // Keep this session; sign out every other device.
    const sessionToken = parseSessionCookie(request);
    let otherSessionsRevoked = 0;
    if (sessionToken) {
      const currentTokenHash = await sha256Hex(sessionToken + (env.SESSION_SECRET || ''));
      const countRow = await env.DB.prepare(
        `SELECT COUNT(*) AS cnt FROM sessions WHERE user_id = ? AND token_hash <> ?`
      )
        .bind(currentUser.id, currentTokenHash)
        .first();
      otherSessionsRevoked = Number(countRow?.cnt || 0);
      await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?`)
        .bind(currentUser.id, currentTokenHash)
        .run();
    }

    return json({
      ok: true,
      message: 'Password updated.',
      keyBackupUpdated: Boolean(parsedKeyBackup),
      otherSessionsRevoked,
    });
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
    if (
      typeof body?.accent === 'string' &&
      ['purple', 'active', 'custom', 'gold', 'coral', 'green', 'blue'].includes(body.accent)
    ) {
      updatedPrefs.accent = body.accent;
    }
    const cleanCustomAccent = sanitizePreferenceHex(body?.customAccentHex);
    if (cleanCustomAccent) {
      updatedPrefs.customAccentHex = cleanCustomAccent;
    }
    let updatedDmRetention: string | null = null;
    if (typeof body?.dmRetention === 'string' && DM_RETENTION_MODES.has(body.dmRetention)) {
      updatedPrefs.dmRetention = body.dmRetention;
      updatedDmRetention = body.dmRetention;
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
    if (body?.exportNaming === 'semantic' || body?.exportNaming === 'numbered') {
      updatedPrefs.exportNaming = body.exportNaming;
    }
    if (Array.isArray(body?.bundleFormats)) {
      // Format ids for the saved library's .zip; the client drops any it doesn't know.
      const ids = body.bundleFormats.filter((id: unknown) => typeof id === 'string' && /^[a-z0-9]{2,20}$/.test(id));
      if (ids.length) updatedPrefs.bundleFormats = Array.from(new Set(ids)).slice(0, 40);
    }

    await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
      .bind(JSON.stringify(updatedPrefs), currentUser.id)
      .run();

    if (updatedDmRetention) {
      try {
        await env.DB.prepare(`UPDATE dm_thread_states SET retention_mode = ?, updated_at = ? WHERE user_id = ?`)
          .bind(updatedDmRetention, getNowIso(env), currentUser.id)
          .run();
      } catch {
        // Safe ignore if table initializing
      }
    }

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
          error: 'Invalid plan selected. Choose Color, Design, Developer or Prizm Full.',
        },
        400
      );
    }

    const changeProblem = planChangeProblem(resolveEffectiveTier(currentUser, env, getNowIso(env)), planId, lifetimeTierOf(currentUser));
    if (changeProblem) {
      return json({ ok: false, code: 'PLAN_CHANGE_REFUSED', error: changeProblem }, 409);
    }

    // Live Stripe Hosted Checkout is always enforced whenever STRIPE_SECRET_KEY is configured
    if (env.STRIPE_SECRET_KEY && String(env.STRIPE_SECRET_KEY).trim()) {
      const planDef = PLAN_CATALOG[planId as PlanTier];

      // Pages cached from before the 2026-12-12 move still send the portal's old address. old-path-ok
      const returnPath = body?.returnPath === '/dev' || body?.returnPath === '/developer-portal' ? '/dev' : '/'; // old-path-ok

      const params = new URLSearchParams();
      params.set('mode', isRecurringTier(planId) ? 'subscription' : 'payment');
      if (planDef.stripePriceId) {
        params.set('line_items[0][price]', planDef.stripePriceId);
      } else {
        // The product plans have no Price ids: Checkout makes the price from the catalog, so the two can't drift.
        params.set('line_items[0][price_data][currency]', 'usd');
        params.set('line_items[0][price_data][unit_amount]', String(planDef.priceCents));
        params.set('line_items[0][price_data][product_data][name]', `Prizm ${planDef.badge}`);
        params.set('line_items[0][price_data][recurring][interval]', planDef.billingInterval === 'year' ? 'year' : 'month');
      }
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
    if (!ACTIVATABLE_PLANS.has(planId)) {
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

    // Only a subscription can be canceled; a lifetime purchase stays.
    if (isRecurringTier(currentUser.plan_tier)) {
      const refreshed = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(currentUser.id).first();
      await endSubscription(env, refreshed);
    }
    const updatedUser = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(currentUser.id).first();
    const bundle = await loadUserBundle(updatedUser, env);
    return json({ ok: true, planTier: bundle.user.planTier, user: bundle.user });
  }

  // Self-serve refund of a subscription's first payment within 7 days, then cancel (Terms: paid plans).
  if (path === '/api/billing/refund' && method === 'POST') {
    const stripeKey = String(env.STRIPE_SECRET_KEY || '').trim();
    const rawPrefs = readRawPreferences(currentUser);
    const billing = (rawPrefs._billing && typeof rawPrefs._billing === 'object') ? rawPrefs._billing : {};
    const subId = String(billing.stripeSubscriptionId || '');
    const refuse = (code: string, status = 400) =>
      json({ ok: false, code, error: autoRefundRefusalMessage(code, SUPPORT_EMAIL) }, status);
    // Watchlisted accounts (including marketplace bulk-access flags) get no automatic refund.
    if (currentUser.watchlisted_at) return refuse('WATCHLISTED', 403);
    if (!stripeKey || !subId || !isRecurringTier(currentUser.plan_tier)) return refuse('NO_FIRST_PAYMENT');

    const stripeGet = async (pathAndQuery: string): Promise<any> => {
      const res = await fetch(`https://api.stripe.com/v1/${pathAndQuery}`, {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });
      const data: any = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || 'Stripe request failed.');
      return data;
    };

    let invoices: any[] = [];
    try {
      const sub = await stripeGet(`subscriptions/${encodeURIComponent(subId)}`);
      const owner = sub?.metadata?.userId || sub?.metadata?.user_id;
      if (owner !== currentUser.id) return refuse('NO_FIRST_PAYMENT', 403);
      invoices = (await stripeGet(`invoices?subscription=${encodeURIComponent(subId)}&limit=20`))?.data || [];
    } catch (err: any) {
      return json({ ok: false, error: err?.message || 'Could not reach Stripe. Try again shortly.' }, 502);
    }

    const decision = decideAutoRefund(invoices, Date.parse(getNowIso(env)) || Date.now(), billing.autoRefundUsedAt);
    if (!decision.ok) return refuse(decision.code);
    const firstInvoice = invoices.find((inv) => inv?.id === decision.invoiceId);

    let paymentRef = invoicePaymentRef(firstInvoice);
    if (!paymentRef) {
      try {
        const payments = await stripeGet(`invoice_payments?invoice=${encodeURIComponent(decision.invoiceId)}&limit=10`);
        paymentRef = invoicePaymentRef(firstInvoice, payments?.data || []);
      } catch {
        paymentRef = null;
      }
    }
    if (!paymentRef) return refuse('NO_FIRST_PAYMENT');

    const refundParams = new URLSearchParams();
    if (paymentRef.payment_intent) refundParams.set('payment_intent', paymentRef.payment_intent);
    else if (paymentRef.charge) refundParams.set('charge', paymentRef.charge);
    refundParams.set('reason', 'requested_by_customer');
    refundParams.set('metadata[userId]', currentUser.id);
    refundParams.set('metadata[invoiceId]', decision.invoiceId);
    refundParams.set('metadata[source]', 'prizm_auto_refund_7_day');
    let refund: any = null;
    try {
      const res = await fetch('https://api.stripe.com/v1/refunds', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          // Same invoice, same key: a double click or retry can never refund twice.
          'Idempotency-Key': `prizm-auto-refund-${decision.invoiceId}`,
        },
        body: refundParams.toString(),
      });
      refund = await res.json().catch(() => ({}));
      if (!res.ok || !refund?.id || refund?.status === 'failed' || refund?.status === 'canceled') {
        return json({ ok: false, error: refund?.error?.message || `The refund didn't go through. Email ${SUPPORT_EMAIL}.` }, 502);
      }
    } catch (err: any) {
      return json({ ok: false, error: err?.message || 'Could not reach Stripe. Try again shortly.' }, 502);
    }

    await cancelStripeSubscriptionIfPresent(stripeKey, subId);
    const nowIso = getNowIso(env);
    const updatedPrefs = {
      ...rawPrefs,
      _billing: {
        ...billing,
        stripeSubscriptionId: null,
        autoRefundUsedAt: nowIso,
        autoRefundInvoiceId: decision.invoiceId,
        autoRefundId: refund.id,
        updatedAt: nowIso,
      },
    };
    await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
      .bind(JSON.stringify(updatedPrefs), currentUser.id)
      .run();
    const refreshed = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(currentUser.id).first();
    await endSubscription(env, refreshed);
    const updatedUser = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(currentUser.id).first();
    const bundle = await loadUserBundle(updatedUser, env);
    return json({
      ok: true,
      planTier: bundle.user.planTier,
      refundedCents: decision.amountCents,
      currency: decision.currency,
      user: bundle.user,
    });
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
    const [adminAccess, badgeMap, followCounts, bioMentions] = env?.DB
      ? await Promise.all([
          getAdminAccessForUser(env.DB, updated, getNowIso(env)),
          loadUserBadgesMap(env.DB, [currentUser.id]),
          getFollowCountsForUser(env.DB, currentUser.id),
          resolveExistingMentionHandles(env.DB, [bio]),
        ])
      : [null, new Map(), { followersCount: 0, followingCount: 0 }, []];
    const sanitized = sanitizeUserRow(updated, env, getNowIso(env), adminAccess);
    if (sanitized) {
      sanitized.assignedBadges = badgeMap.get(String(currentUser.id)) || [];
      sanitized.followersCount = followCounts.followersCount;
      sanitized.followingCount = followCounts.followingCount;
      sanitized.bioMentions = bioMentions;
    }
    return json({ ok: true, user: sanitized });
  }

  // Follow / Unfollow Users (standalone follow graph — never creates friend requests)
  const followMatch = path.match(/^\/api\/users\/([^/]+)\/follow$/);
  if (followMatch && (method === 'POST' || method === 'DELETE')) {
    const rawTarget = safeDecodeUriComponent(followMatch[1]);
    const cleanTarget = rawTarget ? rawTarget.trim().replace(/^@/, '') : '';
    if (!cleanTarget) {
      return json({ ok: false, error: 'Target username or ID is required.' }, 400);
    }

    if (method === 'POST') {
      const frozenRes = enforceNotFrozen(currentUser);
      if (frozenRes) return frozenRes;
    }

    const targetRow = await env.DB.prepare(
      `SELECT id, username, suspended_at FROM users WHERE id = ? OR LOWER(username) = LOWER(?) LIMIT 1`
    )
      .bind(cleanTarget, cleanTarget)
      .first();

    if (!targetRow) {
      return json({ ok: false, error: `User "${cleanTarget}" was not found.` }, 404);
    }
    if (targetRow.id === currentUser.id) {
      return json({ ok: false, error: 'You cannot follow your own account.' }, 400);
    }
    if (method === 'POST' && targetRow.suspended_at) {
      return json({ ok: false, code: 'ACCOUNT_SUSPENDED', error: 'This user account is suspended.' }, 403);
    }

    const followNow = getNowIso(env);
    if (method === 'POST') {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO user_follows (follower_id, following_id, created_at) VALUES (?, ?, ?)`
      )
        .bind(currentUser.id, targetRow.id, followNow)
        .run();
    } else {
      await env.DB.prepare(
        `DELETE FROM user_follows WHERE follower_id = ? AND following_id = ?`
      )
        .bind(currentUser.id, targetRow.id)
        .run();
    }

    const [targetCounts, myCounts] = await Promise.all([
      getFollowCountsForUser(env.DB, String(targetRow.id)),
      getFollowCountsForUser(env.DB, currentUser.id),
    ]);

    return json({
      ok: true,
      targetUserId: targetRow.id,
      targetUsername: targetRow.username,
      isFollowing: method === 'POST',
      followersCount: targetCounts.followersCount,
      followingCount: targetCounts.followingCount,
      myFollowingCount: myCounts.followingCount,
    });
  }

  if (path === '/api/friends/requests' && method === 'GET') {
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, friends: bundle.friends, friendRequests: bundle.friendRequests });
  }

  if (path === '/api/friends' && method === 'POST') {
    const frozenRes = enforceNotFrozen(currentUser);
    if (frozenRes) return frozenRes;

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
        await env.DB.prepare(
          `UPDATE direct_messages SET request_status = 'accepted' WHERE conversation_key = ? AND request_status = 'pending'`
        )
          .bind(makeConversationKey(currentUser.id, targetUser.id))
          .run();
        if (currentUser.watchlisted_at) {
          await recordWatchlistedActivity(
            env.DB,
            currentUser,
            {
              action: 'watchlist.friend_added',
              notificationKind: 'watchlist_friend',
              targetType: 'user',
              targetId: targetUser.id,
              summary: `Watchlisted user @${currentUser.username} became friends with @${targetUser.username}`,
            },
            nowIso
          );
        }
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

    await dispatchCommunityNotificationEmail(env, request, {
      toEmail: targetUser.email,
      recipientName: targetUser.display_name || targetUser.username,
      kind: 'friend_request',
      actorDisplayName: currentUser.display_name || currentUser.username,
      targetPath: '/friends',
    });

    if (currentUser.watchlisted_at) {
      await recordWatchlistedActivity(
        env.DB,
        currentUser,
        {
          action: 'watchlist.friend_request',
          notificationKind: 'watchlist_friend',
          targetType: 'user',
          targetId: targetUser.id,
          summary: `Watchlisted user @${currentUser.username} sent a friend request to @${targetUser.username}`,
        },
        nowIso
      );
    }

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
    const frozenRes = enforceNotFrozen(currentUser);
    if (frozenRes) return frozenRes;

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

    await env.DB.prepare(
      `UPDATE direct_messages SET request_status = 'accepted' WHERE conversation_key = ? AND request_status = 'pending'`
    )
      .bind(makeConversationKey(currentUser.id, check.row.sender_id))
      .run();

    if (currentUser.watchlisted_at) {
      await recordWatchlistedActivity(
        env.DB,
        currentUser,
        {
          action: 'watchlist.friend_added',
          notificationKind: 'watchlist_friend',
          targetType: 'user',
          targetId: check.row.sender_id,
          summary: `Watchlisted user @${currentUser.username} accepted a friend request`,
        },
        nowIso
      );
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
        return json(
          {
            ok: false,
            code: 'STORAGE_LIMIT_REACHED',
            error: storageLimitMessage(entitlements, 'colors'),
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
    const colors = (Array.isArray(body?.colors) ? body.colors : []).map((c: any) => normalizeHex(c)).filter(Boolean).slice(0, 10);
    if (colors.length < 2) return json({ ok: false, error: 'Palette requires 2–10 valid colors.' }, 400);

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
        return json(
          {
            ok: false,
            code: 'STORAGE_LIMIT_REACHED',
            error: storageLimitMessage(entitlements, 'palettes'),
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
    const colors = (Array.isArray(body?.colors) ? body.colors : []).map((c: any) => normalizeHex(c)).filter(Boolean).slice(0, 10);
    const name = String(body?.name || 'Untitled Palette').trim().slice(0, 60) || 'Untitled Palette';
    if (colors.length < 2) return json({ ok: false, error: 'Palette requires 2–10 valid colors.' }, 400);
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
    const frozenRes = enforceNotFrozen(currentUser);
    if (frozenRes) return frozenRes;

    const body = await parseJson(request);
    const title = String(body?.title || '').trim().slice(0, 100);
    const caption = String(body?.caption || '').trim().slice(0, 2000);
    const colors = (Array.isArray(body?.colors) ? body.colors : [])
      .map((c: any) => normalizeHex(c))
      .filter((c: string | null): c is string => Boolean(c))
      .slice(0, 10); // matches PALETTE_MAX_COLORS so a full palette survives sharing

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

    // Attachments: up to 5 images + 1 non-image file (same rules the composer enforces).
    const attachmentCheck = validatePostAttachments(body);
    if (!attachmentCheck.ok) {
      return json({ ok: false, code: 'ATTACHMENT_INVALID', error: attachmentCheck.error }, 400);
    }
    const postImages = attachmentCheck.images;
    const postFile = attachmentCheck.file;
    const imageDataUrl: string | null = postImages[0] || null;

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
    const staffStyle = viewerIsStaff ? sanitizePostStyleConfig(body?.style) : null;
    const styleJson = staffStyle ? JSON.stringify(staffStyle) : '{}';

    await env.DB.prepare(
      `INSERT INTO posts (id, author_id, kind, title, caption, colors_json, tags_json, style_json, image_data_url, images_json, file_json, code_snippet, code_language, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        postId,
        currentUser.id,
        kind,
        title,
        caption,
        JSON.stringify(colors),
        JSON.stringify(tags),
        styleJson,
        // Images live in images_json; the legacy column stays empty so each image is stored once.
        postImages.length ? null : imageDataUrl,
        JSON.stringify(postImages),
        postFile ? JSON.stringify(postFile) : null,
        codeSnippet,
        codeLanguage,
        nowIso
      )
      .run();

    if (currentUser.watchlisted_at) {
      await recordWatchlistedActivity(
        env.DB,
        currentUser,
        {
          action: 'watchlist.post_create',
          notificationKind: 'watchlist_post',
          targetType: 'post',
          targetId: postId,
          summary: `Watchlisted user @${currentUser.username} published a community post: "${title}"`,
          details: { title, kind },
        },
        nowIso
      );
    }

    const [authorBadgesMap, postMentions] = await Promise.all([
      loadUserBadgesMap(env.DB, [currentUser.id]),
      resolveExistingMentionHandles(env.DB, [`${title}\n${caption}`]),
    ]);
    const post = {
      id: postId,
      kind,
      title,
      caption,
      mentionedUsernames: postMentions,
      colors,
      tags,
      style: staffStyle,
      imageDataUrl: postImages.length ? null : imageDataUrl,
      images: postImages,
      file: postFile,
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
        nowIso,
        {
          assignedBadges: authorBadgesMap.get(currentUser.id) || [],
          viewerIsStaff,
        }
      ),
      likeCount: 0,
      saveCount: 0,
      commentCount: 0,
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
            return json(
              {
                ok: false,
                code: 'STORAGE_LIMIT_REACHED',
                error: storageLimitMessage(entitlements, 'palettes'),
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
                return json(
                  {
                    ok: false,
                    code: 'STORAGE_LIMIT_REACHED',
                    error: storageLimitMessage(entitlements, 'colors'),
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
          .bind(`pal_${crypto.randomUUID()}`, currentUser.id, postRow.title || 'Community Palette', JSON.stringify(colors.slice(0, 10)), nowIso, nowIso)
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

  // 13. Post Comments & Likes
  const commentPostMatch = path.match(/^\/api\/posts\/([^/]+)\/comments$/);
  if (commentPostMatch && method === 'POST') {
    const frozenRes = enforceNotFrozen(currentUser);
    if (frozenRes) return frozenRes;

    const postId = safeDecodeUriComponent(commentPostMatch[1]);
    if (!postId) return json({ ok: false, error: 'Invalid post identifier.' }, 400);

    const postRow = await env.DB.prepare(`SELECT id, title FROM posts WHERE id = ? LIMIT 1`)
      .bind(postId)
      .first();
    if (!postRow) return json({ ok: false, error: 'Post not found.' }, 404);

    const body = await parseJson(request);
    const commentText = typeof body?.body === 'string' ? body.body.trim().slice(0, 1000) : '';
    if (!commentText) {
      return json({ ok: false, error: 'Comment text is required.' }, 400);
    }

    // Threaded replies: parentId must be a comment on the same post.
    const rawParentId = typeof body?.parentId === 'string' ? body.parentId.trim() : '';
    let parentId: string | null = null;
    if (rawParentId) {
      const parentRow = await env.DB.prepare(`SELECT id, post_id FROM post_comments WHERE id = ? LIMIT 1`)
        .bind(rawParentId)
        .first();
      if (!parentRow || parentRow.post_id !== postId) {
        return json({ ok: false, error: 'The comment you replied to no longer exists.' }, 404);
      }
      parentId = String(parentRow.id);
    }

    const commentId = `cmt_${crypto.randomUUID()}`;
    const commentNow = getNowIso(env);
    await env.DB.prepare(
      `INSERT INTO post_comments (id, post_id, author_id, body, parent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(commentId, postId, currentUser.id, commentText, parentId, commentNow, commentNow)
      .run();

    if (currentUser.watchlisted_at) {
      await recordWatchlistedActivity(
        env.DB,
        currentUser,
        {
          action: 'watchlist.comment_create',
          notificationKind: 'watchlist_post',
          targetType: 'comment',
          targetId: commentId,
          summary: `Watchlisted user @${currentUser.username} commented on post "${postRow.title || postId}"`,
          details: { postId, commentId },
        },
        commentNow
      );
    }

    const [authorBadgesMap, commentMentions] = await Promise.all([
      loadUserBadgesMap(env.DB, [currentUser.id]),
      resolveExistingMentionHandles(env.DB, [commentText]),
    ]);
    const comment = mapCommentRow(
      {
        id: commentId,
        post_id: postId,
        author_id: currentUser.id,
        body: commentText,
        parent_id: parentId,
        created_at: commentNow,
        updated_at: commentNow,
        like_count: 0,
        liked_by_me: 0,
        author_username: currentUser.username,
        author_display_name: currentUser.display_name,
        author_avatar: currentUser.avatar_data_url,
        author_plan_tier: currentUser.plan_tier,
        author_premium_expires_at: currentUser.premium_expires_at,
        author_email: currentUser.email,
        author_watchlisted_at: currentUser.watchlisted_at,
        author_admin_role: adminAccess?.role || null,
        author_custom_badge: adminAccess?.customBadge ?? null,
        author_custom_badge_label: adminAccess?.customBadgeLabel ?? null,
      },
      env,
      commentNow,
      {
        assignedBadges: authorBadgesMap.get(currentUser.id) || [],
        viewerIsStaff,
        viewerUserId: currentUser.id,
        resolvedMentionSet: new Set(commentMentions),
      }
    );

    return json({ ok: true, comment }, 201);
  }

  const commentLikeMatch = path.match(/^\/api\/comments\/([^/]+)\/like$/);
  if (commentLikeMatch && method === 'POST') {
    const commentId = safeDecodeUriComponent(commentLikeMatch[1]);
    if (!commentId) return json({ ok: false, error: 'Invalid comment identifier.' }, 400);

    const existingComment = await env.DB.prepare(`SELECT id FROM post_comments WHERE id = ? LIMIT 1`)
      .bind(commentId)
      .first();
    if (!existingComment) return json({ ok: false, error: 'Comment not found.' }, 404);

    const existingLike = await env.DB.prepare(
      `SELECT comment_id FROM comment_likes WHERE comment_id = ? AND user_id = ? LIMIT 1`
    )
      .bind(commentId, currentUser.id)
      .first();

    if (existingLike) {
      await env.DB.prepare(`DELETE FROM comment_likes WHERE comment_id = ? AND user_id = ?`)
        .bind(commentId, currentUser.id)
        .run();
    } else {
      await env.DB.prepare(
        `INSERT INTO comment_likes (comment_id, user_id, created_at) VALUES (?, ?, ?)`
      )
        .bind(commentId, currentUser.id, getNowIso(env))
        .run();
    }

    const cntRow = await env.DB.prepare(
      `SELECT COUNT(*) AS cnt FROM comment_likes WHERE comment_id = ?`
    )
      .bind(commentId)
      .first();

    return json({
      ok: true,
      liked: !existingLike,
      likeCount: Number(cntRow?.cnt || 0),
    });
  }

  const commentItemMatch = path.match(/^\/api\/comments\/([^/]+)$/);
  if (commentItemMatch) {
    const commentId = safeDecodeUriComponent(commentItemMatch[1]);
    if (!commentId) return json({ ok: false, error: 'Invalid comment identifier.' }, 400);

    const existing = await env.DB.prepare(`SELECT * FROM post_comments WHERE id = ? LIMIT 1`)
      .bind(commentId)
      .first();
    if (!existing) return json({ ok: false, error: 'Comment not found.' }, 404);

    if (method === 'PATCH' || method === 'PUT') {
      const frozenRes = enforceNotFrozen(currentUser);
      if (frozenRes) return frozenRes;

      // Admins/Moderators can delete any comment, never edit someone else's comment
      if (existing.author_id !== currentUser.id) {
        return json(
          { ok: false, code: 'FORBIDDEN', error: 'Comments can only be edited by their original author.' },
          403
        );
      }

      const body = await parseJson(request);
      const nextBody = typeof body?.body === 'string' ? body.body.trim().slice(0, 1000) : '';
      if (!nextBody) {
        return json({ ok: false, error: 'Comment text cannot be empty.' }, 400);
      }

      const editNow = getNowIso(env);
      await env.DB.prepare(`UPDATE post_comments SET body = ?, updated_at = ? WHERE id = ?`)
        .bind(nextBody, editNow, commentId)
        .run();

      const updatedRow = await env.DB.prepare(
        `SELECT c.*, u.username AS author_username, u.display_name AS author_display_name, u.avatar_data_url AS author_avatar,
          u.plan_tier AS author_plan_tier, u.premium_expires_at AS author_premium_expires_at, u.email AS author_email,
          u.watchlisted_at AS author_watchlisted_at,
          au.role AS author_admin_role, au.custom_badge AS author_custom_badge, au.custom_badge_label AS author_custom_badge_label,
          (SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = c.id) AS like_count,
          (SELECT COUNT(*) FROM comment_likes cl2 WHERE cl2.comment_id = c.id AND cl2.user_id = ?) AS liked_by_me
         FROM post_comments c
         JOIN users u ON u.id = c.author_id
         LEFT JOIN admin_users au ON au.user_id = u.id
         WHERE c.id = ? LIMIT 1`
      )
        .bind(currentUser.id, commentId)
        .first();

      const [authorBadgesMap, commentMentions] = await Promise.all([
        loadUserBadgesMap(env.DB, [existing.author_id]),
        resolveExistingMentionHandles(env.DB, [nextBody]),
      ]);
      return json({
        ok: true,
        comment: mapCommentRow(updatedRow, env, editNow, {
          assignedBadges: authorBadgesMap.get(existing.author_id) || [],
          viewerIsStaff,
          viewerUserId: currentUser.id,
          resolvedMentionSet: new Set(commentMentions),
        }),
      });
    }

    if (method === 'DELETE') {
      const canDelete = existing.author_id === currentUser.id || viewerIsStaff;
      if (!canDelete) {
        return json({ ok: false, code: 'FORBIDDEN', error: 'You cannot delete this comment.' }, 403);
      }

      // Replies to the deleted comment move up to its parent, so the rest of the thread survives.
      await env.DB.prepare(`UPDATE post_comments SET parent_id = ? WHERE parent_id = ?`)
        .bind(existing.parent_id || null, commentId)
        .run();
      await Promise.all([
        env.DB.prepare(`DELETE FROM comment_likes WHERE comment_id = ?`).bind(commentId).run(),
        env.DB.prepare(`DELETE FROM post_comments WHERE id = ?`).bind(commentId).run(),
      ]);

      if (viewerIsStaff && existing.author_id !== currentUser.id) {
        await env.DB.prepare(
          `INSERT INTO admin_audit_logs (id, actor_user_id, actor_username, action, target_type, target_id, details_json, created_at) VALUES (?, ?, ?, 'comment.delete', 'comment', ?, ?, ?)`
        )
          .bind(
            crypto.randomUUID(),
            currentUser.id,
            currentUser.username,
            commentId,
            JSON.stringify({ postId: existing.post_id, authorId: existing.author_id }),
            getNowIso(env)
          )
          .run();
      }

      return json({ ok: true, deleted: true });
    }
  }

  // 14. End-to-End Encrypted Direct Messaging
  if (path === '/api/messages/keys' && method === 'PUT') {
    const body = await parseJson(request);
    const parsedPubKey = parseE2eePublicKeyJson(body?.e2eePublicKey);
    if (!parsedPubKey) {
      return json({ ok: false, error: 'Valid ECDH P-256 public JWK is required.' }, 400);
    }

    const parsedBackup = body?.e2eeKeyBackup !== undefined ? parseE2eeKeyBackupJson(body.e2eeKeyBackup) : null;
    if (parsedBackup) {
      await env.DB.prepare(`UPDATE users SET e2ee_public_key_json = ?, e2ee_key_backup_json = ? WHERE id = ?`)
        .bind(JSON.stringify(parsedPubKey), JSON.stringify(parsedBackup), currentUser.id)
        .run();
    } else {
      await env.DB.prepare(`UPDATE users SET e2ee_public_key_json = ? WHERE id = ?`)
        .bind(JSON.stringify(parsedPubKey), currentUser.id)
        .run();
    }

    return json({ ok: true, e2eePublicKey: parsedPubKey, e2eeKeyBackup: parsedBackup || undefined });
  }

  const dmRecipientMatch = path.match(/^\/api\/messages\/recipient\/([^/]+)$/);
  if (dmRecipientMatch && method === 'GET') {
    const rawUsername = safeDecodeUriComponent(dmRecipientMatch[1]);
    const cleanHandle = rawUsername ? rawUsername.trim().replace(/^@/, '').toLowerCase() : '';
    if (!cleanHandle) {
      return json({ ok: false, error: 'Enter a valid username.' }, 400);
    }

    const peerRow = await env.DB.prepare(
      `SELECT u.*, au.role AS admin_role, au.custom_badge, au.custom_badge_label
       FROM users u
       LEFT JOIN admin_users au ON au.user_id = u.id
       WHERE LOWER(u.username) = ? LIMIT 1`
    )
      .bind(cleanHandle)
      .first();

    if (!peerRow) {
      return json({ ok: false, error: `User "@${cleanHandle}" was not found.` }, 404);
    }
    if (peerRow.suspended_at) {
      return json({ ok: false, code: 'ACCOUNT_SUSPENDED', error: 'This user account is suspended.' }, 403);
    }
    if (peerRow.id === currentUser.id) {
      return json({ ok: false, error: 'Choose another user to message.' }, 400);
    }

    const [mutualRow, pendingReqRow, acceptedDmRow, followingRow, badgeMap] = await Promise.all([
      env.DB.prepare(
        `SELECT 1 AS linked FROM friends f1 WHERE f1.user_id = ? AND f1.friend_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f1.friend_id AND f2.friend_id = f1.user_id) LIMIT 1`
      )
        .bind(currentUser.id, peerRow.id)
        .first(),
      env.DB.prepare(
        `SELECT sender_id, recipient_id FROM friend_requests WHERE ((sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)) AND status = 'pending' LIMIT 1`
      )
        .bind(currentUser.id, peerRow.id, peerRow.id, currentUser.id)
        .first(),
      env.DB.prepare(
        `SELECT id FROM direct_messages WHERE conversation_key = ? AND request_status = 'accepted' AND deleted_at IS NULL LIMIT 1`
      )
        .bind(makeConversationKey(currentUser.id, peerRow.id))
        .first(),
      env.DB.prepare(
        `SELECT 1 AS yes FROM user_follows WHERE follower_id = ? AND following_id = ? LIMIT 1`
      )
        .bind(currentUser.id, peerRow.id)
        .first(),
      loadUserBadgesMap(env.DB, [peerRow.id]),
    ]);

    const pendingFriendRequest = pendingReqRow
      ? pendingReqRow.sender_id === currentUser.id
        ? 'outgoing'
        : 'incoming'
      : 'none';

    return json({
      ok: true,
      recipient: sanitizePublicAuthor(peerRow, env, nowIso, {
        assignedBadges: badgeMap.get(peerRow.id) || [],
        viewerIsStaff,
      }),
      isFriend: Boolean(mutualRow),
      isFollowing: Boolean(followingRow),
      pendingFriendRequest,
      hasAcceptedDmHistory: Boolean(acceptedDmRow),
    });
  }

  // Lightweight unread check, polled by every page (not just Messages) so new messages show up
  // in the top bar within seconds without reloading. Messages are always stored in D1 first, so
  // this is what makes offline delivery visible when the recipient comes back.
  // Community notifications are derived from existing rows (replies, comments on my posts, @mentions,
  // likes) over the last 30 days; users.notifications_seen_at splits them into read and unread.
  if (path === '/api/notifications' && method === 'GET') {
    const me = currentUser.id;
    const nowMs = Date.parse(getNowIso(env));
    const since = new Date((Number.isFinite(nowMs) ? nowMs : Date.now()) - 30 * 24 * 60 * 60 * 1000).toISOString();
    const handle = String(currentUser.username || '').toLowerCase();
    const mentionLike = handle ? `%@${handle}%` : '%@\u0000%';
    const [eventsRes, seenRow] = await Promise.all([
      env.DB.prepare(
        `SELECT n.kind, n.event_id, n.created_at, n.actor_id, n.post_id, n.comment_id, n.snippet,
           u.username AS actor_username, u.display_name AS actor_display_name, u.avatar_data_url AS actor_avatar,
           po.title AS post_title
         FROM (
           SELECT 'reply' AS kind, c.id AS event_id, c.created_at AS created_at, c.author_id AS actor_id, c.post_id AS post_id, c.id AS comment_id, c.body AS snippet
             FROM post_comments c JOIN post_comments pc ON pc.id = c.parent_id
             WHERE pc.author_id = ? AND c.author_id != ? AND c.created_at >= ?
           UNION ALL
           SELECT 'comment', c.id, c.created_at, c.author_id, c.post_id, c.id, c.body
             FROM post_comments c JOIN posts mp ON mp.id = c.post_id
             WHERE mp.author_id = ? AND c.author_id != ? AND c.parent_id IS NULL AND c.created_at >= ?
           UNION ALL
           SELECT 'mention', c.id, c.created_at, c.author_id, c.post_id, c.id, c.body
             FROM post_comments c
             WHERE c.author_id != ? AND c.created_at >= ? AND lower(c.body) LIKE ?
           UNION ALL
           SELECT 'comment_like', cl.comment_id || ':' || cl.user_id, cl.created_at, cl.user_id, c.post_id, c.id, c.body
             FROM comment_likes cl JOIN post_comments c ON c.id = cl.comment_id
             WHERE c.author_id = ? AND cl.user_id != ? AND cl.created_at >= ?
           UNION ALL
           SELECT 'post_like', pl.post_id || ':' || pl.user_id, pl.created_at, pl.user_id, pl.post_id, NULL, NULL
             FROM post_likes pl JOIN posts lp ON lp.id = pl.post_id
             WHERE lp.author_id = ? AND pl.user_id != ? AND pl.created_at >= ?
         ) n
         JOIN users u ON u.id = n.actor_id
         LEFT JOIN posts po ON po.id = n.post_id
         ORDER BY n.created_at DESC
         LIMIT 80`
      )
        .bind(me, me, since, me, me, since, me, since, mentionLike, me, me, since, me, me, since)
        .all(),
      env.DB.prepare(`SELECT notifications_seen_at FROM users WHERE id = ? LIMIT 1`).bind(me).first(),
    ]);

    const seenAt = typeof seenRow?.notifications_seen_at === 'string' ? seenRow.notifications_seen_at : null;
    const mentionRe = handle
      ? new RegExp(`(^|[^a-z0-9_])@${handle.replace(/[^a-z0-9_]/g, '')}(?![a-z0-9_])`, 'i')
      : null;
    // A reply or comment that also mentions me is shown once, as the reply/comment.
    const directCommentIds = new Set<string>();
    for (const r of eventsRes?.results || []) {
      if (r.kind === 'reply' || r.kind === 'comment') directCommentIds.add(String(r.comment_id));
    }
    const seenKeys = new Set<string>();
    const items: any[] = [];
    for (const r of eventsRes?.results || []) {
      const kind = String(r.kind);
      if (kind === 'mention') {
        if (directCommentIds.has(String(r.comment_id))) continue;
        if (!mentionRe || !mentionRe.test(String(r.snippet || ''))) continue;
      }
      const key = `${kind}:${r.event_id}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const snippet = typeof r.snippet === 'string' ? r.snippet.replace(/\s+/g, ' ').trim() : '';
      items.push({
        id: key,
        kind,
        createdAt: r.created_at,
        unread: !seenAt || String(r.created_at) > seenAt,
        postId: r.post_id || null,
        postTitle: r.post_title || null,
        commentId: r.comment_id || null,
        snippet: snippet.length > 140 ? `${snippet.slice(0, 137)}...` : snippet,
        actor: {
          username: r.actor_username,
          displayName: r.actor_display_name || r.actor_username,
          avatarDataUrl: avatarUrlFor(r.actor_id, r.actor_avatar),
        },
      });
      if (items.length >= 50) break;
    }
    return json({
      ok: true,
      items,
      unreadCount: items.filter((i) => i.unread).length,
      seenAt,
    });
  }

  if (path === '/api/notifications/seen' && method === 'POST') {
    const seenNow = getNowIso(env);
    await env.DB.prepare(`UPDATE users SET notifications_seen_at = ? WHERE id = ?`).bind(seenNow, currentUser.id).run();
    return json({ ok: true, seenAt: seenNow });
  }

  if (path === '/api/messages/unread' && method === 'GET') {
    const [unreadRow, pendingRow, latestRow] = await Promise.all([
      env.DB.prepare(
        `SELECT COUNT(*) AS cnt FROM direct_messages WHERE recipient_id = ? AND request_status = 'accepted' AND read_at IS NULL`
      )
        .bind(currentUser.id)
        .first(),
      env.DB.prepare(
        `SELECT COUNT(DISTINCT sender_id) AS cnt FROM direct_messages WHERE recipient_id = ? AND request_status = 'pending'`
      )
        .bind(currentUser.id)
        .first(),
      env.DB.prepare(
        `SELECT dm.id, dm.created_at, dm.request_status, u.username, u.display_name FROM direct_messages dm JOIN users u ON u.id = dm.sender_id WHERE dm.recipient_id = ? AND dm.read_at IS NULL ORDER BY dm.created_at DESC LIMIT 1`
      )
        .bind(currentUser.id)
        .first(),
    ]);
    return json({
      ok: true,
      unreadMessagesCount: Number(unreadRow?.cnt || 0),
      pendingMessageRequestsCount: Number(pendingRow?.cnt || 0),
      latest: latestRow
        ? {
            id: String(latestRow.id),
            createdAt: latestRow.created_at,
            isRequest: latestRow.request_status === 'pending',
            username: latestRow.username,
            displayName: latestRow.display_name || latestRow.username,
          }
        : null,
    });
  }

  if (path === '/api/messages/threads' && method === 'GET') {
    const [dmRes, statesRes] = await Promise.all([
      env.DB.prepare(
        `SELECT * FROM direct_messages WHERE (sender_id = ? OR recipient_id = ?) AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 500`
      )
        .bind(currentUser.id, currentUser.id)
        .all(),
      env.DB.prepare(`SELECT * FROM dm_thread_states WHERE user_id = ?`)
        .bind(currentUser.id)
        .all(),
    ]);

    const userPrefs = stripInternalPreferences(readRawPreferences(currentUser));
    const stateByPeerId = new Map<string, any>();
    for (const s of statesRes?.results || []) {
      stateByPeerId.set(String(s.peer_id), s);
    }

    const allDms = dmRes.results || [];
    const peerBuckets = new Map<
      string,
      {
        latest: any | null;
        latestRawStatus: string;
        unreadCount: number;
        hasPendingIncoming: boolean;
        hasPendingOutgoing: boolean;
        hasAccepted: boolean;
        retentionMode: 'never' | '24h' | 'after_viewing';
      }
    >();

    for (const row of allDms) {
      const peerId = String(row.sender_id === currentUser.id ? row.recipient_id : row.sender_id);
      const stateRow = stateByPeerId.get(peerId) || null;
      const retentionMode = resolveEffectiveDmRetention(stateRow, userPrefs);

      if (stateRow?.deleted_at && String(row.created_at) <= String(stateRow.deleted_at)) {
        continue;
      }

      const visibleAfterIso = computeDmVisibleAfterIso(stateRow, retentionMode, nowIso);
      const isVisible = !visibleAfterIso || String(row.created_at) > visibleAfterIso;
      const status = row.request_status || 'accepted';

      let bucket = peerBuckets.get(peerId);
      if (!bucket) {
        bucket = {
          latest: null,
          latestRawStatus: status,
          unreadCount: 0,
          hasPendingIncoming: false,
          hasPendingOutgoing: false,
          hasAccepted: false,
          retentionMode,
        };
        peerBuckets.set(peerId, bucket);
      }

      if (!isVisible) {
        continue;
      }

      if (!bucket.latest) {
        bucket.latest = row;
      }
      if (status === 'accepted') {
        bucket.hasAccepted = true;
        if (row.recipient_id === currentUser.id && !row.read_at) {
          bucket.unreadCount++;
        }
      } else if (status === 'pending') {
        if (row.recipient_id === currentUser.id) {
          bucket.hasPendingIncoming = true;
        } else {
          bucket.hasPendingOutgoing = true;
        }
      }
    }

    const peerIds = Array.from(peerBuckets.keys());
    if (peerIds.length === 0) {
      return json({ ok: true, threads: [] });
    }

    const placeholders = peerIds.map(() => '?').join(', ');
    const [peersRes, friendsRes, followsRes, badgesMap] = await Promise.all([
      env.DB.prepare(
        `SELECT u.*, au.role AS admin_role, au.custom_badge, au.custom_badge_label
         FROM users u
         LEFT JOIN admin_users au ON au.user_id = u.id
         WHERE u.id IN (${placeholders})`
      )
        .bind(...peerIds)
        .all(),
      env.DB.prepare(
        `SELECT f1.friend_id FROM friends f1 WHERE f1.user_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f1.friend_id AND f2.friend_id = f1.user_id)`
      )
        .bind(currentUser.id)
        .all(),
      env.DB.prepare(`SELECT following_id FROM user_follows WHERE follower_id = ?`)
        .bind(currentUser.id)
        .all(),
      loadUserBadgesMap(env.DB, peerIds),
    ]);

    const friendIdSet = new Set((friendsRes.results || []).map((r: any) => String(r.friend_id)));
    const followIdSet = new Set((followsRes.results || []).map((r: any) => String(r.following_id)));
    const peerMap = new Map<string, any>();
    for (const p of peersRes.results || []) {
      peerMap.set(String(p.id), p);
    }

    const threads: any[] = [];
    for (const peerId of peerIds) {
      const peerRow = peerMap.get(peerId);
      const bucket = peerBuckets.get(peerId);
      if (!peerRow || !bucket) continue;
      const latestStatus = bucket.latest ? bucket.latest.request_status || 'accepted' : bucket.latestRawStatus;
      if (latestStatus === 'declined' && !bucket.hasAccepted && !bucket.hasPendingIncoming) {
        continue;
      }

      threads.push({
        peer: sanitizePublicAuthor(peerRow, env, nowIso, {
          assignedBadges: badgesMap.get(peerId) || [],
          viewerIsStaff,
        }),
        isFriend: friendIdSet.has(peerId),
        isFollowing: followIdSet.has(peerId),
        requestStatus: bucket.hasPendingIncoming
          ? 'pending'
          : bucket.hasAccepted || !bucket.latest
            ? 'accepted'
            : latestStatus,
        isIncomingRequest: bucket.hasPendingIncoming,
        hasPendingOutgoingRequest: bucket.hasPendingOutgoing && !bucket.hasAccepted,
        unreadCount: bucket.unreadCount,
        retentionMode: bucket.retentionMode,
        latestMessage: bucket.latest ? mapDirectMessageRow(bucket.latest) : null,
      });
    }

    return json({ ok: true, threads });
  }

  const dmThreadSubMatch = path.match(/^\/api\/messages\/thread\/([^/]+)\/(clear|retention|ack-view)$/);
  if (dmThreadSubMatch) {
    const rawUsername = safeDecodeUriComponent(dmThreadSubMatch[1]);
    const subAction = dmThreadSubMatch[2];
    const cleanHandle = rawUsername ? rawUsername.trim().replace(/^@/, '').toLowerCase() : '';
    if (!cleanHandle) return json({ ok: false, error: 'Invalid username.' }, 400);

    const peerRow = await env.DB.prepare(`SELECT id, username FROM users WHERE LOWER(username) = ? LIMIT 1`)
      .bind(cleanHandle)
      .first();
    if (!peerRow) return json({ ok: false, error: `User "@${cleanHandle}" not found.` }, 404);

    const convKey = makeConversationKey(currentUser.id, String(peerRow.id));
    const actionNow = getNowIso(env);
    const userPrefs = stripInternalPreferences(readRawPreferences(currentUser));
    const existingState = await env.DB.prepare(
      `SELECT * FROM dm_thread_states WHERE user_id = ? AND peer_id = ? LIMIT 1`
    )
      .bind(currentUser.id, peerRow.id)
      .first();
    const currentRetention = resolveEffectiveDmRetention(existingState, userPrefs);

    if (subAction === 'clear' && method === 'POST') {
      await Promise.all([
        env.DB.prepare(
          `INSERT INTO dm_thread_states (user_id, peer_id, cleared_before_at, deleted_at, retention_mode, last_viewed_at, updated_at)
           VALUES (?, ?, ?, NULL, ?, ?, ?)
           ON CONFLICT(user_id, peer_id) DO UPDATE SET cleared_before_at = excluded.cleared_before_at, deleted_at = NULL, updated_at = excluded.updated_at`
        )
          .bind(currentUser.id, peerRow.id, actionNow, currentRetention, existingState?.last_viewed_at || null, actionNow)
          .run(),
        env.DB.prepare(
          `UPDATE direct_messages SET read_at = COALESCE(read_at, ?) WHERE conversation_key = ? AND recipient_id = ? AND request_status = 'accepted' AND read_at IS NULL`
        )
          .bind(actionNow, convKey, currentUser.id)
          .run(),
      ]);
      return json({ ok: true, clearedBeforeAt: actionNow, retentionMode: currentRetention });
    }

    if (subAction === 'retention' && (method === 'PATCH' || method === 'PUT')) {
      const body = await parseJson(request);
      const requestedMode = String(body?.retentionMode || '').trim();
      if (!DM_RETENTION_MODES.has(requestedMode)) {
        return json({ ok: false, error: 'Retention mode must be "never", "24h", or "after_viewing".' }, 400);
      }
      await env.DB.prepare(
        `INSERT INTO dm_thread_states (user_id, peer_id, cleared_before_at, deleted_at, retention_mode, last_viewed_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, peer_id) DO UPDATE SET retention_mode = excluded.retention_mode, updated_at = excluded.updated_at`
      )
        .bind(
          currentUser.id,
          peerRow.id,
          existingState?.cleared_before_at || null,
          existingState?.deleted_at || null,
          requestedMode,
          existingState?.last_viewed_at || null,
          actionNow
        )
        .run();
      return json({ ok: true, retentionMode: requestedMode });
    }

    if (subAction === 'ack-view' && method === 'POST') {
      if (currentRetention !== 'after_viewing') {
        return json({ ok: true, cleared: false, retentionMode: currentRetention });
      }
      const latestMsg = await env.DB.prepare(
        `SELECT MAX(created_at) AS max_ts FROM direct_messages WHERE conversation_key = ? AND deleted_at IS NULL`
      )
        .bind(convKey)
        .first();
      const cutoff = latestMsg?.max_ts ? String(latestMsg.max_ts) : actionNow;
      await Promise.all([
        env.DB.prepare(
          `INSERT INTO dm_thread_states (user_id, peer_id, cleared_before_at, deleted_at, retention_mode, last_viewed_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id, peer_id) DO UPDATE SET cleared_before_at = excluded.cleared_before_at, last_viewed_at = excluded.last_viewed_at, updated_at = excluded.updated_at`
        )
          .bind(
            currentUser.id,
            peerRow.id,
            cutoff,
            existingState?.deleted_at || null,
            currentRetention,
            actionNow,
            actionNow
          )
          .run(),
        env.DB.prepare(
          `UPDATE direct_messages SET read_at = COALESCE(read_at, ?) WHERE conversation_key = ? AND recipient_id = ? AND request_status = 'accepted' AND read_at IS NULL`
        )
          .bind(actionNow, convKey, currentUser.id)
          .run(),
      ]);
      return json({ ok: true, cleared: true, clearedBeforeAt: cutoff, retentionMode: currentRetention });
    }
  }

  const dmThreadMatch = path.match(/^\/api\/messages\/thread\/([^/]+)$/);
  if (dmThreadMatch && method === 'DELETE') {
    const rawUsername = safeDecodeUriComponent(dmThreadMatch[1]);
    const cleanHandle = rawUsername ? rawUsername.trim().replace(/^@/, '').toLowerCase() : '';
    if (!cleanHandle) return json({ ok: false, error: 'Invalid username.' }, 400);

    const peerRow = await env.DB.prepare(`SELECT id FROM users WHERE LOWER(username) = ? LIMIT 1`)
      .bind(cleanHandle)
      .first();
    if (!peerRow) return json({ ok: false, error: `User "@${cleanHandle}" not found.` }, 404);

    const convKey = makeConversationKey(currentUser.id, String(peerRow.id));
    const delNow = getNowIso(env);
    const userPrefs = stripInternalPreferences(readRawPreferences(currentUser));
    const existingState = await env.DB.prepare(
      `SELECT * FROM dm_thread_states WHERE user_id = ? AND peer_id = ? LIMIT 1`
    )
      .bind(currentUser.id, peerRow.id)
      .first();
    const currentRetention = resolveEffectiveDmRetention(existingState, userPrefs);

    await Promise.all([
      env.DB.prepare(
        `INSERT INTO dm_thread_states (user_id, peer_id, cleared_before_at, deleted_at, retention_mode, last_viewed_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, peer_id) DO UPDATE SET cleared_before_at = excluded.cleared_before_at, deleted_at = excluded.deleted_at, updated_at = excluded.updated_at`
      )
        .bind(currentUser.id, peerRow.id, delNow, delNow, currentRetention, existingState?.last_viewed_at || null, delNow)
        .run(),
      env.DB.prepare(
        `UPDATE direct_messages SET read_at = COALESCE(read_at, ?) WHERE conversation_key = ? AND recipient_id = ? AND request_status = 'accepted' AND read_at IS NULL`
      )
        .bind(delNow, convKey, currentUser.id)
        .run(),
    ]);

    return json({ ok: true, deleted: true, deletedAt: delNow });
  }

  if (dmThreadMatch && method === 'GET') {
    const rawUsername = safeDecodeUriComponent(dmThreadMatch[1]);
    const cleanHandle = rawUsername ? rawUsername.trim().replace(/^@/, '').toLowerCase() : '';
    if (!cleanHandle) return json({ ok: false, error: 'Invalid username.' }, 400);

    const peerRow = await env.DB.prepare(
      `SELECT u.*, au.role AS admin_role, au.custom_badge, au.custom_badge_label
       FROM users u LEFT JOIN admin_users au ON au.user_id = u.id
       WHERE LOWER(u.username) = ? LIMIT 1`
    )
      .bind(cleanHandle)
      .first();

    if (!peerRow) return json({ ok: false, error: `User "@${cleanHandle}" not found.` }, 404);

    const convKey = makeConversationKey(currentUser.id, peerRow.id);
    const readNow = getNowIso(env);

    // Mark incoming accepted messages read
    await env.DB.prepare(
      `UPDATE direct_messages SET read_at = ? WHERE conversation_key = ? AND recipient_id = ? AND request_status = 'accepted' AND read_at IS NULL`
    )
      .bind(readNow, convKey, currentUser.id)
      .run();

    const [msgRes, mutualRow, pendingReqRow, followingRow, stateRow, badgesMap] = await Promise.all([
      env.DB.prepare(
        `SELECT * FROM direct_messages WHERE conversation_key = ? AND request_status != 'declined' AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 300`
      )
        .bind(convKey)
        .all(),
      env.DB.prepare(
        `SELECT 1 AS linked FROM friends f1 WHERE f1.user_id = ? AND f1.friend_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f1.friend_id AND f2.friend_id = f1.user_id) LIMIT 1`
      )
        .bind(currentUser.id, peerRow.id)
        .first(),
      env.DB.prepare(
        `SELECT sender_id FROM friend_requests WHERE ((sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)) AND status = 'pending' LIMIT 1`
      )
        .bind(currentUser.id, peerRow.id, peerRow.id, currentUser.id)
        .first(),
      env.DB.prepare(
        `SELECT 1 AS yes FROM user_follows WHERE follower_id = ? AND following_id = ? LIMIT 1`
      )
        .bind(currentUser.id, peerRow.id)
        .first(),
      env.DB.prepare(
        `SELECT * FROM dm_thread_states WHERE user_id = ? AND peer_id = ? LIMIT 1`
      )
        .bind(currentUser.id, peerRow.id)
        .first(),
      loadUserBadgesMap(env.DB, [peerRow.id]),
    ]);

    const userPrefs = stripInternalPreferences(readRawPreferences(currentUser));
    const retentionMode = resolveEffectiveDmRetention(stateRow, userPrefs);
    const visibleAfterIso = computeDmVisibleAfterIso(stateRow, retentionMode, readNow);

    const reactionsByMessage = await loadConversationReactions(env.DB, convKey, currentUser.id);
    const messages = (msgRes.results || [])
      .filter((m: any) => !visibleAfterIso || String(m.created_at) > visibleAfterIso)
      .map((m: any) => mapDirectMessageRow(m, reactionsByMessage.get(String(m.id))));

    const pendingFriendRequest = pendingReqRow
      ? pendingReqRow.sender_id === currentUser.id
        ? 'outgoing'
        : 'incoming'
      : 'none';

    return json({
      ok: true,
      peer: sanitizePublicAuthor(peerRow, env, readNow, {
        assignedBadges: badgesMap.get(peerRow.id) || [],
        viewerIsStaff,
      }),
      isFriend: Boolean(mutualRow),
      isFollowing: Boolean(followingRow),
      pendingFriendRequest,
      retentionMode,
      clearedBeforeAt: visibleAfterIso,
      messages,
    });
  }

  if (path === '/api/messages/send' && method === 'POST') {
    const frozenRes = enforceNotFrozen(currentUser);
    if (frozenRes) return frozenRes;

    const body = await parseJson(request);
    const recipientHandle = String(body?.recipientUsername || '').trim().replace(/^@/, '').toLowerCase();
    if (!recipientHandle) {
      return json({ ok: false, error: 'Recipient username is required.' }, 400);
    }

    const peerRow = await env.DB.prepare(`SELECT * FROM users WHERE LOWER(username) = ? LIMIT 1`)
      .bind(recipientHandle)
      .first();
    if (!peerRow) {
      return json({ ok: false, error: `User "@${recipientHandle}" was not found.` }, 404);
    }
    if (peerRow.id === currentUser.id) {
      return json({ ok: false, error: 'You cannot send a direct message to yourself.' }, 400);
    }
    if (peerRow.suspended_at) {
      return json({ ok: false, code: 'ACCOUNT_SUSPENDED', error: 'This account is suspended.' }, 403);
    }

    const rawSharedProfileIds: string[] = Array.isArray(body?.sharedProfileIds)
      ? Array.from(
          new Set<string>(
            body.sharedProfileIds.map((x: any) => String(x || '').trim()).filter(Boolean)
          )
        )
      : [];
    for (const sharedUid of rawSharedProfileIds) {
      if (sharedUid === currentUser.id) {
        return json(
          {
            ok: false,
            code: 'SELF_SHARE_NOT_ALLOWED',
            error: 'You cannot share your own profile in direct messages.',
          },
          400
        );
      }
      const mutualShared = await env.DB.prepare(
        `SELECT 1 AS linked FROM friends f1 WHERE f1.user_id = ? AND f1.friend_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f1.friend_id AND f2.friend_id = f1.user_id) LIMIT 1`
      )
        .bind(currentUser.id, sharedUid)
        .first();
      if (!mutualShared) {
        return json(
          {
            ok: false,
            code: 'FRIEND_REQUIRED',
            error: 'You can only share profiles of users you have friended.',
          },
          403
        );
      }
    }

    const iv = typeof body?.iv === 'string' ? body.iv.trim() : '';
    let encJson = '';
    if (typeof body?.encryptedPayloadJson === 'string' && body.encryptedPayloadJson.trim()) {
      encJson = body.encryptedPayloadJson.trim();
    } else if (body?.encryptedPayload && typeof body.encryptedPayload === 'object') {
      encJson = JSON.stringify(body.encryptedPayload);
    }
    let parsedEncCheck: any = null;
    try {
      parsedEncCheck = encJson ? JSON.parse(encJson) : null;
    } catch {
      parsedEncCheck = null;
    }

    const rawSenderJwk = body?.senderPubJwk;
    const rawRecipientJwk = body?.recipientPubJwk ?? peerRow.e2ee_public_key_json;

    if (
      !iv ||
      !parsedEncCheck ||
      (!parsedEncCheck.ciphertextB64 && !parsedEncCheck.ciphertext) ||
      !rawSenderJwk
    ) {
      return json({ ok: false, error: 'End-to-end encrypted payload, IV, and sender public key are required.' }, 400);
    }

    if (encJson.length > DM_ENCRYPTED_PAYLOAD_MAX_CHARS) {
      return json(
        {
          ok: false,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'This message and its attachments are too large to send. Remove some attachments or use smaller files.',
        },
        413
      );
    }

    const senderJwkStr = typeof rawSenderJwk === 'string' ? rawSenderJwk : JSON.stringify(rawSenderJwk);
    const recipientJwkStr = rawRecipientJwk
      ? typeof rawRecipientJwk === 'string'
        ? rawRecipientJwk
        : JSON.stringify(rawRecipientJwk)
      : null;

    const convKey = makeConversationKey(currentUser.id, peerRow.id);
    const [mutualRow, priorAcceptedRow] = await Promise.all([
      env.DB.prepare(
        `SELECT 1 AS linked FROM friends f1 WHERE f1.user_id = ? AND f1.friend_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f1.friend_id AND f2.friend_id = f1.user_id) LIMIT 1`
      )
        .bind(currentUser.id, peerRow.id)
        .first(),
      env.DB.prepare(
        `SELECT id FROM direct_messages WHERE conversation_key = ? AND request_status = 'accepted' LIMIT 1`
      )
        .bind(convKey)
        .first(),
    ]);

    const isFriend = Boolean(mutualRow);
    const canGoStraightThrough = isFriend || Boolean(priorAcceptedRow);
    const isRequest = canGoStraightThrough ? 0 : 1;
    const requestStatus = canGoStraightThrough ? 'accepted' : 'pending';

    const dmId = `dm_${crypto.randomUUID()}`;
    const dmNow = getNowIso(env);

    await env.DB.prepare(
      `INSERT INTO direct_messages (id, conversation_key, sender_id, recipient_id, is_request, request_status, encrypted_payload_json, sender_pub_jwk, recipient_pub_jwk, iv, created_at, read_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
    )
      .bind(
        dmId,
        convKey,
        currentUser.id,
        peerRow.id,
        isRequest,
        requestStatus,
        encJson,
        senderJwkStr,
        recipientJwkStr,
        iv,
        dmNow
      )
      .run();

    try {
      await env.DB.prepare(
        `UPDATE dm_thread_states SET deleted_at = NULL, updated_at = ? WHERE user_id = ? AND peer_id = ? AND deleted_at IS NOT NULL`
      )
        .bind(dmNow, currentUser.id, peerRow.id)
        .run();
    } catch {
      // Safe fallback
    }

    await dispatchCommunityNotificationEmail(env, request, {
      toEmail: peerRow.email,
      recipientName: peerRow.display_name || peerRow.username,
      kind: isRequest ? 'message_request' : 'new_message',
      actorDisplayName: currentUser.display_name || currentUser.username,
      targetPath: '/messages',
    });

    if (currentUser.watchlisted_at) {
      await recordWatchlistedActivity(
        env.DB,
        currentUser,
        {
          action: isRequest ? 'watchlist.dm_request' : 'watchlist.dm_sent',
          notificationKind: 'watchlist_dm',
          targetType: 'direct_message',
          targetId: dmId,
          summary: `Watchlisted user @${currentUser.username} sent an encrypted ${isRequest ? 'message request' : 'direct message'} to @${peerRow.username}`,
          details: { recipientUsername: peerRow.username, isRequest: Boolean(isRequest) },
        },
        dmNow
      );
    }

    return json(
      {
        ok: true,
        isFriend,
        isRequest: Boolean(isRequest),
        requestStatus,
        recipientDisplayName: peerRow.display_name || peerRow.username,
        message: mapDirectMessageRow({
          id: dmId,
          conversation_key: convKey,
          sender_id: currentUser.id,
          recipient_id: peerRow.id,
          is_request: isRequest,
          request_status: requestStatus,
          encrypted_payload_json: encJson,
          sender_pub_jwk: senderJwkStr,
          recipient_pub_jwk: recipientJwkStr,
          iv,
          created_at: dmNow,
          read_at: null,
          edited_at: null,
          deleted_at: null,
        }),
      },
      201
    );
  }

  // Emoji reactions on a direct message: PUT adds (idempotent), DELETE removes.
  // Only the two participants of the conversation may react.
  const dmReactionMatch = path.match(/^\/api\/messages\/(dm_[^/]+)\/reactions$/);
  if (dmReactionMatch && (method === 'PUT' || method === 'POST' || method === 'DELETE')) {
    const messageId = safeDecodeUriComponent(dmReactionMatch[1]);
    if (!messageId) return json({ ok: false, error: 'Invalid message identifier.' }, 400);

    const body = method === 'DELETE' ? null : await parseJson(request);
    const emoji = String(
      (method === 'DELETE' ? url.searchParams.get('emoji') : body?.emoji) || ''
    ).trim();
    if (!isValidReactionEmoji(emoji)) {
      return json({ ok: false, error: 'Choose a single emoji to react with.' }, 400);
    }

    const msgRow = await env.DB.prepare(
      `SELECT id, sender_id, recipient_id, conversation_key, request_status, deleted_at FROM direct_messages WHERE id = ? LIMIT 1`
    )
      .bind(messageId)
      .first();
    if (
      !msgRow ||
      msgRow.deleted_at ||
      (msgRow.sender_id !== currentUser.id && msgRow.recipient_id !== currentUser.id)
    ) {
      // Same response whether the message is missing or belongs to someone else.
      return json({ ok: false, error: 'Direct message not found.' }, 404);
    }
    if (msgRow.request_status === 'declined') {
      return json({ ok: false, error: 'You cannot react to a declined message request.' }, 403);
    }

    const reactNow = getNowIso(env);
    if (method === 'DELETE') {
      await env.DB.prepare(`DELETE FROM dm_reactions WHERE message_id = ? AND user_id = ? AND emoji = ?`)
        .bind(messageId, currentUser.id, emoji)
        .run();
    } else {
      const frozenRes = enforceNotFrozen(currentUser);
      if (frozenRes) return frozenRes;
      const mineRow = await env.DB.prepare(
        `SELECT COUNT(*) AS cnt FROM dm_reactions WHERE message_id = ? AND user_id = ?`
      )
        .bind(messageId, currentUser.id)
        .first();
      const already = await env.DB.prepare(
        `SELECT 1 AS yes FROM dm_reactions WHERE message_id = ? AND user_id = ? AND emoji = ? LIMIT 1`
      )
        .bind(messageId, currentUser.id, emoji)
        .first();
      if (!already && Number(mineRow?.cnt || 0) >= MAX_REACTIONS_PER_USER_PER_MESSAGE) {
        return json(
          { ok: false, error: `You can add up to ${MAX_REACTIONS_PER_USER_PER_MESSAGE} reactions to one message.` },
          400
        );
      }
      // INSERT OR IGNORE keeps double-clicks / retries from creating duplicate reactions.
      await env.DB.prepare(
        `INSERT OR IGNORE INTO dm_reactions (message_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?)`
      )
        .bind(messageId, currentUser.id, emoji, reactNow)
        .run();
    }

    const rowsRes = await env.DB.prepare(
      `SELECT message_id, user_id, emoji, created_at FROM dm_reactions WHERE message_id = ? ORDER BY created_at ASC`
    )
      .bind(messageId)
      .all();
    const summary = summarizeReactions(rowsRes?.results || [], currentUser.id).get(messageId) || [];
    return json({ ok: true, messageId, reactions: summary });
  }

  const dmItemMatch = path.match(/^\/api\/messages\/(?!keys$|threads$|send$|recipient\/|thread\/|requests\/)([^/]+)$/);
  if (dmItemMatch && (method === 'PATCH' || method === 'PUT' || method === 'DELETE')) {
    const messageId = safeDecodeUriComponent(dmItemMatch[1]);
    if (!messageId) return json({ ok: false, error: 'Invalid message identifier.' }, 400);

    const existing = await env.DB.prepare(`SELECT * FROM direct_messages WHERE id = ? LIMIT 1`)
      .bind(messageId)
      .first();
    if (!existing || existing.deleted_at) {
      return json({ ok: false, error: 'Direct message not found.' }, 404);
    }
    if (existing.sender_id !== currentUser.id) {
      return json(
        { ok: false, code: 'FORBIDDEN', error: 'You can only edit or delete messages you sent.' },
        403
      );
    }

    const actionNow = getNowIso(env);
    const createdMs = Date.parse(String(existing.created_at || ''));
    const nowMs = Date.parse(actionNow) || Date.now();
    if (!Number.isFinite(createdMs) || nowMs - createdMs > DM_EDIT_WINDOW_MS) {
      return json(
        {
          ok: false,
          code: method === 'DELETE' ? 'DELETE_WINDOW_EXPIRED' : 'EDIT_WINDOW_EXPIRED',
          error:
            method === 'DELETE'
              ? 'Messages can only be deleted within 15 minutes of sending.'
              : 'Messages can only be edited within 15 minutes of sending.',
        },
        403
      );
    }

    if (method === 'DELETE') {
      await env.DB.prepare(`DELETE FROM direct_messages WHERE id = ? AND sender_id = ?`)
        .bind(messageId, currentUser.id)
        .run();
      try {
        await env.DB.prepare(`DELETE FROM dm_reactions WHERE message_id = ?`).bind(messageId).run();
      } catch {
        // Reactions table may not exist yet on un-migrated databases
      }
      return json({ ok: true, deleted: true, id: messageId });
    }

    const frozenRes = enforceNotFrozen(currentUser);
    if (frozenRes) return frozenRes;

    const body = await parseJson(request);
    const iv = typeof body?.iv === 'string' ? body.iv.trim() : '';
    let encJson = '';
    if (typeof body?.encryptedPayloadJson === 'string' && body.encryptedPayloadJson.trim()) {
      encJson = body.encryptedPayloadJson.trim();
    } else if (body?.encryptedPayload && typeof body.encryptedPayload === 'object') {
      encJson = JSON.stringify(body.encryptedPayload);
    }
    let parsedEncCheck: any = null;
    try {
      parsedEncCheck = encJson ? JSON.parse(encJson) : null;
    } catch {
      parsedEncCheck = null;
    }

    const rawSenderJwk = body?.senderPubJwk;
    const rawRecipientJwk = body?.recipientPubJwk ?? existing.recipient_pub_jwk;
    if (
      !iv ||
      !parsedEncCheck ||
      (!parsedEncCheck.ciphertextB64 && !parsedEncCheck.ciphertext) ||
      !rawSenderJwk
    ) {
      return json({ ok: false, error: 'Updated encrypted payload, IV, and sender public key are required.' }, 400);
    }
    if (encJson.length > DM_ENCRYPTED_PAYLOAD_MAX_CHARS) {
      return json(
        {
          ok: false,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'This message and its attachments are too large to send. Remove some attachments or use smaller files.',
        },
        413
      );
    }

    const rawSharedProfileIds: string[] = Array.isArray(body?.sharedProfileIds)
      ? Array.from(
          new Set<string>(
            body.sharedProfileIds.map((x: any) => String(x || '').trim()).filter(Boolean)
          )
        )
      : [];
    for (const sharedUid of rawSharedProfileIds) {
      if (sharedUid === currentUser.id) {
        return json(
          { ok: false, code: 'SELF_SHARE_NOT_ALLOWED', error: 'You cannot share your own profile.' },
          400
        );
      }
      const mutualShared = await env.DB.prepare(
        `SELECT 1 AS linked FROM friends f1 WHERE f1.user_id = ? AND f1.friend_id = ? AND EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f1.friend_id AND f2.friend_id = f1.user_id) LIMIT 1`
      )
        .bind(currentUser.id, sharedUid)
        .first();
      if (!mutualShared) {
        return json(
          { ok: false, code: 'FRIEND_REQUIRED', error: 'You can only share profiles of accepted friends.' },
          403
        );
      }
    }

    const senderJwkStr = typeof rawSenderJwk === 'string' ? rawSenderJwk : JSON.stringify(rawSenderJwk);
    const recipientJwkStr = rawRecipientJwk
      ? typeof rawRecipientJwk === 'string'
        ? rawRecipientJwk
        : JSON.stringify(rawRecipientJwk)
      : null;

    await env.DB.prepare(
      `UPDATE direct_messages SET encrypted_payload_json = ?, sender_pub_jwk = ?, recipient_pub_jwk = ?, iv = ?, edited_at = ? WHERE id = ? AND sender_id = ?`
    )
      .bind(encJson, senderJwkStr, recipientJwkStr, iv, actionNow, messageId, currentUser.id)
      .run();

    const updated = await env.DB.prepare(`SELECT * FROM direct_messages WHERE id = ? LIMIT 1`)
      .bind(messageId)
      .first();
    return json({ ok: true, message: mapDirectMessageRow(updated) });
  }

  const dmRequestActionMatch = path.match(/^\/api\/messages\/requests\/([^/]+)\/(accept|decline)$/);
  if (dmRequestActionMatch && method === 'POST') {
    const peerId = safeDecodeUriComponent(dmRequestActionMatch[1]);
    const decision = dmRequestActionMatch[2];
    if (!peerId) return json({ ok: false, error: 'Invalid peer id.' }, 400);

    const convKey = makeConversationKey(currentUser.id, peerId);
    const nextStatus = decision === 'accept' ? 'accepted' : 'declined';
    const actNow = getNowIso(env);

    if (decision === 'accept') {
      await env.DB.prepare(
        `UPDATE direct_messages SET request_status = 'accepted', read_at = COALESCE(read_at, ?) WHERE conversation_key = ? AND sender_id = ? AND recipient_id = ? AND request_status = 'pending'`
      )
        .bind(actNow, convKey, peerId, currentUser.id)
        .run();
    } else {
      await env.DB.prepare(
        `UPDATE direct_messages SET request_status = 'declined' WHERE conversation_key = ? AND sender_id = ? AND recipient_id = ? AND request_status = 'pending'`
      )
        .bind(convKey, peerId, currentUser.id)
        .run();
    }

    return json({ ok: true, status: nextStatus, peerId });
  }

  if (path.startsWith('/api/posts/') && method === 'DELETE') {
    const postId = decodeURIComponent(path.slice('/api/posts/'.length));
    const ownedPost = await env.DB.prepare(`SELECT id FROM posts WHERE id = ? AND author_id = ? LIMIT 1`)
      .bind(postId, currentUser.id)
      .first();
    if (ownedPost) {
      await env.DB.prepare(
        `DELETE FROM comment_likes WHERE comment_id IN (SELECT id FROM post_comments WHERE post_id = ?)`
      )
        .bind(postId)
        .run();
      await Promise.all([
        env.DB.prepare(`DELETE FROM post_comments WHERE post_id = ?`).bind(postId).run(),
        env.DB.prepare(`DELETE FROM post_likes WHERE post_id = ?`).bind(postId).run(),
        env.DB.prepare(`DELETE FROM post_saves WHERE post_id = ?`).bind(postId).run(),
        env.DB.prepare(`DELETE FROM posts WHERE id = ? AND author_id = ?`).bind(postId, currentUser.id).run(),
      ]);
    }
    return json({ ok: true });
  }

  return json({ ok: false, error: 'API route not found.' }, 404);
}
