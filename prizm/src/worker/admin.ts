/**
 * Prizm Protected Admin Engine & Administrator Tools API
 * Server-enforced, D1-backed administration and moderation operations.
 */

import type {
  AdminAccessSummary,
  AdminAuditLogRecord,
  AdminPermissionKey,
  AdminPermissionsMap,
  AdminRole,
  AnnouncementLayout,
  AnnouncementRecord,
  AnnouncementStyleConfig,
  CustomBadgeId,
  Env,
  RouteId,
  SiteControlsState,
} from '../types/prizm.ts';
import {
  syncPermanentOwnerAdminRow,
} from './schema.ts';
import {
  makeSupportSessionCookieHeader,
  randomHex,
  sha256Hex,
} from './auth.ts';
import {
  SUPPORT_TAKEOVER_REQUEST_TTL_MS,
  readSupportTakeover,
  toPublicSupportSessionInfo,
  writeSupportTakeover,
} from './supportTakeover.ts';
import type { SupportTakeoverRecord } from './supportTakeover.ts';
import { avatarUrlFor } from './avatarUrls.ts';
import {
  buildDatabaseExport,
  getLiveSheetStatus,
  redactTableRow,
  revokeLiveSheetToken,
  rotateLiveSheetToken,
} from './dataExport.ts';
import {
  ADMIN_PERMISSION_KEYS,
  DEFAULT_ADMIN_USERNAME,
  PERMANENT_OWNER_USERNAME,
  BADGE_LIMIT_ADMIN,
  BADGE_LIMIT_OWNER,
  getMaxAssignedBadgesForUser,
  PLAN_CATALOG,
  getDefaultAdminPermissions,
  isPermanentOwnerUsername,
  normalizeCustomBadge,
  resolveUserIdentitySummary,
} from '../utils/plans.ts';
import {
  resolveExistingMentionHandles,
} from './moderationHelpers.ts';
import {
  extractMentionHandles,
} from '../utils/mentions.ts';
import {
  COLOR_CATALOG,
} from '../data/colorCatalog.ts';
import {
  DAILY_COOLDOWN_DAYS,
  generateUniquePaletteTitle,
  getEligibleDailyCatalog,
  pickUniformRandomColor,
  pickUniformRandomPalette,
  subtractDaysIso,
} from '../utils/dailyColor.ts';
import { normalizeHex } from '../utils/colorMath.ts';
import { resolveLocalDayUtcRange } from '../utils/auditLogDates.ts';
import {
  isPresetBadgeId,
  resolveEligiblePresetBadgeId,
} from '../utils/badgeIcons.ts';
import {
  compactBadgeRanks,
  ensurePresetBadgesSeeded,
  extractAndPersistFlaggedUsernameKeywords,
  loadUserBadgesMap,
  markPresetBadgeDeleted,
  sanitizeBadgeSvg,
  syncStaffPresetBadges,
  syncUserPresetBadge,
  updatePresetBadgeOptOuts,
} from './moderationHelpers.ts';

const json = (data: any, status: number = 200, extraHeaders: Record<string, string> = {}): Response =>
  Response.json(data, { status, headers: extraHeaders });

async function parseJsonBody(request: Request): Promise<any> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function parsePermissionsJson(rawJson: unknown, fallbackRole: AdminRole): AdminPermissionsMap {
  const defaultPerms = getDefaultAdminPermissions(fallbackRole);
  let parsedPerms: Record<string, any> = {};
  try {
    parsedPerms = JSON.parse(typeof rawJson === 'string' ? rawJson : '{}');
  } catch {
    parsedPerms = {};
  }

  const permissions: AdminPermissionsMap = { ...defaultPerms };
  for (const key of ADMIN_PERMISSION_KEYS) {
    if (typeof parsedPerms?.[key] === 'boolean') {
      permissions[key] = parsedPerms[key];
    }
  }
  return permissions;
}

/** Owner and Co-Owner both hold full owner rights in Administrator Tools. */
function hasOwnerRights(access: AdminAccessSummary | null | undefined): boolean {
  return access?.role === 'owner' || access?.role === 'co_owner';
}

/** Owner, Co-Owner, and Admin roles (strictly excludes Moderators). */
function isOwnerOrAdmin(access: AdminAccessSummary | null | undefined): boolean {
  return access?.role === 'owner' || access?.role === 'co_owner' || access?.role === 'admin';
}

function readAdminUserPrefs(userRow: any): Record<string, any> {
  try {
    return JSON.parse(userRow?.preferences_json || '{}') || {};
  } catch {
    return {};
  }
}

function isValidAdminEmail(email: string): boolean {
  const cleaned = String(email || '').trim().toLowerCase();
  if (!cleaned || cleaned.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned);
}

function maskAdminEmail(email: string): string {
  const cleaned = String(email || '').trim().toLowerCase();
  const at = cleaned.indexOf('@');
  if (at <= 0) return '***';
  const local = cleaned.slice(0, at);
  const domain = cleaned.slice(at + 1);
  return `${local.slice(0, 1)}***@${domain}`;
}

function generateSixDigitAdminOtp(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(buf[0] % 1000000).padStart(6, '0');
}

function buildAdminStepUpEmailContent(username: string, otp: string) {
  const subject = `Prizm Administrator Verification Code: ${otp}`;
  const textContent = [
    `Hello @${username},`,
    '',
    `Your 6-digit Prizm administrator identity verification code is: ${otp}`,
    '',
    'This code expires in 10 minutes and can be used once to authorize a sensitive administrator action (such as forcing a password reset or opening an audited support session).',
    '',
    'If you did not request this code, revoke your sessions and change your password immediately.',
  ].join('\n');
  const htmlContent = `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0f172a;color:#f8fafc;">
    <p style="margin:0 0 8px;font-size:12px;color:#94a3b8;">Prizm Administrator Security</p>
    <h1 style="margin:0 0 12px;font-size:20px;color:#ffffff;">Verify your administrator identity</h1>
    <p style="margin:0 0 16px;font-size:14px;color:#cbd5e1;">Use this single-use 6-digit code to authorize your administrator action for <strong>@${username}</strong>:</p>
    <div style="padding:16px;text-align:center;font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;background:#1e293b;color:#ffffff;">${otp}</div>
    <p style="margin:16px 0 0;font-size:12px;color:#94a3b8;">This code expires in 10 minutes. If you did not request it, secure your account immediately.</p>
  </div>`;
  return { subject, textContent, htmlContent };
}

/**
 * Guard elevated Owner/Admin-only user actions (Force Password Reset, Active-Session Support View).
 * Moderators are strictly blocked. Nobody can target Owner.
 * When allowPeerAdmin is true (session takeover), Admins can take over other Admins.
 */
async function guardElevatedAdminTarget(
  db: any,
  currentUser: any,
  currentAccess: AdminAccessSummary,
  targetUser: any,
  actionVerb: string,
  checkPerm: (key: AdminPermissionKey) => boolean,
  allowPeerAdmin: boolean = false
): Promise<Response | null> {
  if (!isOwnerOrAdmin(currentAccess)) {
    return json(
      { ok: false, code: 'FORBIDDEN', error: 'Only Owner and Admin roles can perform this action.' },
      403
    );
  }
  if (!hasOwnerRights(currentAccess) && !checkPerm('moderate_users')) {
    return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderate_users permission.' }, 403);
  }
  if (targetUser.id === currentUser.id) {
    return json({ ok: false, error: `You cannot ${actionVerb} your own account.` }, 400);
  }
  if (isPermanentOwnerUsername(targetUser.username) || targetUser.plan_tier === 'owner') {
    return json({ ok: false, error: `Owner accounts cannot be targeted for ${actionVerb}.` }, 403);
  }
  const targetAdminRow = await db
    .prepare(`SELECT role FROM admin_users WHERE user_id = ? LIMIT 1`)
    .bind(targetUser.id)
    .first();
  if (targetAdminRow?.role === 'owner') {
    return json({ ok: false, error: `Owner accounts cannot be targeted for ${actionVerb}.` }, 403);
  }
  if (targetAdminRow?.role === 'co_owner' && !isTrueOwner(currentAccess)) {
    return json({ ok: false, error: `Only the Owner can target a Co-Owner for ${actionVerb}.` }, 403);
  }
  if (targetAdminRow?.role === 'admin' && !allowPeerAdmin && !hasOwnerRights(currentAccess)) {
    return json({ ok: false, error: `Only Owner or Co-Owner can target another Admin for ${actionVerb}.` }, 403);
  }
  return null;
}

async function verifyAndConsumeAdminStepUpCode(
  env: Env,
  currentUser: any,
  rawCode: unknown,
  nowIso: string
): Promise<{ ok: true; adminPrefs: Record<string, any> } | { ok: false; response: Response }> {
  const code = String(rawCode || '').trim();
  if (!/^\d{6}$/.test(code)) {
    return {
      ok: false,
      response: json(
        {
          ok: false,
          code: 'STEP_UP_REQUIRED',
          error: 'Enter the 6-digit email verification code to authorize this action.',
        },
        400
      ),
    };
  }

  const freshAdminRow = await env.DB.prepare(`SELECT preferences_json FROM users WHERE id = ? LIMIT 1`)
    .bind(currentUser.id)
    .first();
  const adminPrefs = readAdminUserPrefs(freshAdminRow || currentUser);
  const stepUp = adminPrefs._adminStepUp;
  if (!stepUp || !stepUp.codeHash || !stepUp.expiresAt) {
    return {
      ok: false,
      response: json(
        {
          ok: false,
          code: 'STEP_UP_REQUIRED',
          error: 'Request a 6-digit email verification code first.',
        },
        400
      ),
    };
  }

  const nowMs = Date.parse(nowIso) || Date.now();
  if (nowMs > Date.parse(stepUp.expiresAt)) {
    stepUp.codeHash = null;
    stepUp.expiresAt = null;
    adminPrefs._adminStepUp = stepUp;
    await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
      .bind(JSON.stringify(adminPrefs), currentUser.id)
      .run();
    return {
      ok: false,
      response: json(
        {
          ok: false,
          code: 'STEP_UP_EXPIRED',
          error: 'Verification code has expired. Please request a new code.',
        },
        400
      ),
    };
  }

  const candidateHash = await sha256Hex(`admin-stepup:${currentUser.id}:${code}${env.SESSION_SECRET || ''}`);
  if (candidateHash !== stepUp.codeHash) {
    const attempts = Number(stepUp.attempts || 0) + 1;
    stepUp.attempts = attempts;
    if (attempts >= 5) {
      stepUp.codeHash = null;
      stepUp.expiresAt = null;
      adminPrefs._adminStepUp = stepUp;
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(adminPrefs), currentUser.id)
        .run();
      return {
        ok: false,
        response: json(
          {
            ok: false,
            code: 'TOO_MANY_ATTEMPTS',
            error: 'Too many incorrect verification attempts. Request a new code.',
          },
          429
        ),
      };
    }
    adminPrefs._adminStepUp = stepUp;
    await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
      .bind(JSON.stringify(adminPrefs), currentUser.id)
      .run();
    const remaining = 5 - attempts;
    return {
      ok: false,
      response: json(
        {
          ok: false,
          code: 'STEP_UP_INVALID',
          error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        },
        400
      ),
    };
  }

  // Single-use code: consume immediately
  delete adminPrefs._adminStepUp;
  await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
    .bind(JSON.stringify(adminPrefs), currentUser.id)
    .run();

  return { ok: true, adminPrefs };
}

/** Only the Owner (not a Co-Owner) can appoint, change, moderate, or remove Co-Owners. */
function isTrueOwner(access: AdminAccessSummary | null | undefined): boolean {
  return access?.role === 'owner';
}

function buildAdminAccessFromRow(row: any, isPermanentOwner: boolean = false): AdminAccessSummary | null {
  if (isPermanentOwner) {
    return {
      role: 'owner',
      permissions: getDefaultAdminPermissions('owner'),
      isPermanentOwner: true,
      customBadge: null,
      customBadgeLabel: null,
    };
  }

  const role: AdminRole | null =
    row?.role === 'owner' ||
    row?.role === 'co_owner' ||
    row?.role === 'admin' ||
    row?.role === 'moderator'
      ? row.role
      : null;

  if (!role) {
    return null;
  }

  const permissions = parsePermissionsJson(row?.permissions_json, role);
  const { customBadge, customBadgeLabel } = normalizeCustomBadge(
    row?.custom_badge,
    row?.custom_badge_label
  );

  return {
    role,
    permissions,
    isPermanentOwner: false,
    customBadge,
    customBadgeLabel,
  };
}

/**
 * Return resolved administrative access summary for a user, or null if unprivileged.
 * Automatically synchronizes permanent owner admin row.
 */
export async function getAdminAccessForUser(
  db: any,
  userRow: any,
  nowIso: string = new Date().toISOString()
): Promise<AdminAccessSummary | null> {
  if (!userRow || typeof userRow !== 'object') {
    return null;
  }

  if (isPermanentOwnerUsername(userRow.username)) {
    if (db) {
      try {
        await syncPermanentOwnerAdminRow(db, nowIso);
      } catch {
        // Safe ignore
      }
    }
    return {
      role: 'owner',
      permissions: getDefaultAdminPermissions('owner'),
      isPermanentOwner: true,
      customBadge: null,
      customBadgeLabel: null,
    };
  }

  if (!db || typeof db.prepare !== 'function' || !userRow.id) {
    return null;
  }

  const row = await db
    .prepare(`SELECT * FROM admin_users WHERE user_id = ? LIMIT 1`)
    .bind(userRow.id)
    .first();

  if (!row) {
    return null;
  }

  return buildAdminAccessFromRow(row, false);
}

/**
 * Validate and sanitize announcement CTA URLs, rejecting unsafe schemes.
 */
export function sanitizeAnnouncementUrl(rawUrl: unknown): {
  ok: boolean;
  value: string;
  error?: string;
} {
  if (rawUrl === null || rawUrl === undefined || rawUrl === '') {
    return { ok: true, value: '' };
  }
  if (typeof rawUrl !== 'string') {
    return { ok: false, value: '', error: 'URL must be a string' };
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: true, value: '' };
  }
  if (trimmed.startsWith('//')) {
    return { ok: false, value: '', error: 'Protocol-relative URLs are not permitted.' };
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return { ok: true, value: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { ok: true, value: trimmed };
    }
    return { ok: false, value: '', error: 'URL must use http, https, or a relative path.' };
  } catch {
    return { ok: false, value: '', error: 'Invalid URL format.' };
  }
}

// Row redaction lives with the Owner export (dataExport.ts); re-exported for existing callers.
export { redactTableRow };

function mapAnnouncementRow(a: any, env?: Env, nowIso?: string): AnnouncementRecord {
  let colors: string[] = [];
  try {
    colors = JSON.parse(a.colors_json || '[]');
  } catch {
    colors = [];
  }
  let style: AnnouncementStyleConfig = { layout: 'hero_banner' };
  try {
    style = JSON.parse(a.style_json || '{}');
  } catch {
    style = { layout: 'hero_banner' };
  }

  const authorSummary = a.author_id
    ? resolveUserIdentitySummary(
        {
          username: a.author_username || '',
          email: a.author_email || '',
          plan_tier: a.author_plan_tier || 'free',
          premium_expires_at: a.author_premium_expires_at || null,
          author_admin_role: a.author_admin_role || null,
          author_custom_badge: a.author_custom_badge ?? null,
          author_custom_badge_label: a.author_custom_badge_label ?? null,
        },
        env,
        nowIso
      )
    : null;

  return {
    id: a.id,
    title: a.title,
    body: a.body,
    badgeLabel: a.badge_label || '',
    ctaLabel: a.cta_label || '',
    ctaUrl: a.cta_url || '',
    colors,
    style,
    priority: Number(a.priority ?? 100),
    dismissible: Boolean(a.dismissible),
    active: Boolean(a.active),
    startsAt: a.starts_at || null,
    expiresAt: a.expires_at || null,
    createdAt: a.created_at,
    updatedAt: a.updated_at,
    author:
      a.author_id && authorSummary
        ? {
            id: a.author_id,
            username: a.author_username || '',
            displayName: a.author_display_name || '',
            avatarDataUrl: avatarUrlFor(a.author_id, a.author_avatar),
            isOwner: authorSummary.isOwner,
            isCoOwner: authorSummary.isCoOwner,
            isAdmin: authorSummary.isAdmin,
            isModerator: authorSummary.isModerator,
            isPro: authorSummary.isPro,
            badge: authorSummary.badge,
            customBadge: authorSummary.customBadge,
            customBadgeLabel: authorSummary.customBadgeLabel,
            effectivePlanLabel: authorSummary.effectivePlanLabel,
          }
        : null,
  };
}

async function hydrateAnnouncementRecords(
  db: any,
  rawRows: any[],
  env: Env,
  nowIso: string
): Promise<AnnouncementRecord[]> {
  const rows = rawRows || [];
  const authorIds = rows.map((r: any) => String(r?.author_id || '')).filter(Boolean);
  const [badgeMap, resolvedMentions] = await Promise.all([
    loadUserBadgesMap(db, authorIds),
    resolveExistingMentionHandles(
      db,
      rows.map((r: any) => `${r?.title || ''}\n${r?.body || ''}`)
    ),
  ]);
  const resolvedSet = new Set(resolvedMentions);
  return rows.map((row: any) => {
    const mapped = mapAnnouncementRow(row, env, nowIso);
    const localMentions = extractMentionHandles(`${row?.title || ''}\n${row?.body || ''}`).filter(
      (h) => resolvedSet.has(h)
    );
    mapped.mentionedUsernames = localMentions;
    if (mapped.author && row?.author_id) {
      mapped.author.assignedBadges = badgeMap.get(String(row.author_id)) || [];
    }
    return mapped;
  });
}

/**
 * Fetch active public announcements ordered by priority DESC, updated_at DESC.
 */
export async function listActivePublicAnnouncements(
  db: any,
  env: Env,
  nowIso: string
): Promise<AnnouncementRecord[]> {
  if (!db || typeof db.prepare !== 'function') {
    return [];
  }

  const rows = await db
    .prepare(
      `SELECT a.*, u.username AS author_username, u.display_name AS author_display_name, u.avatar_data_url AS author_avatar, u.plan_tier AS author_plan_tier, u.premium_expires_at AS author_premium_expires_at, u.email AS author_email, au.role AS author_admin_role, au.custom_badge AS author_custom_badge, au.custom_badge_label AS author_custom_badge_label FROM announcements a LEFT JOIN users u ON u.id = a.author_id LEFT JOIN admin_users au ON au.user_id = u.id WHERE a.active = 1 AND (a.starts_at IS NULL OR a.starts_at <= ?) AND (a.expires_at IS NULL OR a.expires_at > ?) ORDER BY a.priority DESC, a.updated_at DESC`
    )
    .bind(nowIso, nowIso)
    .all();

  return hydrateAnnouncementRecords(db, rows.results || [], env, nowIso);
}

async function fetchAnnouncementWithAuthorById(db: any, id: string): Promise<any> {
  return db
    .prepare(
      `SELECT a.*, u.username AS author_username, u.display_name AS author_display_name, u.avatar_data_url AS author_avatar, u.plan_tier AS author_plan_tier, u.premium_expires_at AS author_premium_expires_at, u.email AS author_email, au.role AS author_admin_role, au.custom_badge AS author_custom_badge, au.custom_badge_label AS author_custom_badge_label FROM announcements a LEFT JOIN users u ON u.id = a.author_id LEFT JOIN admin_users au ON au.user_id = u.id WHERE a.id = ? LIMIT 1`
    )
    .bind(id)
    .first();
}

/**
 * Append an immutable audit record for administrative actions.
 */
export async function recordAuditLog(
  db: any,
  actor: any,
  action: string,
  targetType: string,
  targetId: string,
  details: Record<string, any> = {},
  nowIso: string
): Promise<void> {
  if (!db || typeof db.prepare !== 'function') return;
  const id = `audit_${crypto.randomUUID()}`;
  const detailsJson = JSON.stringify(details || {});
  try {
    await db
      .prepare(
        `INSERT INTO admin_audit_logs (id, actor_user_id, actor_username, action, target_type, target_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        actor?.id || 'system',
        actor?.username || 'system',
        action,
        targetType,
        targetId,
        detailsJson,
        nowIso
      )
      .run();
  } catch {
    // Non-fatal audit log failure
  }
}

export interface DailyPaletteColorSlot {
  hex: string;
  name: string;
  family?: string;
}

export interface DailyPalettePick {
  id: string;
  title: string;
  colors: DailyPaletteColorSlot[];
  createdAt: string;
  isManualOverride: boolean;
  resetCount: number;
}

export interface DailyPaletteState {
  current: DailyPalettePick;
  history: DailyPalettePick[];
}

function drawFreshDailyPalettePick(
  nowIso: string,
  existingTitles: string[] = [],
  excludeHexes: string[] = [],
  resetCount: number = 0
): DailyPalettePick {
  const picked = pickUniformRandomPalette(COLOR_CATALOG, 5, undefined, excludeHexes);
  const colors: DailyPaletteColorSlot[] = picked.map((c) => ({
    hex: c.hex,
    name: c.name,
    family: c.family,
  }));
  const title = generateUniquePaletteTitle(colors, existingTitles);
  return {
    id: `dp_${crypto.randomUUID()}`,
    title,
    colors,
    createdAt: nowIso,
    isManualOverride: false,
    resetCount,
  };
}

export async function getOrInitDailyPaletteState(
  db: any,
  nowIso: string
): Promise<DailyPaletteState> {
  if (!db || typeof db.prepare !== 'function') {
    const fallback = drawFreshDailyPalettePick(nowIso);
    return { current: fallback, history: [fallback] };
  }

  const row = await db
    .prepare(`SELECT value_json FROM site_settings WHERE key = ? LIMIT 1`)
    .bind('daily_palette_state')
    .first();

  if (row?.value_json) {
    try {
      const parsed = JSON.parse(row.value_json);
      if (
        parsed?.current &&
        Array.isArray(parsed.current.colors) &&
        parsed.current.colors.length === 5 &&
        new Set(parsed.current.colors.map((c: any) => normalizeHex(c?.hex))).size === 5
      ) {
        return {
          current: parsed.current,
          history: Array.isArray(parsed.history) ? parsed.history : [parsed.current],
        };
      }
    } catch {
      // Fall through to re-initialize
    }
  }

  const initialPick = drawFreshDailyPalettePick(nowIso);
  const initialState: DailyPaletteState = {
    current: initialPick,
    history: [initialPick],
  };

  await db
    .prepare(
      `INSERT INTO site_settings (key, value_json, updated_by, updated_at) VALUES (?, ?, NULL, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    )
    .bind('daily_palette_state', JSON.stringify(initialState), nowIso)
    .run();

  return initialState;
}

async function saveDailyPaletteState(
  db: any,
  state: DailyPaletteState,
  actorUserId: string | null,
  nowIso: string
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO site_settings (key, value_json, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
    )
    .bind('daily_palette_state', JSON.stringify(state), actorUserId, nowIso)
    .run();
}

export function escapeCsvCell(cell: any): string {
  if (cell === null || cell === undefined) return '';
  const str = typeof cell === 'object' ? JSON.stringify(cell) : String(cell);
  const neutralized = /^\s*[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

function convertRowsToCsv(rows: Record<string, any>[], columnNames: string[]): string {
  const header = columnNames.map(escapeCsvCell).join(',');
  const lines = rows.map((r) => columnNames.map((col) => escapeCsvCell(r[col])).join(','));
  return [header, ...lines].join('\r\n');
}

/**
 * Fetch daily_color_meta row (id = 1) if available in database.
 */
export async function getDailyColorMeta(db: any): Promise<any> {
  if (!db || typeof db.prepare !== 'function') return null;
  try {
    return await db.prepare(`SELECT * FROM daily_color_meta WHERE id = 1 LIMIT 1`).first();
  } catch {
    return null;
  }
}

export const ALLOWED_CONSTRUCTION_ROUTES: readonly RouteId[] = [
  'home',
  'feed',
  'updates',
  'messages',
  'explorer',
  'harmony',
  'pairing',
  'catalog',
  'cotd',
  'daily-palette',
  'eyedropper',
  'photo-editor',
  'quick-create',
  'palette-maker',
  'saved-palettes',
  'gradients',
  'contrast',
  'design-preview',
  'color-home',
  'design-home',
  'palette-grader',
  'palette-export',
  'css-generator',
  'prizm-ai',
  'profile',
  'settings',
  'developer-portal',
];

const ALLOWED_CONSTRUCTION_ROUTES_SET = new Set<string>(ALLOWED_CONSTRUCTION_ROUTES);

function filterAllowedStudioRoutes(raw: unknown): RouteId[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw.filter(
        (r: unknown): r is RouteId =>
          typeof r === 'string' && r !== 'developer' && ALLOWED_CONSTRUCTION_ROUTES_SET.has(r)
      )
    )
  );
}

export const DEFAULT_FREEZE_TITLE = 'Site Temporarily Frozen';
export const DEFAULT_FREEZE_MESSAGE =
  "Prizm is temporarily down while our team of developers fixes an issue. Check back soon.";

export const DEFAULT_SITE_CONTROLS: SiteControlsState = Object.freeze({
  siteFrozen: false,
  freezeMessage: DEFAULT_FREEZE_MESSAGE,
  underConstructionAll: false,
  underConstructionPages: [] as RouteId[],
  comingSoonPages: [] as RouteId[],
  comingSoonLockAccess: true,
  comingSoonTitle: 'Coming Soon',
  comingSoonMessage: 'This studio page is currently in the works and will launch soon. Check back shortly.',
  comingSoonEta: '',
  constructionTitle: 'Under Construction',
  constructionMessage: 'We are deploying updates to Prizm. Check back shortly.',
  constructionEta: '',
  pageConstructionLockAccess: true,
  pageConstructionTitle: 'Under Construction',
  pageConstructionMessage: 'This page is being worked on and will be back soon. Check back shortly.',
  pageConstructionEta: '',
  freezeTitle: DEFAULT_FREEZE_TITLE,
  freezeEta: '',
  allowAdminBypass: true,
  disableRegistrations: false,
  disablePosting: false,
  disableAiStudio: false,
  updatedAt: null,
  updatedBy: null,
});

/**
 * Fetch and resolve current SiteControlsState safely from site_settings.
 * Never allows 'developer' console route to be set under construction or coming soon.
 */
export async function getSiteControls(db: any): Promise<SiteControlsState> {
  if (!db || typeof db.prepare !== 'function') {
    return { ...DEFAULT_SITE_CONTROLS };
  }

  try {
    const row = await db
      .prepare(`SELECT value_json, updated_by, updated_at FROM site_settings WHERE key = 'site_controls' LIMIT 1`)
      .first();

    if (!row) {
      return { ...DEFAULT_SITE_CONTROLS };
    }

    let parsed: any = {};
    try {
      parsed = JSON.parse(row.value_json || '{}');
    } catch {
      parsed = {};
    }

    const underConstructionPages = filterAllowedStudioRoutes(parsed.underConstructionPages);
    const comingSoonPages = filterAllowedStudioRoutes(parsed.comingSoonPages);

    return {
      siteFrozen: typeof parsed.siteFrozen === 'boolean' ? parsed.siteFrozen : DEFAULT_SITE_CONTROLS.siteFrozen,
      freezeMessage:
        typeof parsed.freezeMessage === 'string' && parsed.freezeMessage.trim()
          ? parsed.freezeMessage.trim()
          : DEFAULT_SITE_CONTROLS.freezeMessage,
      underConstructionAll:
        typeof parsed.underConstructionAll === 'boolean'
          ? parsed.underConstructionAll
          : DEFAULT_SITE_CONTROLS.underConstructionAll,
      underConstructionPages,
      comingSoonPages,
      comingSoonLockAccess:
        typeof parsed.comingSoonLockAccess === 'boolean'
          ? parsed.comingSoonLockAccess
          : DEFAULT_SITE_CONTROLS.comingSoonLockAccess,
      comingSoonTitle:
        typeof parsed.comingSoonTitle === 'string' && parsed.comingSoonTitle.trim()
          ? parsed.comingSoonTitle.trim()
          : DEFAULT_SITE_CONTROLS.comingSoonTitle,
      comingSoonMessage:
        typeof parsed.comingSoonMessage === 'string' && parsed.comingSoonMessage.trim()
          ? parsed.comingSoonMessage.trim()
          : DEFAULT_SITE_CONTROLS.comingSoonMessage,
      comingSoonEta:
        typeof parsed.comingSoonEta === 'string' ? parsed.comingSoonEta.trim() : DEFAULT_SITE_CONTROLS.comingSoonEta,
      constructionTitle:
        typeof parsed.constructionTitle === 'string' && parsed.constructionTitle.trim()
          ? parsed.constructionTitle.trim()
          : DEFAULT_SITE_CONTROLS.constructionTitle,
      constructionMessage:
        typeof parsed.constructionMessage === 'string' && parsed.constructionMessage.trim()
          ? parsed.constructionMessage.trim()
          : DEFAULT_SITE_CONTROLS.constructionMessage,
      constructionEta:
        typeof parsed.constructionEta === 'string' ? parsed.constructionEta.trim() : DEFAULT_SITE_CONTROLS.constructionEta,
      pageConstructionLockAccess:
        typeof parsed.pageConstructionLockAccess === 'boolean'
          ? parsed.pageConstructionLockAccess
          : DEFAULT_SITE_CONTROLS.pageConstructionLockAccess,
      pageConstructionTitle:
        typeof parsed.pageConstructionTitle === 'string' && parsed.pageConstructionTitle.trim()
          ? parsed.pageConstructionTitle.trim().slice(0, 120)
          : DEFAULT_SITE_CONTROLS.pageConstructionTitle,
      pageConstructionMessage:
        typeof parsed.pageConstructionMessage === 'string' && parsed.pageConstructionMessage.trim()
          ? parsed.pageConstructionMessage.trim().slice(0, 1000)
          : DEFAULT_SITE_CONTROLS.pageConstructionMessage,
      pageConstructionEta:
        typeof parsed.pageConstructionEta === 'string'
          ? parsed.pageConstructionEta.trim().slice(0, 60)
          : DEFAULT_SITE_CONTROLS.pageConstructionEta,
      freezeTitle:
        typeof parsed.freezeTitle === 'string' && parsed.freezeTitle.trim()
          ? parsed.freezeTitle.trim().slice(0, 120)
          : DEFAULT_SITE_CONTROLS.freezeTitle,
      freezeEta:
        typeof parsed.freezeEta === 'string' ? parsed.freezeEta.trim().slice(0, 60) : DEFAULT_SITE_CONTROLS.freezeEta,
      allowAdminBypass:
        typeof parsed.allowAdminBypass === 'boolean'
          ? parsed.allowAdminBypass
          : DEFAULT_SITE_CONTROLS.allowAdminBypass,
      disableRegistrations:
        typeof parsed.disableRegistrations === 'boolean'
          ? parsed.disableRegistrations
          : DEFAULT_SITE_CONTROLS.disableRegistrations,
      disablePosting:
        typeof parsed.disablePosting === 'boolean' ? parsed.disablePosting : DEFAULT_SITE_CONTROLS.disablePosting,
      disableAiStudio:
        typeof parsed.disableAiStudio === 'boolean' ? parsed.disableAiStudio : DEFAULT_SITE_CONTROLS.disableAiStudio,
      updatedAt: row.updated_at || null,
      updatedBy: row.updated_by || null,
    };
  } catch {
    return { ...DEFAULT_SITE_CONTROLS };
  }
}

async function guardTargetModeration(
  db: any,
  currentUser: any,
  targetUser: any,
  actionVerb: string,
  checkPerm: (key: AdminPermissionKey) => boolean
): Promise<Response | null> {
  if (targetUser.id === currentUser.id) {
    return json({ ok: false, error: `You cannot ${actionVerb} your own account.` }, 400);
  }
  if (isPermanentOwnerUsername(targetUser.username) || targetUser.plan_tier === 'owner') {
    return json(
      { ok: false, error: `Permanent owner and owner accounts cannot be ${actionVerb}ed.` },
      403
    );
  }
  const adminRow = await db
    .prepare(`SELECT role FROM admin_users WHERE user_id = ? LIMIT 1`)
    .bind(targetUser.id)
    .first();
  if (adminRow?.role === 'owner') {
    return json(
      { ok: false, error: `Permanent owner and owner accounts cannot be ${actionVerb}ed.` },
      403
    );
  }
  if (adminRow?.role === 'co_owner' && !isPermanentOwnerUsername(currentUser?.username)) {
    return json({ ok: false, error: `Only the Owner can ${actionVerb} a Co-Owner.` }, 403);
  }
  if (adminRow && !checkPerm('manage_admins')) {
    return json(
      { ok: false, error: `Moderation of administrators requires manage_admins permission.` },
      403
    );
  }
  return null;
}

async function purgeUserRecords(db: any, targetUserId: string): Promise<void> {
  await db
    .prepare(`DELETE FROM comment_likes WHERE comment_id IN (SELECT id FROM post_comments WHERE post_id IN (SELECT id FROM posts WHERE author_id = ?))`)
    .bind(targetUserId)
    .run();
  await db
    .prepare(`DELETE FROM comment_likes WHERE comment_id IN (SELECT id FROM post_comments WHERE author_id = ?)`)
    .bind(targetUserId)
    .run();
  await db
    .prepare(`DELETE FROM post_comments WHERE post_id IN (SELECT id FROM posts WHERE author_id = ?)`)
    .bind(targetUserId)
    .run();
  await db.prepare(`DELETE FROM post_likes WHERE post_id IN (SELECT id FROM posts WHERE author_id = ?)`).bind(targetUserId).run();
  await db.prepare(`DELETE FROM post_saves WHERE post_id IN (SELECT id FROM posts WHERE author_id = ?)`).bind(targetUserId).run();

  await Promise.all([
    db.prepare(`DELETE FROM comment_likes WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM post_comments WHERE author_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM direct_messages WHERE sender_id = ? OR recipient_id = ?`).bind(targetUserId, targetUserId).run(),
    db.prepare(`DELETE FROM user_badges WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM saved_colors WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM saved_palettes WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM friends WHERE user_id = ? OR friend_id = ?`).bind(targetUserId, targetUserId).run(),
    db.prepare(`DELETE FROM friend_requests WHERE sender_id = ? OR recipient_id = ?`).bind(targetUserId, targetUserId).run(),
    db.prepare(`DELETE FROM post_likes WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM post_saves WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM posts WHERE author_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM ai_daily_usage WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM saved_payment_methods WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM developer_purchases WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM developer_ide_drafts WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM marketplace_claims WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM marketplace_activity WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM ai_safety_flags WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM admin_users WHERE user_id = ?`).bind(targetUserId).run(),
    db.prepare(`DELETE FROM users WHERE id = ?`).bind(targetUserId).run(),
  ]);
}

function mapBadgeRow(row: any) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description || '',
    svgMarkup: row.svg_markup || '',
    iconName: row.icon_name || 'award',
    colorHex: row.color_hex || '#8B75C9',
    bgHex: row.bg_hex || '#1F1B2E',
    rank: Number(row.rank ?? 100),
    isSystem: Boolean(row.is_system),
    createdBy: row.created_by || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSiteUpdateRow(row: any) {
  return {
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
  };
}

export type AdminEmailSender = (
  toEmail: string,
  recipientName: string,
  subject: string,
  textContent: string,
  htmlContent: string,
  failureContext?: string
) => Promise<{ ok: boolean; status: number; error?: string }>;

/**
 * Handle all incoming /api/admin/* administrative endpoints.
 */
export async function handleAdminRequest(
  request: Request,
  path: string,
  method: string,
  env: Env,
  currentUser: any,
  nowIso: string,
  sendEmail?: AdminEmailSender
): Promise<Response> {
  // 1. Authentication check
  if (!currentUser) {
    return json({ ok: false, error: 'Authentication required.' }, 401);
  }

  // 2. Suspension check
  if (currentUser.suspended_at) {
    return json(
      { ok: false, code: 'ACCOUNT_SUSPENDED', error: 'This account has been suspended.' },
      403
    );
  }

  // 3. Admin access verification
  const adminAccess = await getAdminAccessForUser(env.DB, currentUser, nowIso);
  if (!adminAccess) {
    return json(
      { ok: false, code: 'ADMIN_ACCESS_REQUIRED', error: 'Administrative privileges required.' },
      403
    );
  }

  const url = new URL(request.url);

  // Helper permission gate
  function checkPerm(key: AdminPermissionKey): boolean {
    return Boolean(adminAccess?.permissions?.[key]);
  }

  // ==========================================
  // Owner/Admin Email Step-Up Verification
  // ==========================================
  if (path === '/api/admin/step-up/request' && method === 'POST') {
    if (!isOwnerOrAdmin(adminAccess)) {
      return json(
        { ok: false, code: 'FORBIDDEN', error: 'Only Owner and Admin roles can request administrator verification codes.' },
        403
      );
    }
    if (!hasOwnerRights(adminAccess) && !checkPerm('moderate_users')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderate_users permission.' }, 403);
    }

    const body = await parseJsonBody(request);
    const targetEmail = String(currentUser.email || '').trim().toLowerCase();
    if (!targetEmail || !isValidAdminEmail(targetEmail)) {
      return json(
        {
          ok: false,
          code: 'ADMIN_EMAIL_REQUIRED',
          error: 'Add an email address to your own administrator account in Profile before authorizing this action.',
        },
        400
      );
    }

    const nowMs = Date.parse(nowIso) || Date.now();
    const adminPrefs = readAdminUserPrefs(currentUser);
    const prevStepUp = adminPrefs._adminStepUp;
    if (prevStepUp?.lastSentAt) {
      const lastSentMs = Date.parse(prevStepUp.lastSentAt);
      const elapsedMs = nowMs - lastSentMs;
      if (Number.isFinite(lastSentMs) && elapsedMs >= 0 && elapsedMs < 30 * 1000) {
        const waitSeconds = Math.max(1, Math.ceil((30 * 1000 - elapsedMs) / 1000));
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

    const hasBrevo = Boolean(env.BREVO_API_KEY && !String(env.BREVO_API_KEY).includes('placeholder'));
    const hasResend = Boolean(env.RESEND_API_KEY && !String(env.RESEND_API_KEY).includes('placeholder'));
    const liveEmailActive = Boolean(sendEmail) && (hasBrevo || hasResend) && body?.sandbox !== true;

    const otp = generateSixDigitAdminOtp();
    const codeHash = await sha256Hex(`admin-stepup:${currentUser.id}:${otp}${env.SESSION_SECRET || ''}`);

    if (liveEmailActive && sendEmail) {
      const { subject, textContent, htmlContent } = buildAdminStepUpEmailContent(currentUser.username, otp);
      const deliveryResult = await sendEmail(
        targetEmail,
        currentUser.username,
        subject,
        textContent,
        htmlContent,
        'administrator verification email'
      );
      if (!deliveryResult.ok) {
        return json(
          { ok: false, error: deliveryResult.error || 'Failed to deliver administrator verification email.' },
          deliveryResult.status
        );
      }
    }

    adminPrefs._adminStepUp = {
      codeHash,
      targetEmail,
      expiresAt: new Date(nowMs + 10 * 60 * 1000).toISOString(),
      lastSentAt: new Date(nowMs).toISOString(),
      attempts: 0,
    };

    await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
      .bind(JSON.stringify(adminPrefs), currentUser.id)
      .run();

    const maskedEmail = maskAdminEmail(targetEmail);
    if (liveEmailActive) {
      return json({
        ok: true,
        delivery: 'email',
        maskedEmail,
        expiresInSeconds: 600,
        cooldownSeconds: 30,
      });
    }
    return json({
      ok: true,
      delivery: 'sandbox',
      maskedEmail,
      simulatedCode: otp,
      expiresInSeconds: 600,
      cooldownSeconds: 30,
    });
  }

  // ==========================================
  // Overview / Analytics Endpoint
  // ==========================================
  if (path === '/api/admin/overview' && method === 'GET') {
    if (!checkPerm('analytics')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing analytics permission.' }, 403);
    }

    const todayIso = nowIso.slice(0, 10);
    const envOwnerUsername = String(env?.OWNER_USERNAME || '').trim().toLowerCase();
    const envOwnerEmail = String(env?.OWNER_EMAIL || '').trim().toLowerCase();

    const [
      usersRes,
      sessionsRes,
      postsRes,
      likesRes,
      savesRes,
      colorsRes,
      palettesRes,
      aiTodayRes,
      aiAllTimeRes,
      dailyColorHistoryRes,
      dailyColorMetaRes,
      activeAnnouncementsRes,
      totalAnnouncementsRes,
      auditLogsRes,
      recentUsersRes,
      recentPostsRes,
      unreadNotificationsRes,
      flaggedKeywordsRes,
    ] = await Promise.all([
      // Counted by the database in groups (plan, expiry, role, owner match) instead of reading
      // every user row into the Worker, so the overview stays fast as the user base grows.
      env.DB.prepare(
        `SELECT u.plan_tier, u.premium_expires_at, au.role AS admin_role, CASE WHEN LOWER(TRIM(u.username)) = ? OR (? <> '' AND LOWER(TRIM(u.username)) = ?) OR (? <> '' AND LOWER(TRIM(u.email)) = ?) THEN 1 ELSE 0 END AS owner_match, COUNT(*) AS cnt, SUM(CASE WHEN u.verified_email = 1 THEN 1 ELSE 0 END) AS verified_cnt, SUM(CASE WHEN u.suspended_at IS NOT NULL THEN 1 ELSE 0 END) AS suspended_cnt, SUM(CASE WHEN u.frozen_at IS NOT NULL THEN 1 ELSE 0 END) AS frozen_cnt, SUM(CASE WHEN u.watchlisted_at IS NOT NULL THEN 1 ELSE 0 END) AS watchlisted_cnt FROM users u LEFT JOIN admin_users au ON au.user_id = u.id GROUP BY u.plan_tier, u.premium_expires_at, au.role, owner_match`
      )
        .bind(
          PERMANENT_OWNER_USERNAME,
          envOwnerUsername,
          envOwnerUsername,
          envOwnerEmail,
          envOwnerEmail
        )
        .all(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM sessions WHERE expires_at > ?`).bind(nowIso).first(),
      env.DB.prepare(`SELECT kind, COUNT(*) AS cnt FROM posts GROUP BY kind`).all(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM post_likes`).first(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM post_saves`).first(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM saved_colors`).first(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM saved_palettes`).first(),
      env.DB.prepare(`SELECT SUM(credits_used) AS total_credits, SUM(mood_uses) AS total_moods FROM ai_daily_usage WHERE usage_date = ?`).bind(todayIso).first(),
      env.DB.prepare(`SELECT SUM(credits_used) AS total_credits, SUM(mood_uses) AS total_moods FROM ai_daily_usage`).first(),
      env.DB.prepare(`SELECT * FROM daily_color_history WHERE pick_date = ? LIMIT 1`).bind(todayIso).first(),
      env.DB.prepare(`SELECT * FROM daily_color_meta WHERE id = 1 LIMIT 1`).first(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM announcements WHERE active = 1`).first(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM announcements`).first(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM admin_audit_logs`).first(),
      env.DB.prepare(`SELECT id, username, display_name, email, avatar_data_url, plan_tier, verified_email, suspended_at, frozen_at, watchlisted_at, account_status, created_at FROM users ORDER BY created_at DESC LIMIT 5`).all(),
      env.DB.prepare(`SELECT p.*, u.username AS author_username, u.display_name AS author_display_name FROM posts p JOIN users u ON u.id = p.author_id ORDER BY p.created_at DESC LIMIT 5`).all(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM admin_notifications WHERE is_read = 0`).first(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM flagged_username_keywords`).first(),
    ]);

    let totalUsers = 0;
    let verifiedCount = 0;
    let suspendedCount = 0;
    let frozenCount = 0;
    let watchlistedCount = 0;
    const tierCounts = { free: 0, plus: 0, pro: 0, owner: 0, admin: 0, moderator: 0 };

    // Each row is one group of identical (plan, expiry, role, owner-match) users with counts.
    for (const g of usersRes.results || []) {
      const cnt = Number(g.cnt) || 0;
      totalUsers += cnt;
      verifiedCount += Number(g.verified_cnt) || 0;
      suspendedCount += Number(g.suspended_cnt) || 0;
      frozenCount += Number(g.frozen_cnt) || 0;
      watchlistedCount += Number(g.watchlisted_cnt) || 0;
      const summary = resolveUserIdentitySummary(
        {
          // Owner identity was matched in SQL (username / OWNER_USERNAME / OWNER_EMAIL).
          username: Number(g.owner_match) === 1 ? PERMANENT_OWNER_USERNAME : '',
          plan_tier: g.plan_tier,
          premium_expires_at: g.premium_expires_at,
          admin_role: g.admin_role,
        },
        {},
        nowIso
      );
      if (summary.isOwner) tierCounts.owner += cnt;
      else if (summary.isAdmin) tierCounts.admin += cnt;
      else if (summary.isModerator) tierCounts.moderator += cnt;
      else if (summary.effectiveTier.startsWith('pro') || summary.effectiveTier.startsWith('premium')) tierCounts.pro += cnt;
      else if (summary.effectiveTier.startsWith('plus')) tierCounts.plus += cnt;
      else tierCounts.free += cnt;
    }

    const postsByKind: Record<string, number> = { palette: 0, color: 0, note: 0 };
    let totalPosts = 0;
    for (const row of postsRes.results || []) {
      const cnt = Number(row.cnt || 0);
      postsByKind[row.kind] = cnt;
      totalPosts += cnt;
    }

    return json({
      ok: true,
      stats: {
        users: {
          total: totalUsers,
          verified: verifiedCount,
          suspended: suspendedCount,
          frozen: frozenCount,
          watchlisted: watchlistedCount,
          tierCounts,
        },
        sessions: {
          active: Number(sessionsRes?.cnt || 0),
        },
        posts: {
          total: totalPosts,
          byKind: postsByKind,
        },
        engagement: {
          likes: Number(likesRes?.cnt || 0),
          saves: Number(savesRes?.cnt || 0),
          savedColors: Number(colorsRes?.cnt || 0),
          savedPalettes: Number(palettesRes?.cnt || 0),
        },
        ai: {
          today: {
            credits: Number(aiTodayRes?.total_credits || 0),
            moodUses: Number(aiTodayRes?.total_moods || 0),
          },
          allTime: {
            credits: Number(aiAllTimeRes?.total_credits || 0),
            moodUses: Number(aiAllTimeRes?.total_moods || 0),
          },
        },
        dailyColor: {
          today: dailyColorHistoryRes || null,
          meta: dailyColorMetaRes || null,
        },
        announcements: {
          active: Number(activeAnnouncementsRes?.cnt || 0),
          total: Number(totalAnnouncementsRes?.cnt || 0),
        },
        auditLogsCount: Number(auditLogsRes?.cnt || 0),
        unreadNotifications: Number(unreadNotificationsRes?.cnt || 0),
        flaggedKeywordsCount: Number(flaggedKeywordsRes?.cnt || 0),
        recentUsers: recentUsersRes.results || [],
        recentPosts: recentPostsRes.results || [],
      },
    });
  }

  // ==========================================
  // Owner-only full database export (Excel) + live Google Sheet token
  // ==========================================
  if (path === '/api/admin/export/database' || path === '/api/admin/live-sheet' || path === '/api/admin/live-sheet/token') {
    if (!isTrueOwner(adminAccess)) {
      return json({ ok: false, code: 'OWNER_ONLY', error: 'Only the Owner can export the database.' }, 403);
    }

    if (path === '/api/admin/export/database' && method === 'GET') {
      const snapshot = await buildDatabaseExport(env.DB, nowIso);
      await recordAuditLog(
        env.DB,
        currentUser,
        'database_export_downloaded',
        'database',
        'all_tables',
        { tables: snapshot.tables.length, rows: snapshot.tables.reduce((n, t) => n + t.rows.length, 0) },
        nowIso
      );
      return new Response(JSON.stringify({ ok: true, ...snapshot }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }

    if (path === '/api/admin/live-sheet' && method === 'GET') {
      return json({ ok: true, status: await getLiveSheetStatus(env.DB) }, 200, { 'Cache-Control': 'no-store' });
    }

    if (path === '/api/admin/live-sheet/token' && method === 'POST') {
      const { token, status } = await rotateLiveSheetToken(env.DB, currentUser, nowIso);
      await recordAuditLog(env.DB, currentUser, 'live_sheet_token_created', 'live_sheet', status.tokenPrefix || '', {}, nowIso);
      // The plain token is shown to the Owner once and never stored.
      return json({ ok: true, token, status }, 200, { 'Cache-Control': 'no-store' });
    }

    if (path === '/api/admin/live-sheet/token' && method === 'DELETE') {
      const status = await revokeLiveSheetToken(env.DB);
      await recordAuditLog(env.DB, currentUser, 'live_sheet_token_revoked', 'live_sheet', '', {}, nowIso);
      return json({ ok: true, status }, 200, { 'Cache-Control': 'no-store' });
    }

    return json({ ok: false, error: 'Method not allowed.' }, 405);
  }

  // ==========================================
  // D1 Table Viewer & CSV/JSON Export
  // ==========================================
  if (path === '/api/admin/tables' && method === 'GET') {
    if (!checkPerm('tables')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing tables permission.' }, 403);
    }

    const tablesRes = await env.DB.prepare(
      `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name`
    ).all();
    const tableNames: string[] = (tablesRes.results || []).map((t: any) => t.name);

    const tables = await Promise.all(
      tableNames.map(async (name) => {
        const infoSql = `PRAGMA table_info("${name}")`;
        const countSql = `SELECT COUNT(*) AS total FROM "${name}"`;
        const [infoRes, countRes] = await Promise.all([
          env.DB.prepare(infoSql).all(),
          env.DB.prepare(countSql).first(),
        ]);
        const columns = (infoRes.results || []).map((c: any) => ({
          name: c.name,
          type: c.type,
          notnull: c.notnull,
          pk: c.pk,
          dflt_value: c.dflt_value,
        }));
        return {
          name,
          rowCount: Number(countRes?.total || 0),
          columns,
        };
      })
    );

    return json({ ok: true, tables });
  }

  const tableRouteMatch = path.match(/^\/api\/admin\/tables\/([a-zA-Z0-9_]+)(?:\/(export))?$/);
  if (tableRouteMatch && method === 'GET') {
    if (!checkPerm('tables')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing tables permission.' }, 403);
    }

    const tableName = tableRouteMatch[1];
    const isExport = Boolean(tableRouteMatch[2]);

    const masterTablesRes = await env.DB.prepare(
      `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name`
    ).all();
    const validTableNames = new Set((masterTablesRes.results || []).map((t: any) => t.name));

    if (!validTableNames.has(tableName)) {
      return json({ ok: false, error: `Table '${tableName}' not found.` }, 404);
    }

    const infoSql = `PRAGMA table_info("${tableName}")`;
    const colInfoRes = await env.DB.prepare(infoSql).all();
    const columns = (colInfoRes.results || []).map((c: any) => ({
      name: c.name,
      type: c.type,
      notnull: c.notnull,
      pk: c.pk,
      dflt_value: c.dflt_value,
    }));
    const validColNames = new Set(columns.map((c: any) => c.name));

    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '50', 10)));
    const sortParam = url.searchParams.get('sort');
    const sortCol = sortParam && validColNames.has(sortParam) ? sortParam : columns[0]?.name || 'rowid';
    const dir = (url.searchParams.get('dir') || 'ASC').toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();

    const countSql = `SELECT COUNT(*) AS total FROM "${tableName}"`;
    const countRes = await env.DB.prepare(countSql).first();
    const total = Number(countRes?.total || 0);

    if (isExport) {
      const format = (url.searchParams.get('format') || 'json').toLowerCase();
      const exportLimit = Math.min(1000, Math.max(1, parseInt(url.searchParams.get('limit') || '1000', 10)));
      const exportSql = `SELECT * FROM "${tableName}" ORDER BY "${sortCol}" ${dir} LIMIT ${exportLimit}`;
      const exportRowsRes = await env.DB.prepare(exportSql).all();
      let rows = (exportRowsRes.results || []).map((r: any) => redactTableRow(tableName, r));
      if (q) {
        rows = rows.filter((r: any) => JSON.stringify(r).toLowerCase().includes(q));
      }

      if (format === 'csv') {
        const colNames = columns.map((c: any) => c.name);
        const csvContent = convertRowsToCsv(rows, colNames);
        return new Response(csvContent, {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="${tableName}.csv"`,
          },
        });
      }

      return new Response(JSON.stringify(rows, null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="${tableName}.json"`,
        },
      });
    }

    const offset = (page - 1) * limit;
    const dataSql = `SELECT * FROM "${tableName}" ORDER BY "${sortCol}" ${dir} LIMIT ${limit} OFFSET ${offset}`;
    const rowsRes = await env.DB.prepare(dataSql).all();
    let rows = (rowsRes.results || []).map((r: any) => redactTableRow(tableName, r));
    if (q) {
      rows = rows.filter((r: any) => JSON.stringify(r).toLowerCase().includes(q));
    }

    return json({
      ok: true,
      table: tableName,
      columns,
      rows,
      total,
      page,
      limit,
    });
  }

  // ==========================================
  // Post Moderation Endpoints
  // ==========================================
  if (path === '/api/admin/posts' && method === 'GET') {
    if (!checkPerm('moderate_posts')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderate_posts permission.' }, 403);
    }
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '50', 10)));
    const offset = (page - 1) * limit;

    const [rowsRes, countRes] = await Promise.all([
      env.DB.prepare(
        `SELECT p.*, u.username AS author_username, u.display_name AS author_display_name, u.avatar_data_url AS author_avatar, (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = p.id) AS like_count, (SELECT COUNT(*) FROM post_saves ps WHERE ps.post_id = p.id) AS save_count FROM posts p JOIN users u ON u.id = p.author_id ORDER BY p.created_at DESC LIMIT ? OFFSET ?`
      )
        .bind(limit, offset)
        .all(),
      env.DB.prepare(`SELECT COUNT(*) AS total FROM posts`).first(),
    ]);

    const posts = (rowsRes.results || []).map((r: any) => ({
      ...r,
      colors: JSON.parse(r.colors_json || '[]'),
      tags: JSON.parse(r.tags_json || '[]'),
      likeCount: Number(r.like_count || 0),
      saveCount: Number(r.save_count || 0),
    }));

    return json({
      ok: true,
      posts,
      total: Number(countRes?.total || 0),
      page,
      limit,
    });
  }

  const postMatch = path.match(/^\/api\/admin\/posts\/([a-zA-Z0-9_-]+)$/);
  if (postMatch) {
    if (!checkPerm('moderate_posts')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderate_posts permission.' }, 403);
    }
    const postId = postMatch[1];
    const post = await env.DB.prepare(`SELECT * FROM posts WHERE id = ? LIMIT 1`).bind(postId).first();
    if (!post) {
      return json({ ok: false, error: 'Post not found.' }, 404);
    }

    if (method === 'PATCH') {
      const body = await parseJsonBody(request);
      const title = typeof body?.title === 'string' ? body.title.trim() : post.title;
      const caption = typeof body?.caption === 'string' ? body.caption.trim() : post.caption;
      const tagsJson = Array.isArray(body?.tags) ? JSON.stringify(body.tags) : post.tags_json;

      await env.DB.prepare(
        `UPDATE posts SET title = ?, caption = ?, tags_json = ? WHERE id = ?`
      )
        .bind(title, caption, tagsJson, postId)
        .run();

      await recordAuditLog(
        env.DB,
        currentUser,
        'post.update',
        'post',
        postId,
        { title, caption, tags: tagsJson },
        nowIso
      );

      const updated = await env.DB.prepare(`SELECT * FROM posts WHERE id = ? LIMIT 1`).bind(postId).first();
      return json({ ok: true, post: updated });
    }

    if (method === 'DELETE') {
      await env.DB.prepare(
        `DELETE FROM comment_likes WHERE comment_id IN (SELECT id FROM post_comments WHERE post_id = ?)`
      )
        .bind(postId)
        .run();
      await Promise.all([
        env.DB.prepare(`DELETE FROM post_comments WHERE post_id = ?`).bind(postId).run(),
        env.DB.prepare(`DELETE FROM post_likes WHERE post_id = ?`).bind(postId).run(),
        env.DB.prepare(`DELETE FROM post_saves WHERE post_id = ?`).bind(postId).run(),
        env.DB.prepare(`DELETE FROM posts WHERE id = ?`).bind(postId).run(),
      ]);

      await recordAuditLog(
        env.DB,
        currentUser,
        'post.delete',
        'post',
        postId,
        { title: post.title, authorId: post.author_id },
        nowIso
      );

      return json({ ok: true, deleted: true });
    }
  }

  // ==========================================
  // User Moderation Endpoints
  // ==========================================
  if (path === '/api/admin/users' && method === 'GET') {
    if (!checkPerm('moderate_users')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderate_users permission.' }, 403);
    }
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '50', 10)));
    const offset = (page - 1) * limit;

    const [rowsRes, countRes] = await Promise.all([
      env.DB.prepare(
        `SELECT u.id, u.username, u.display_name, u.email, u.phone, u.avatar_data_url, u.auth_provider, u.plan_tier, u.premium_expires_at, u.verified_email, u.suspended_at, u.suspended_reason, u.frozen_at, u.frozen_reason, u.watchlisted_at, u.watchlisted_reason, u.account_status, u.preferences_json, u.created_at, au.role AS admin_role, au.permissions_json AS admin_permissions_json, au.custom_badge, au.custom_badge_label FROM users u LEFT JOIN admin_users au ON au.user_id = u.id ORDER BY u.created_at DESC LIMIT ? OFFSET ?`
      )
        .bind(limit, offset)
        .all(),
      env.DB.prepare(`SELECT COUNT(*) AS total FROM users`).first(),
    ]);

    const rawUserRows = rowsRes.results || [];
    const badgeMap = await loadUserBadgesMap(
      env.DB,
      rawUserRows.map((u: any) => u.id)
    );

    const users = rawUserRows.map((u: any) => {
      const summary = resolveUserIdentitySummary(u, env, nowIso);
      const rowAdminAccess = summary.isOwner
        ? buildAdminAccessFromRow(
            { role: 'owner', custom_badge: u.custom_badge, custom_badge_label: u.custom_badge_label },
            true
          )
        : u.admin_role
          ? buildAdminAccessFromRow(
              {
                role: u.admin_role,
                permissions_json: u.admin_permissions_json,
                custom_badge: u.custom_badge,
                custom_badge_label: u.custom_badge_label,
              },
              false
            )
          : null;

      const parsedUserPrefs = readAdminUserPrefs(u);
      const { preferences_json: _hiddenPrefs, ...safeUserCols } = u;

      return {
        ...safeUserCols,
        avatarDataUrl: u.avatar_data_url || '',
        planTier: summary.effectiveTier,
        rawPlanTier: u.plan_tier || 'free',
        effectivePlanLabel: summary.effectivePlanLabel,
        entitlements: summary.entitlements,
        isOwner: summary.isOwner,
        isCoOwner: summary.isCoOwner,
        isAdmin: summary.isAdmin,
        isModerator: summary.isModerator,
        isPro: summary.isPro,
        badge: summary.badge,
        customBadge: summary.customBadge,
        customBadgeLabel: summary.customBadgeLabel,
        assignedBadges: badgeMap.get(u.id) || [],
        adminAccess: rowAdminAccess,
        accountStatus: u.suspended_at
          ? 'suspended'
          : u.frozen_at
            ? 'frozen'
            : u.account_status || 'active',
        isSuspended: Boolean(u.suspended_at),
        isFrozen: Boolean(u.frozen_at),
        frozenAt: u.frozen_at || null,
        frozenReason: u.frozen_reason || '',
        watchlisted: Boolean(u.watchlisted_at),
        watchlistedAt: u.watchlisted_at || null,
        watchlistedReason: u.watchlisted_reason || '',
        verifiedEmail: Boolean(u.verified_email),
        passwordResetRequired: Boolean(parsedUserPrefs._forcePasswordReset),
        passwordResetForcedAt: parsedUserPrefs._forcePasswordReset?.forcedAt || null,
      };
    });

    return json({
      ok: true,
      users,
      total: Number(countRes?.total || 0),
      page,
      limit,
    });
  }

  const userActionMatch = path.match(
    /^\/api\/admin\/users\/([a-zA-Z0-9_-]+)(?:\/(suspend|unsuspend|freeze|unfreeze|ban|watchlist|badges|revoke-sessions|plan|verify-email|reset-ai-usage|force-password-reset|support-session))?$/
  );
  if (userActionMatch) {
    const targetUserId = userActionMatch[1];
    const subAction = userActionMatch[2];

    if (subAction === 'badges') {
      if (!checkPerm('manage_badges')) {
        return json({ ok: false, code: 'FORBIDDEN', error: 'Missing manage_badges permission.' }, 403);
      }
    } else if (!checkPerm('moderate_users')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderate_users permission.' }, 403);
    }

    const targetUser = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`)
      .bind(targetUserId)
      .first();

    if (!targetUser) {
      return json({ ok: false, error: 'User not found.' }, 404);
    }

    // Detailed dossier: GET /api/admin/users/:id
    if (!subAction && method === 'GET') {
      const [
        sessionsRes,
        postsRes,
        savedColorsRes,
        savedPalettesRes,
        aiRes,
        auditRes,
        targetAdminAccess,
        portalPurchasesRes,
        assignedBadgesMap,
      ] = await Promise.all([
        env.DB.prepare(`SELECT COUNT(*) AS cnt FROM sessions WHERE user_id = ? AND expires_at > ?`)
          .bind(targetUserId, nowIso)
          .first(),
        env.DB.prepare(`SELECT * FROM posts WHERE author_id = ? ORDER BY created_at DESC LIMIT 10`)
          .bind(targetUserId)
          .all(),
        env.DB.prepare(`SELECT COUNT(*) AS cnt FROM saved_colors WHERE user_id = ?`)
          .bind(targetUserId)
          .first(),
        env.DB.prepare(`SELECT COUNT(*) AS cnt FROM saved_palettes WHERE user_id = ?`)
          .bind(targetUserId)
          .first(),
        env.DB.prepare(`SELECT * FROM ai_daily_usage WHERE user_id = ? AND usage_date = ? LIMIT 1`)
          .bind(targetUserId, nowIso.slice(0, 10))
          .first(),
        env.DB.prepare(`SELECT * FROM admin_audit_logs WHERE target_id = ? ORDER BY created_at DESC LIMIT 10`)
          .bind(targetUserId)
          .all(),
        getAdminAccessForUser(env.DB, targetUser, nowIso),
        env.DB.prepare(
          `SELECT id, item_id, price_cents, stripe_session_id, status, created_at
           FROM developer_purchases
           WHERE user_id = ? AND status = 'paid'
           ORDER BY created_at DESC`
        )
          .bind(targetUserId)
          .all(),
        loadUserBadgesMap(env.DB, [targetUserId]),
      ]);

      const targetSummary = resolveUserIdentitySummary(targetUser, env, nowIso, {
        adminRole: targetAdminAccess?.role || null,
        customBadge: targetAdminAccess?.customBadge ?? null,
        customBadgeLabel: targetAdminAccess?.customBadgeLabel ?? null,
      });

      const paidPortalItems = (portalPurchasesRes?.results || []).map((row: any) =>
        redactTableRow('developer_purchases', row)
      );

      const resolvedAccountStatus = targetUser.suspended_at
        ? 'suspended'
        : targetUser.frozen_at || targetUser.account_status === 'frozen'
          ? 'frozen'
          : 'active';
      const targetUserPrefs = readAdminUserPrefs(targetUser);

      return json({
        ok: true,
        user: {
          id: targetUser.id,
          username: targetUser.username,
          displayName: targetUser.display_name,
          email: targetUser.email,
          avatarDataUrl: targetUser.avatar_data_url || null,
          authProvider: targetUser.auth_provider,
          planTier: targetSummary.effectiveTier,
          rawPlanTier: targetUser.plan_tier || 'free',
          effectivePlanLabel: targetSummary.effectivePlanLabel,
          entitlements: targetSummary.entitlements,
          premiumExpiresAt: targetUser.premium_expires_at || null,
          verifiedEmail: Boolean(targetUser.verified_email),
          accountStatus: resolvedAccountStatus,
          frozenAt: targetUser.frozen_at || null,
          frozenReason: targetUser.frozen_reason || '',
          watchlisted: Boolean(targetUser.watchlisted_at),
          watchlistedAt: targetUser.watchlisted_at || null,
          watchlistedReason: targetUser.watchlisted_reason || '',
          suspendedAt: targetUser.suspended_at,
          suspendedReason: targetUser.suspended_reason,
          passwordResetRequired: Boolean(targetUserPrefs._forcePasswordReset),
          passwordResetForcedAt: targetUserPrefs._forcePasswordReset?.forcedAt || null,
          passwordResetReason: targetUserPrefs._forcePasswordReset?.reason || '',
          createdAt: targetUser.created_at,
          isOwner: targetSummary.isOwner,
          isCoOwner: targetSummary.isCoOwner,
          isAdmin: targetSummary.isAdmin,
          isModerator: targetSummary.isModerator,
          isPro: targetSummary.isPro,
          badge: targetSummary.badge,
          customBadge: targetSummary.customBadge,
          customBadgeLabel: targetSummary.customBadgeLabel,
          assignedBadges: assignedBadgesMap.get(targetUserId) || [],
          adminAccess: targetAdminAccess,
        },
        activeSessions: Number(sessionsRes?.cnt || 0),
        recentPosts: postsRes.results || [],
        savedColorCount: Number(savedColorsRes?.cnt || 0),
        savedPaletteCount: Number(savedPalettesRes?.cnt || 0),
        aiUsage: aiRes || null,
        auditLogs: auditRes.results || [],
        purchasedPortalCount: paidPortalItems.length,
        purchasedPortalItems: paidPortalItems,
      });
    }

    // Force password reset: POST /api/admin/users/:id/force-password-reset
    // Owner & Admin only (moderators excluded). Requires 6-digit email verification code.
    // Blocks the user's current password, revokes all active sessions, and requires email-code reset.
    if (subAction === 'force-password-reset' && method === 'POST') {
      const blocked = await guardElevatedAdminTarget(
        env.DB,
        currentUser,
        adminAccess,
        targetUser,
        'force password reset',
        checkPerm
      );
      if (blocked) return blocked;

      const body = await parseJsonBody(request);
      const stepUpResult = await verifyAndConsumeAdminStepUpCode(env, currentUser, body?.code, nowIso);
      if (!stepUpResult.ok) return stepUpResult.response;

      const reason = body?.reason
        ? String(body.reason).trim().slice(0, 280)
        : 'Password reset required by administrator';

      const targetPrefs = readAdminUserPrefs(targetUser);
      targetPrefs._forcePasswordReset = {
        forcedAt: nowIso,
        forcedBy: currentUser.id,
        forcedByUsername: currentUser.username,
        reason,
      };
      delete targetPrefs._passwordReset;

      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(targetPrefs), targetUserId)
        .run();

      await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(targetUserId).run();

      // End any pending or active support takeover for this target user.
      const existingTakeover = await readSupportTakeover(env.DB, targetUserId);
      if (existingTakeover && (existingTakeover.status === 'pending' || existingTakeover.status === 'active')) {
        await writeSupportTakeover(
          env.DB,
          { ...existingTakeover, status: 'ended', endedAt: nowIso, endedBy: 'system' },
          currentUser.id,
          nowIso
        );
      }

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.force_password_reset',
        'user',
        targetUserId,
        { username: targetUser.username, reason },
        nowIso
      );

      return json({
        ok: true,
        forcePasswordReset: true,
        forcedAt: nowIso,
        reason,
      });
    }

    // Request audited support takeover ("Access Profile"): POST /api/admin/users/:id/support-session
    // Owner & Admin only (moderators excluded). Admins can take over Admins; nobody can take over Owner.
    // Requires 6-digit email verification code AND an active user session. Enters 'pending' until the client approves.
    if (subAction === 'support-session' && method === 'POST') {
      const blocked = await guardElevatedAdminTarget(
        env.DB,
        currentUser,
        adminAccess,
        targetUser,
        'profile access',
        checkPerm,
        true
      );
      if (blocked) return blocked;

      if (targetUser.suspended_at) {
        return json({ ok: false, error: 'Cannot start a support session for a suspended account.' }, 403);
      }

      const targetPrefs = readAdminUserPrefs(targetUser);
      if (targetPrefs._forcePasswordReset) {
        return json(
          { ok: false, error: 'Cannot start a support session while a forced password reset is pending.' },
          409
        );
      }

      const activeSessRow = await env.DB.prepare(
        `SELECT COUNT(*) AS cnt FROM sessions WHERE user_id = ? AND expires_at > ?`
      )
        .bind(targetUserId, nowIso)
        .first();
      if (Number(activeSessRow?.cnt || 0) <= 0) {
        return json(
          {
            ok: false,
            code: 'NO_ACTIVE_SESSION',
            error:
              'This user does not currently have an active session. Profile access is only allowed while the user is actively signed in.',
          },
          409
        );
      }

      const body = await parseJsonBody(request);
      const stepUpResult = await verifyAndConsumeAdminStepUpCode(env, currentUser, body?.code, nowIso);
      if (!stepUpResult.ok) return stepUpResult.response;

      const reason = body?.reason
        ? String(body.reason).trim().slice(0, 280)
        : 'Administrator support inspection';

      const nowMs = Date.parse(nowIso) || Date.now();
      const requestExpiresAt = new Date(nowMs + SUPPORT_TAKEOVER_REQUEST_TTL_MS).toISOString();
      const takeoverId = crypto.randomUUID();
      const rawSupportToken = randomHex(32);
      const tokenHash = await sha256Hex(`support:${rawSupportToken}${env.SESSION_SECRET || ''}`);

      const takeoverRecord: SupportTakeoverRecord = {
        id: takeoverId,
        status: 'pending',
        adminUserId: currentUser.id,
        adminUsername: currentUser.username,
        adminDisplayName: currentUser.display_name || currentUser.username,
        adminRole: adminAccess.role,
        targetUserId: targetUser.id,
        targetUsername: targetUser.username,
        targetDisplayName: targetUser.display_name || targetUser.username,
        tokenHash,
        reason,
        requestedAt: nowIso,
        requestExpiresAt,
        approvedAt: null,
        expiresAt: null,
        endedAt: null,
        endedBy: null,
        telemetry: null,
      };
      await writeSupportTakeover(env.DB, takeoverRecord, currentUser.id, nowIso);

      const adminPrefs = stepUpResult.adminPrefs;
      adminPrefs._supportSession = {
        id: takeoverId,
        tokenHash,
        targetUserId: targetUser.id,
        targetUsername: targetUser.username,
        startedAt: nowIso,
        expiresAt: requestExpiresAt,
        reason,
      };
      await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
        .bind(JSON.stringify(adminPrefs), currentUser.id)
        .run();

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.support_session.request',
        'user',
        targetUserId,
        { takeoverId, username: targetUser.username, reason, requestExpiresAt },
        nowIso
      );

      const supportCookie = makeSupportSessionCookieHeader(rawSupportToken, request.url, false);
      return json(
        {
          ok: true,
          status: 'pending',
          takeoverId,
          supportSession: toPublicSupportSessionInfo(takeoverRecord),
        },
        200,
        { 'Set-Cookie': supportCookie }
      );
    }

    // Delete user: DELETE /api/admin/users/:id
    if (!subAction && method === 'DELETE') {
      const blocked = await guardTargetModeration(env.DB, currentUser, targetUser, 'delete', checkPerm);
      if (blocked) return blocked;

      await purgeUserRecords(env.DB, targetUserId);

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.delete',
        'user',
        targetUserId,
        { username: targetUser.username },
        nowIso
      );

      return json({ ok: true, deleted: true });
    }

    // Suspend user: POST /api/admin/users/:id/suspend (appealable via email, locks all pages)
    if (subAction === 'suspend' && method === 'POST') {
      if (targetUser.id === currentUser.id) {
        return json({ ok: false, error: 'You cannot suspend your own account.' }, 400);
      }
      if (isPermanentOwnerUsername(targetUser.username) || targetUser.plan_tier === 'owner') {
        return json(
          { ok: false, error: 'Permanent owner and owner accounts cannot be suspended.' },
          403
        );
      }

      const adminRow = await env.DB.prepare(`SELECT role FROM admin_users WHERE user_id = ? LIMIT 1`)
        .bind(targetUserId)
        .first();
      if (adminRow?.role === 'owner') {
        return json(
          { ok: false, error: 'Permanent owner and owner accounts cannot be suspended.' },
          403
        );
      }
      if (adminRow?.role === 'co_owner' && !isTrueOwner(adminAccess)) {
        return json({ ok: false, error: 'Only the Owner can suspend a Co-Owner.' }, 403);
      }

      if (adminRow && !checkPerm('manage_admins')) {
        return json(
          { ok: false, error: 'Suspension of administrators requires manage_admins permission.' },
          403
        );
      }

      const body = await parseJsonBody(request);
      const reason = body?.reason ? String(body.reason).trim() : 'Suspended by administrator';

      await env.DB.prepare(
        `UPDATE users SET account_status = 'suspended', suspended_at = ?, suspended_reason = ?, suspended_by = ? WHERE id = ?`
      )
        .bind(nowIso, reason, currentUser.id, targetUserId)
        .run();

      await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(targetUserId).run();

      const flaggedKeywords = await extractAndPersistFlaggedUsernameKeywords(
        env.DB,
        targetUser.username,
        'suspended',
        targetUserId,
        currentUser.id,
        env,
        nowIso
      );

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.suspend',
        'user',
        targetUserId,
        { reason, username: targetUser.username, flaggedKeywords },
        nowIso
      );

      return json({ ok: true, suspended: true, flaggedKeywords });
    }

    // Unsuspend user: POST /api/admin/users/:id/unsuspend
    if (subAction === 'unsuspend' && method === 'POST') {
      const nextStatus = targetUser.frozen_at ? 'frozen' : 'active';
      await env.DB.prepare(
        `UPDATE users SET account_status = ?, suspended_at = NULL, suspended_reason = '', suspended_by = NULL WHERE id = ?`
      )
        .bind(nextStatus, targetUserId)
        .run();

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.unsuspend',
        'user',
        targetUserId,
        { username: targetUser.username },
        nowIso
      );

      return json({ ok: true, unsuspended: true, accountStatus: nextStatus });
    }

    // Freeze user: POST /api/admin/users/:id/freeze (colors/palettes allowed; posts/friends/comments blocked; appealable)
    if (subAction === 'freeze' && method === 'POST') {
      const blocked = await guardTargetModeration(env.DB, currentUser, targetUser, 'freez', checkPerm);
      if (blocked) return blocked;

      const body = await parseJsonBody(request);
      const reason = body?.reason ? String(body.reason).trim() : 'Account frozen by moderation';
      const nextStatus = targetUser.suspended_at ? 'suspended' : 'frozen';

      await env.DB.prepare(
        `UPDATE users SET account_status = ?, frozen_at = ?, frozen_reason = ?, frozen_by = ? WHERE id = ?`
      )
        .bind(nextStatus, nowIso, reason, currentUser.id, targetUserId)
        .run();

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.freeze',
        'user',
        targetUserId,
        { reason, username: targetUser.username },
        nowIso
      );

      return json({ ok: true, frozen: true, accountStatus: nextStatus });
    }

    // Unfreeze user: POST /api/admin/users/:id/unfreeze
    if (subAction === 'unfreeze' && method === 'POST') {
      const nextStatus = targetUser.suspended_at ? 'suspended' : 'active';
      await env.DB.prepare(
        `UPDATE users SET account_status = ?, frozen_at = NULL, frozen_reason = '', frozen_by = NULL WHERE id = ?`
      )
        .bind(nextStatus, targetUserId)
        .run();

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.unfreeze',
        'user',
        targetUserId,
        { username: targetUser.username },
        nowIso
      );

      return json({ ok: true, unfrozen: true, accountStatus: nextStatus });
    }

    // Ban user permanently: POST /api/admin/users/:id/ban (deletes account + permanently blocks identifiers + extracts keywords; no appeals)
    if (subAction === 'ban' && method === 'POST') {
      const blocked = await guardTargetModeration(env.DB, currentUser, targetUser, 'ban', checkPerm);
      if (blocked) return blocked;

      const body = await parseJsonBody(request);
      const reason = body?.reason ? String(body.reason).trim() : 'Permanently banned by administrator';

      const flaggedKeywords = await extractAndPersistFlaggedUsernameKeywords(
        env.DB,
        targetUser.username,
        'banned',
        targetUserId,
        currentUser.id,
        env,
        nowIso
      );

      const identEntries: Array<{ kind: 'username' | 'email' | 'phone'; value: string }> = [];
      if (targetUser.username) {
        identEntries.push({
          kind: 'username',
          value: String(targetUser.username).trim().toLowerCase(),
        });
      }
      if (targetUser.email) {
        identEntries.push({
          kind: 'email',
          value: String(targetUser.email).trim().toLowerCase(),
        });
      }
      if (targetUser.phone) {
        const cleanPhone = String(targetUser.phone).replace(/[^+\d]/g, '').trim();
        if (cleanPhone) {
          identEntries.push({ kind: 'phone', value: cleanPhone });
        }
      }

      for (const item of identEntries) {
        await env.DB.prepare(
          `INSERT INTO banned_identifiers (id, kind, normalized_value, reason, banned_by, created_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(kind, normalized_value) DO UPDATE SET reason = excluded.reason, banned_by = excluded.banned_by, created_at = excluded.created_at`
        )
          .bind(crypto.randomUUID(), item.kind, item.value, reason, currentUser.id, nowIso)
          .run();
      }

      await env.DB.prepare(
        `INSERT INTO admin_notifications (id, kind, actor_user_id, actor_username, target_type, target_id, summary, details_json, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      )
        .bind(
          crypto.randomUUID(),
          'user_banned',
          currentUser.id,
          currentUser.username,
          'user',
          targetUserId,
          `Banned @${targetUser.username} permanently (${flaggedKeywords.keywords.length} username keyword(s) flagged)`,
          JSON.stringify({ bannedUsername: targetUser.username, reason, flaggedKeywords }),
          nowIso
        )
        .run();

      await purgeUserRecords(env.DB, targetUserId);

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.ban',
        'user',
        targetUserId,
        { username: targetUser.username, reason, flaggedKeywords },
        nowIso
      );

      return json({
        ok: true,
        banned: true,
        deleted: true,
        flaggedKeywords,
      });
    }

    // Watchlist toggle: POST /api/admin/users/:id/watchlist
    if (subAction === 'watchlist' && method === 'POST') {
      const body = await parseJsonBody(request);
      const enable = typeof body?.watchlisted === 'boolean' ? body.watchlisted : !Boolean(targetUser.watchlisted_at);
      const reason = body?.reason ? String(body.reason).trim() : '';

      if (enable) {
        await env.DB.prepare(
          `UPDATE users SET watchlisted_at = ?, watchlisted_reason = ?, watchlisted_by = ? WHERE id = ?`
        )
          .bind(nowIso, reason || 'Flagged for moderation watchlist', currentUser.id, targetUserId)
          .run();

        await env.DB.prepare(
          `INSERT INTO admin_notifications (id, kind, actor_user_id, actor_username, target_type, target_id, summary, details_json, is_read, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
        )
          .bind(
            crypto.randomUUID(),
            'watchlist_added',
            targetUserId,
            targetUser.username,
            'user',
            targetUserId,
            `@${targetUser.username} placed on moderation watchlist by @${currentUser.username}`,
            JSON.stringify({ reason }),
            nowIso
          )
          .run();
      } else {
        await env.DB.prepare(
          `UPDATE users SET watchlisted_at = NULL, watchlisted_reason = '', watchlisted_by = NULL WHERE id = ?`
        )
          .bind(targetUserId)
          .run();
      }

      await recordAuditLog(
        env.DB,
        currentUser,
        enable ? 'user.watchlist_add' : 'user.watchlist_remove',
        'user',
        targetUserId,
        { username: targetUser.username, reason },
        nowIso
      );

      return json({
        ok: true,
        watchlisted: enable,
        watchlistedAt: enable ? nowIso : null,
        watchlistedReason: enable ? reason || 'Flagged for moderation watchlist' : '',
      });
    }

    // User badge assignments (max 3 sorted by badge rank): GET/PUT /api/admin/users/:id/badges
    if (subAction === 'badges') {
      if (method === 'GET') {
        const badgeMap = await loadUserBadgesMap(env.DB, [targetUserId]);
        return json({ ok: true, assignedBadges: badgeMap.get(targetUserId) || [] });
      }

      if (method === 'PUT') {
        const body = await parseJsonBody(request);
        const rawIds = Array.isArray(body?.badgeIds) ? body.badgeIds : [];
        const uniqueIds: string[] = [];
        for (const id of rawIds) {
          const clean = String(id || '').trim();
          if (clean && !uniqueIds.includes(clean)) {
            uniqueIds.push(clean);
          }
        }

        // Badge slots depend on the target's rank: members 3, Admins 5, Owner & Co-Owner 7.
        const targetRoleRow = await env.DB.prepare(`SELECT role FROM admin_users WHERE user_id = ? LIMIT 1`)
          .bind(targetUserId)
          .first();
        const targetBadgeLimit = getMaxAssignedBadgesForUser({
          username: targetUser.username,
          role: targetRoleRow?.role ?? null,
        });
        if (uniqueIds.length > targetBadgeLimit) {
          const roleLabel =
            targetBadgeLimit === BADGE_LIMIT_OWNER
              ? 'Owner and Co-Owner accounts'
              : targetBadgeLimit === BADGE_LIMIT_ADMIN
                ? 'Admin accounts'
                : 'This account';
          return json(
            {
              ok: false,
              code: 'BADGE_LIMIT',
              maxBadges: targetBadgeLimit,
              error: `${roleLabel} can hold at most ${targetBadgeLimit} badges.`,
            },
            400
          );
        }

        const customLabels = body?.customLabels && typeof body.customLabels === 'object' ? body.customLabels : {};

        if (uniqueIds.length > 0) {
          const placeholders = uniqueIds.map(() => '?').join(', ');
          const foundRes = await env.DB.prepare(
            `SELECT id FROM badges WHERE id IN (${placeholders})`
          )
            .bind(...uniqueIds)
            .all();
          const foundIds = new Set((foundRes.results || []).map((r: any) => String(r.id)));
          const missing = uniqueIds.filter((id) => !foundIds.has(id));
          if (missing.length > 0) {
            return json({ ok: false, error: `Unknown badge id(s): ${missing.join(', ')}` }, 404);
          }
        }

        const [prevBadgeMap, targetAdminRow] = await Promise.all([
          loadUserBadgesMap(env.DB, [targetUserId]),
          env.DB.prepare(`SELECT role, custom_badge FROM admin_users WHERE user_id = ? LIMIT 1`)
            .bind(targetUserId)
            .first(),
        ]);

        const prevPresetIds = (prevBadgeMap.get(targetUserId) || [])
          .map((b) => b.badgeId)
          .filter((id) => isPresetBadgeId(id));
        const targetIsPermanentOwner = isPermanentOwnerUsername(targetUser.username);
        const targetRole = targetIsPermanentOwner
          ? 'owner'
          : targetAdminRow?.role
            ? String(targetAdminRow.role).toLowerCase()
            : null;
        const eligiblePresetId = resolveEligiblePresetBadgeId({
          role: targetRole,
          isOwner: targetRole === 'owner',
          isAdmin: targetRole === 'admin' || targetRole === 'co_owner' || targetRole === 'owner',
          isModerator: targetRole === 'moderator',
          customBadge: targetAdminRow?.custom_badge ?? null,
        });

        await env.DB.prepare(`DELETE FROM user_badges WHERE user_id = ?`).bind(targetUserId).run();

        for (const badgeId of uniqueIds) {
          const label = typeof customLabels[badgeId] === 'string' && customLabels[badgeId].trim()
            ? String(customLabels[badgeId]).trim().slice(0, 48)
            : null;
          await env.DB.prepare(
            `INSERT INTO user_badges (user_id, badge_id, custom_label, assigned_by, created_at)
             VALUES (?, ?, ?, ?, ?)`
          )
            .bind(targetUserId, badgeId, label, currentUser.id, nowIso)
            .run();
        }

        const uniqueSet = new Set(uniqueIds);
        const optOutCandidates = new Set(prevPresetIds);
        if (eligiblePresetId) {
          optOutCandidates.add(eligiblePresetId);
        }
        const optOutIds = Array.from(optOutCandidates).filter((id) => !uniqueSet.has(id));
        const clearOptOutIds = uniqueIds.filter((id) => isPresetBadgeId(id));
        await updatePresetBadgeOptOuts(
          env.DB,
          targetUserId,
          optOutIds,
          clearOptOutIds,
          currentUser.id,
          nowIso
        );

        await recordAuditLog(
          env.DB,
          currentUser,
          'user.badges_update',
          'user',
          targetUserId,
          { username: targetUser.username, badgeIds: uniqueIds },
          nowIso
        );

        const badgeMap = await loadUserBadgesMap(env.DB, [targetUserId]);
        return json({ ok: true, assignedBadges: badgeMap.get(targetUserId) || [] });
      }
    }

    // Revoke sessions: POST /api/admin/users/:id/revoke-sessions
    if (subAction === 'revoke-sessions' && method === 'POST') {
      const body = await parseJsonBody(request);
      if (body?.sessionId) {
        await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ? AND token_hash LIKE ?`)
          .bind(targetUserId, `%${body.sessionId}%`)
          .run();
      } else {
        await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(targetUserId).run();
      }

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.sessions_revoke',
        'user',
        targetUserId,
        { sessionId: body?.sessionId || 'all' },
        nowIso
      );

      return json({ ok: true, revoked: true });
    }

    // Change plan: POST /api/admin/users/:id/plan
    if (subAction === 'plan' && method === 'POST') {
      const body = await parseJsonBody(request);
      const newPlanTier = body?.planTier;

      if (!newPlanTier || !Object.prototype.hasOwnProperty.call(PLAN_CATALOG, newPlanTier)) {
        return json({ ok: false, error: `Invalid plan tier: ${newPlanTier}` }, 400);
      }

      if (isPermanentOwnerUsername(targetUser.username) && newPlanTier !== 'owner') {
        return json(
          { ok: false, error: 'Cannot change permanent owner tier away from owner.' },
          403
        );
      }

      if (newPlanTier === 'owner' && !hasOwnerRights(adminAccess)) {
        return json({ ok: false, error: 'Only owners can grant owner tier.' }, 403);
      }

      const expiresAt = body?.expiresAt || null;
      await env.DB.prepare(`UPDATE users SET plan_tier = ?, premium_expires_at = ? WHERE id = ?`)
        .bind(newPlanTier, expiresAt, targetUserId)
        .run();

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.tier_set',
        'user',
        targetUserId,
        { oldTier: targetUser.plan_tier, newTier: newPlanTier, expiresAt },
        nowIso
      );

      return json({ ok: true, planTier: newPlanTier, expiresAt });
    }

    // Verify email toggle: POST /api/admin/users/:id/verify-email
    if (subAction === 'verify-email' && method === 'POST') {
      const body = await parseJsonBody(request);
      const verified = body?.verified !== false ? 1 : 0;

      await env.DB.prepare(`UPDATE users SET verified_email = ?, pending_code = NULL WHERE id = ?`)
        .bind(verified, targetUserId)
        .run();

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.verify_email',
        'user',
        targetUserId,
        { verifiedEmail: Boolean(verified) },
        nowIso
      );

      return json({ ok: true, verifiedEmail: Boolean(verified) });
    }

    // Reset AI usage: POST /api/admin/users/:id/reset-ai-usage
    if (subAction === 'reset-ai-usage' && method === 'POST') {
      const todayIso = nowIso.slice(0, 10);
      await env.DB.prepare(
        `UPDATE ai_daily_usage SET credits_used = 0, mood_uses = 0, updated_at = ? WHERE user_id = ? AND usage_date = ?`
      )
        .bind(nowIso, targetUserId, todayIso)
        .run();

      await recordAuditLog(
        env.DB,
        currentUser,
        'user.ai_reset',
        'user',
        targetUserId,
        { usageDate: todayIso },
        nowIso
      );

      return json({ ok: true, reset: true });
    }
  }

  // ==========================================
  // Daily Color Operations
  // ==========================================
  if (path === '/api/admin/daily-color' && method === 'GET') {
    if (!checkPerm('daily_color')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing daily_color permission.' }, 403);
    }
    const todayIso = nowIso.slice(0, 10);
    const cutoffDate = subtractDaysIso(todayIso, DAILY_COOLDOWN_DAYS);

    const [todayRow, metaRow, historyRes, recentRes] = await Promise.all([
      env.DB.prepare(`SELECT * FROM daily_color_history WHERE pick_date = ? LIMIT 1`).bind(todayIso).first(),
      env.DB.prepare(`SELECT * FROM daily_color_meta WHERE id = 1 LIMIT 1`).first(),
      env.DB.prepare(`SELECT pick_date, hex, name FROM daily_color_history WHERE pick_date > ? ORDER BY pick_date DESC`).bind(cutoffDate).all(),
      env.DB.prepare(`SELECT pick_date, hex, name, created_at FROM daily_color_history WHERE pick_date <= ? ORDER BY pick_date DESC LIMIT 30`).bind(todayIso).all(),
    ]);

    const { eligible, blockedHexes } = getEligibleDailyCatalog(
      COLOR_CATALOG,
      historyRes.results || [],
      todayIso,
      DAILY_COOLDOWN_DAYS
    );

    return json({
      ok: true,
      today: todayRow || null,
      meta: metaRow || null,
      stats: {
        totalCount: COLOR_CATALOG.length,
        eligibleCount: eligible.length,
        blockedCount: blockedHexes.size,
        cooldownDays: DAILY_COOLDOWN_DAYS,
      },
      history: recentRes.results || [],
    });
  }

  if (path === '/api/admin/daily-color/reset' && method === 'POST') {
    if (!checkPerm('daily_color')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing daily_color permission.' }, 403);
    }
    const todayIso = nowIso.slice(0, 10);
    const cutoffDate = subtractDaysIso(todayIso, DAILY_COOLDOWN_DAYS);

    const currentTodayRow = await env.DB.prepare(
      `SELECT pick_date, hex, name FROM daily_color_history WHERE pick_date = ? LIMIT 1`
    )
      .bind(todayIso)
      .first();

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

    const outgoingHex = currentTodayRow?.hex;
    let pool = eligible;
    if (outgoingHex) {
      const filtered = eligible.filter((c) => normalizeHex(c.hex) !== normalizeHex(outgoingHex));
      if (filtered.length > 0) {
        pool = filtered;
      }
    }
    if (pool.length === 0) pool = COLOR_CATALOG;
    const chosen = pickUniformRandomColor(pool) || COLOR_CATALOG[0];

    await env.DB.prepare(
      `INSERT INTO daily_color_history (pick_date, hex, name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(pick_date) DO UPDATE SET hex = excluded.hex, name = excluded.name, created_at = excluded.created_at`
    )
      .bind(todayIso, chosen.hex, chosen.name, nowIso)
      .run();

    await env.DB.prepare(
      `INSERT INTO daily_color_meta (id, reset_at, reset_by, override_pick_date, override_hex, override_name, reset_count, updated_at) VALUES (1, ?, ?, NULL, NULL, NULL, 1, ?) ON CONFLICT(id) DO UPDATE SET reset_at = excluded.reset_at, reset_by = excluded.reset_by, override_pick_date = NULL, override_hex = NULL, override_name = NULL, reset_count = daily_color_meta.reset_count + 1, updated_at = excluded.updated_at`
    )
      .bind(nowIso, currentUser.id, nowIso)
      .run();

    const updatedMeta = await env.DB.prepare(`SELECT reset_count FROM daily_color_meta WHERE id = 1 LIMIT 1`).first();

    await recordAuditLog(
      env.DB,
      currentUser,
      'daily_color.reset',
      'daily_color',
      todayIso,
      { oldHex: outgoingHex, newHex: chosen.hex, newName: chosen.name },
      nowIso
    );

    return json({
      ok: true,
      today: { pickDate: todayIso, hex: chosen.hex, name: chosen.name },
      resetAt: nowIso,
      resetCount: Number(updatedMeta?.reset_count || 1),
    });
  }

  if (path === '/api/admin/daily-color/override' && method === 'POST') {
    if (!checkPerm('daily_color')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing daily_color permission.' }, 403);
    }
    const body = await parseJsonBody(request);
    const normHex = normalizeHex(body?.hex);
    if (!normHex) {
      return json({ ok: false, error: 'Invalid hex color format.' }, 400);
    }

    const todayIso = nowIso.slice(0, 10);
    const catalogMatch = COLOR_CATALOG.find((c) => normalizeHex(c.hex) === normHex);
    const colorName = body?.name?.trim() || catalogMatch?.name || 'Custom Color';

    await env.DB.prepare(
      `INSERT INTO daily_color_history (pick_date, hex, name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(pick_date) DO UPDATE SET hex = excluded.hex, name = excluded.name, created_at = excluded.created_at`
    )
      .bind(todayIso, normHex, colorName, nowIso)
      .run();

    await env.DB.prepare(
      `INSERT INTO daily_color_meta (id, reset_at, reset_by, override_pick_date, override_hex, override_name, reset_count, updated_at) VALUES (1, ?, ?, ?, ?, ?, 0, ?) ON CONFLICT(id) DO UPDATE SET override_pick_date = excluded.override_pick_date, override_hex = excluded.override_hex, override_name = excluded.override_name, updated_at = excluded.updated_at`
    )
      .bind(nowIso, currentUser.id, todayIso, normHex, colorName, nowIso)
      .run();

    await recordAuditLog(
      env.DB,
      currentUser,
      'daily_color.override',
      'daily_color',
      todayIso,
      { hex: normHex, name: colorName },
      nowIso
    );

    return json({
      ok: true,
      today: { pickDate: todayIso, hex: normHex, name: colorName },
      isManualOverride: true,
    });
  }

  if (path === '/api/admin/daily-color/clear-history' && method === 'POST') {
    if (!checkPerm('daily_color')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing daily_color permission.' }, 403);
    }
    const body = await parseJsonBody(request);
    const scope = body?.scope === 'all' ? 'all' : 'past';
    const todayIso = nowIso.slice(0, 10);

    if (scope === 'all') {
      await env.DB.prepare(`DELETE FROM daily_color_history`).run();
      const chosen = pickUniformRandomColor(COLOR_CATALOG) || COLOR_CATALOG[0];
      await env.DB.prepare(
        `INSERT INTO daily_color_history (pick_date, hex, name, created_at) VALUES (?, ?, ?, ?)`
      )
        .bind(todayIso, chosen.hex, chosen.name, nowIso)
        .run();
    } else {
      await env.DB.prepare(`DELETE FROM daily_color_history WHERE pick_date < ?`).bind(todayIso).run();
    }

    await recordAuditLog(
      env.DB,
      currentUser,
      'daily_color.clear_history',
      'daily_color',
      scope,
      {},
      nowIso
    );

    return json({ ok: true, cleared: true, scope });
  }

  // ==========================================
  // Palette of the Day Admin / Moderator Actions
  // ==========================================
  if (path === '/api/admin/daily-palette' && method === 'GET') {
    if (!checkPerm('daily_color')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing daily_color permission.' }, 403);
    }
    const state = await getOrInitDailyPaletteState(env.DB, nowIso);
    return json({
      ok: true,
      today: state.current,
      history: state.history,
    });
  }

  if (path === '/api/admin/daily-palette/reset' && method === 'POST') {
    if (!checkPerm('daily_color')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing daily_color permission.' }, 403);
    }
    const state = await getOrInitDailyPaletteState(env.DB, nowIso);
    const existingTitles = state.history.map((h) => h.title);
    const outgoingHexes = state.current.colors.map((c) => c.hex);
    const nextResetCount = (state.current.resetCount || 0) + 1;
    const nextPick = drawFreshDailyPalettePick(nowIso, existingTitles, outgoingHexes, nextResetCount);
    const nextHistory = [nextPick, ...state.history.filter((h) => h.id !== nextPick.id)].slice(0, 24);
    const nextState: DailyPaletteState = {
      current: nextPick,
      history: nextHistory,
    };

    await saveDailyPaletteState(env.DB, nextState, currentUser.id, nowIso);
    await recordAuditLog(
      env.DB,
      currentUser,
      'daily_palette.reset',
      'daily_palette',
      nextPick.id,
      {
        oldTitle: state.current.title,
        newTitle: nextPick.title,
        colors: nextPick.colors.map((c) => c.hex),
      },
      nowIso
    );

    return json({
      ok: true,
      today: nextPick,
      history: nextHistory,
    });
  }

  if (path === '/api/admin/daily-palette/override' && method === 'POST') {
    if (!checkPerm('daily_color')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing daily_color permission.' }, 403);
    }
    const body = await parseJsonBody(request);
    const rawColors = Array.isArray(body?.colors) ? body.colors : [];
    if (rawColors.length !== 5) {
      return json({ ok: false, error: 'Palette of the Day requires exactly 5 colors.' }, 400);
    }

    const validatedSlots: DailyPaletteColorSlot[] = [];
    const seenHex = new Set<string>();
    for (const raw of rawColors) {
      const hexCandidate = typeof raw === 'string' ? raw : raw?.hex;
      const norm = normalizeHex(hexCandidate);
      if (!norm) {
        return json({ ok: false, error: `Invalid HEX color: ${hexCandidate}` }, 400);
      }
      if (seenHex.has(norm)) {
        return json(
          { ok: false, error: `Duplicate color ${norm} is not allowed. All 5 slots must be distinct.` },
          400
        );
      }
      seenHex.add(norm);
      const catalogMatch = COLOR_CATALOG.find((c) => normalizeHex(c.hex) === norm);
      validatedSlots.push({
        hex: norm,
        name: catalogMatch?.name || norm,
        family: catalogMatch?.family || 'Custom',
      });
    }

    const state = await getOrInitDailyPaletteState(env.DB, nowIso);
    const existingTitles = state.history.map((h) => h.title);
    const customTitle = typeof body?.title === 'string' ? body.title.trim().slice(0, 80) : '';
    const resolvedTitle = customTitle || generateUniquePaletteTitle(validatedSlots, existingTitles);

    const overridePick: DailyPalettePick = {
      id: `dp_${crypto.randomUUID()}`,
      title: resolvedTitle,
      colors: validatedSlots,
      createdAt: nowIso,
      isManualOverride: true,
      resetCount: state.current.resetCount || 0,
    };
    const nextHistory = [overridePick, ...state.history].slice(0, 24);
    const nextState: DailyPaletteState = {
      current: overridePick,
      history: nextHistory,
    };

    await saveDailyPaletteState(env.DB, nextState, currentUser.id, nowIso);
    await recordAuditLog(
      env.DB,
      currentUser,
      'daily_palette.override',
      'daily_palette',
      overridePick.id,
      {
        title: resolvedTitle,
        colors: validatedSlots.map((c) => c.hex),
      },
      nowIso
    );

    return json({
      ok: true,
      today: overridePick,
      history: nextHistory,
      isManualOverride: true,
    });
  }

  if (path === '/api/admin/daily-palette/clear-history' && method === 'POST') {
    if (!checkPerm('daily_color')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing daily_color permission.' }, 403);
    }
    const body = await parseJsonBody(request);
    const scope = body?.scope === 'all' ? 'all' : 'past';
    const state = await getOrInitDailyPaletteState(env.DB, nowIso);

    let nextState: DailyPaletteState;
    if (scope === 'all') {
      const freshPick = drawFreshDailyPalettePick(
        nowIso,
        [],
        state.current.colors.map((c) => c.hex),
        0
      );
      nextState = {
        current: freshPick,
        history: [freshPick],
      };
    } else {
      nextState = {
        current: state.current,
        history: [state.current],
      };
    }

    await saveDailyPaletteState(env.DB, nextState, currentUser.id, nowIso);
    await recordAuditLog(
      env.DB,
      currentUser,
      'daily_palette.clear_history',
      'daily_palette',
      scope,
      {},
      nowIso
    );

    return json({
      ok: true,
      cleared: true,
      scope,
      today: nextState.current,
      history: nextState.history,
    });
  }

  // ==========================================
  // Announcement Management Endpoints
  // ==========================================
  if (path === '/api/admin/announcements' && method === 'GET') {
    if (!checkPerm('announcements')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing announcements permission.' }, 403);
    }
    const rows = await env.DB.prepare(
      `SELECT a.*, u.username AS author_username, u.display_name AS author_display_name, u.avatar_data_url AS author_avatar, u.plan_tier AS author_plan_tier, u.premium_expires_at AS author_premium_expires_at, u.email AS author_email, au.role AS author_admin_role, au.custom_badge AS author_custom_badge, au.custom_badge_label AS author_custom_badge_label FROM announcements a LEFT JOIN users u ON u.id = a.author_id LEFT JOIN admin_users au ON au.user_id = u.id ORDER BY a.priority DESC, a.updated_at DESC`
    ).all();
    return json({
      ok: true,
      announcements: await hydrateAnnouncementRecords(env.DB, rows.results || [], env, nowIso),
    });
  }

  if (path === '/api/admin/announcements' && method === 'POST') {
    if (!checkPerm('announcements')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing announcements permission.' }, 403);
    }
    const body = await parseJsonBody(request);
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    if (!title) {
      return json({ ok: false, error: 'Announcement title is required.' }, 400);
    }

    const ctaUrlCheck = sanitizeAnnouncementUrl(body?.ctaUrl);
    if (!ctaUrlCheck.ok) {
      return json({ ok: false, error: ctaUrlCheck.error || 'Invalid CTA URL.' }, 400);
    }

    const rawColors = Array.isArray(body?.colors) ? body.colors : [];
    if (rawColors.length > 6) {
      return json({ ok: false, error: 'Colors array cannot exceed 6 colors.' }, 400);
    }
    const validatedColors: string[] = [];
    for (const c of rawColors) {
      const norm = normalizeHex(c);
      if (!norm) {
        return json({ ok: false, error: `Invalid hex in colors: ${c}` }, 400);
      }
      validatedColors.push(norm);
    }

    const rawStyle = body?.style && typeof body.style === 'object' ? body.style : {};
    const validLayouts = new Set(['hero_banner', 'accent_card', 'alert_strip', 'changelog']);
    const layout: AnnouncementLayout = validLayouts.has(rawStyle.layout)
      ? rawStyle.layout
      : 'hero_banner';
    if (rawStyle.layout && !validLayouts.has(rawStyle.layout)) {
      return json({ ok: false, error: `Invalid layout: ${rawStyle.layout}` }, 400);
    }

    const styleConfig: AnnouncementStyleConfig = { ...rawStyle, layout };
    for (const key of ['surfaceBg', 'gradientEnd', 'borderColor', 'accentColor', 'textColor', 'mutedTextColor'] as const) {
      if (rawStyle[key]) {
        const norm = normalizeHex(rawStyle[key]);
        if (!norm) {
          return json({ ok: false, error: `Invalid hex in style.${key}: ${rawStyle[key]}` }, 400);
        }
        styleConfig[key] = norm;
      }
    }

    const id = `ann_${crypto.randomUUID()}`;
    const descBody = typeof body?.body === 'string' ? body.body.trim() : '';
    const badgeLabel = typeof body?.badgeLabel === 'string' ? body.badgeLabel.trim() : '';
    const ctaLabel = typeof body?.ctaLabel === 'string' ? body.ctaLabel.trim() : '';
    const priority = Number.isFinite(Number(body?.priority)) ? Number(body.priority) : 100;
    const dismissible = body?.dismissible ? 1 : 0;
    const active = body?.active !== false ? 1 : 0;
    const startsAt = body?.startsAt || null;
    const expiresAt = body?.expiresAt || null;

    await env.DB.prepare(
      `INSERT INTO announcements (id, author_id, title, body, badge_label, cta_label, cta_url, colors_json, style_json, priority, dismissible, active, starts_at, expires_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        currentUser.id,
        title,
        descBody,
        badgeLabel,
        ctaLabel,
        ctaUrlCheck.value,
        JSON.stringify(validatedColors),
        JSON.stringify(styleConfig),
        priority,
        dismissible,
        active,
        startsAt,
        expiresAt,
        nowIso,
        nowIso
      )
      .run();

    await recordAuditLog(
      env.DB,
      currentUser,
      'announcement.create',
      'announcement',
      id,
      { title, priority, active: Boolean(active) },
      nowIso
    );

    const created = await fetchAnnouncementWithAuthorById(env.DB, id);
    const [hydratedCreated] = await hydrateAnnouncementRecords(
      env.DB,
      created ? [created] : [],
      env,
      nowIso
    );
    return json({ ok: true, announcement: hydratedCreated || mapAnnouncementRow(created, env, nowIso) }, 201);
  }

  const announceMatch = path.match(/^\/api\/admin\/announcements\/([a-zA-Z0-9_-]+)$/);
  if (announceMatch) {
    if (!checkPerm('announcements')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing announcements permission.' }, 403);
    }
    const annId = announceMatch[1];
    const existing = await env.DB.prepare(`SELECT * FROM announcements WHERE id = ? LIMIT 1`).bind(annId).first();
    if (!existing) {
      return json({ ok: false, error: 'Announcement not found.' }, 404);
    }

    if (method === 'PATCH') {
      const body = await parseJsonBody(request);
      const title = typeof body?.title === 'string' ? body.title.trim() : existing.title;
      if (!title) {
        return json({ ok: false, error: 'Title cannot be empty.' }, 400);
      }

      let ctaUrl = existing.cta_url;
      if (body?.ctaUrl !== undefined) {
        const urlCheck = sanitizeAnnouncementUrl(body.ctaUrl);
        if (!urlCheck.ok) {
          return json({ ok: false, error: urlCheck.error || 'Invalid CTA URL.' }, 400);
        }
        ctaUrl = urlCheck.value;
      }

      let colorsJson = existing.colors_json;
      if (Array.isArray(body?.colors)) {
        if (body.colors.length > 6) {
          return json({ ok: false, error: 'Colors array cannot exceed 6 colors.' }, 400);
        }
        const validatedColors: string[] = [];
        for (const c of body.colors) {
          const norm = normalizeHex(c);
          if (!norm) return json({ ok: false, error: `Invalid hex in colors: ${c}` }, 400);
          validatedColors.push(norm);
        }
        colorsJson = JSON.stringify(validatedColors);
      }

      let styleJson = existing.style_json;
      if (body?.style && typeof body.style === 'object') {
        const validLayouts = new Set(['hero_banner', 'accent_card', 'alert_strip', 'changelog']);
        const layout: AnnouncementLayout = validLayouts.has(body.style.layout)
          ? body.style.layout
          : 'hero_banner';
        if (body.style.layout && !validLayouts.has(body.style.layout)) {
          return json({ ok: false, error: `Invalid layout: ${body.style.layout}` }, 400);
        }
        const validatedStyle = { ...body.style, layout };
        for (const key of ['surfaceBg', 'gradientEnd', 'borderColor', 'accentColor', 'textColor', 'mutedTextColor'] as const) {
          if (body.style[key]) {
            const norm = normalizeHex(body.style[key]);
            if (!norm) return json({ ok: false, error: `Invalid hex in style.${key}: ${body.style[key]}` }, 400);
            validatedStyle[key] = norm;
          }
        }
        styleJson = JSON.stringify(validatedStyle);
      }

      const descBody = typeof body?.body === 'string' ? body.body.trim() : existing.body;
      const badgeLabel = typeof body?.badgeLabel === 'string' ? body.badgeLabel.trim() : existing.badge_label;
      const ctaLabel = typeof body?.ctaLabel === 'string' ? body.ctaLabel.trim() : existing.cta_label;
      const priority = Number.isFinite(Number(body?.priority)) ? Number(body.priority) : existing.priority;
      const dismissible = body?.dismissible !== undefined ? (body.dismissible ? 1 : 0) : existing.dismissible;
      const active = body?.active !== undefined ? (body.active ? 1 : 0) : existing.active;
      const startsAt = body?.startsAt !== undefined ? body.startsAt : existing.starts_at;
      const expiresAt = body?.expiresAt !== undefined ? body.expiresAt : existing.expires_at;

      await env.DB.prepare(
        `UPDATE announcements SET title = ?, body = ?, badge_label = ?, cta_label = ?, cta_url = ?, colors_json = ?, style_json = ?, priority = ?, dismissible = ?, active = ?, starts_at = ?, expires_at = ?, updated_at = ? WHERE id = ?`
      )
        .bind(
          title,
          descBody,
          badgeLabel,
          ctaLabel,
          ctaUrl,
          colorsJson,
          styleJson,
          priority,
          dismissible,
          active,
          startsAt,
          expiresAt,
          nowIso,
          annId
        )
        .run();

      await recordAuditLog(
        env.DB,
        currentUser,
        'announcement.update',
        'announcement',
        annId,
        { title, active: Boolean(active) },
        nowIso
      );

      const updated = await fetchAnnouncementWithAuthorById(env.DB, annId);
      const [hydratedUpdated] = await hydrateAnnouncementRecords(
        env.DB,
        updated ? [updated] : [],
        env,
        nowIso
      );
      return json({ ok: true, announcement: hydratedUpdated || mapAnnouncementRow(updated, env, nowIso) });
    }

    if (method === 'DELETE') {
      await env.DB.prepare(`DELETE FROM announcements WHERE id = ?`).bind(annId).run();

      await recordAuditLog(
        env.DB,
        currentUser,
        'announcement.delete',
        'announcement',
        annId,
        { title: existing.title },
        nowIso
      );

      return json({ ok: true, deleted: true });
    }
  }

  // ==========================================
  // Team Management (manage_admins)
  // ==========================================
  const isTeamCollectionPath = path === '/api/admin/team' || path === '/api/admin/admins';

  if (isTeamCollectionPath && method === 'GET') {
    if (!checkPerm('manage_admins')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing manage_admins permission.' }, 403);
    }

    const rows = await env.DB.prepare(
      `SELECT a.*, u.username, u.display_name, u.email, u.avatar_data_url, u.plan_tier, u.premium_expires_at FROM admin_users a JOIN users u ON u.id = a.user_id ORDER BY CASE a.role WHEN 'owner' THEN 0 WHEN 'co_owner' THEN 1 WHEN 'admin' THEN 2 ELSE 3 END ASC, a.created_at ASC`
    ).all();

    const teamBadgesMap = await loadUserBadgesMap(
      env.DB,
      (rows.results || []).map((r: any) => String(r.user_id))
    );

    const team = (rows.results || []).map((r: any) => {
      const permanentOwner = isPermanentOwnerUsername(r.username);
      const memberAccess = buildAdminAccessFromRow(r, permanentOwner);
      const summary = resolveUserIdentitySummary(r, env, nowIso, {
        adminRole: memberAccess?.role || null,
        customBadge: memberAccess?.customBadge ?? null,
        customBadgeLabel: memberAccess?.customBadgeLabel ?? null,
      });

      return {
        userId: r.user_id,
        username: r.username,
        displayName: r.display_name,
        email: r.email,
        avatarDataUrl: r.avatar_data_url,
        planTier: summary.effectiveTier,
        rawPlanTier: r.plan_tier || 'free',
        effectivePlanLabel: summary.effectivePlanLabel,
        entitlements: summary.entitlements,
        role: memberAccess?.role || null,
        permissions: memberAccess?.permissions || getDefaultAdminPermissions(r.role),
        isPermanentOwner: permanentOwner,
        isOwner: summary.isOwner,
        isCoOwner: summary.isCoOwner,
        isAdmin: summary.isAdmin,
        isModerator: summary.isModerator,
        isPro: summary.isPro,
        badge: summary.badge,
        customBadge: summary.customBadge,
        customBadgeLabel: summary.customBadgeLabel,
        assignedBadges: teamBadgesMap.get(String(r.user_id)) || [],
        adminAccess: memberAccess,
        notes: r.notes,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });

    return json({ ok: true, team });
  }

  if (isTeamCollectionPath && method === 'POST') {
    if (!checkPerm('manage_admins')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing manage_admins permission.' }, 403);
    }
    if (!hasOwnerRights(adminAccess)) {
      return json(
        { ok: false, code: 'FORBIDDEN', error: 'Only the Owner or a Co-Owner can promote, demote, or assign custom badges.' },
        403
      );
    }
    const body = await parseJsonBody(request);

    let targetUser: any = null;
    if (body?.userId) {
      targetUser = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`)
        .bind(body.userId)
        .first();
    } else if (body?.username) {
      const cleanUname = String(body.username).trim().replace(/^@/, '').toLowerCase();
      targetUser = await env.DB.prepare(`SELECT * FROM users WHERE LOWER(username) = ? LIMIT 1`)
        .bind(cleanUname)
        .first();
    }

    if (!targetUser) {
      return json({ ok: false, error: 'User not found.' }, 404);
    }

    if (isPermanentOwnerUsername(targetUser.username)) {
      return json({ ok: false, error: 'Cannot modify permanent owner admin row.' }, 403);
    }

    if (body?.role === 'owner') {
      return json({ ok: false, error: 'Cannot assign owner role.' }, 403);
    }
    if (
      body?.role !== undefined &&
      body?.role !== 'admin' &&
      body?.role !== 'moderator' &&
      body?.role !== 'co_owner'
    ) {
      return json({ ok: false, error: 'Role must be co_owner, admin, or moderator.' }, 400);
    }

    const existingAdminRow = await env.DB.prepare(`SELECT * FROM admin_users WHERE user_id = ? LIMIT 1`)
      .bind(targetUser.id)
      .first();

    // Co-Owner appointments (and any change to an existing Co-Owner) are reserved for the Owner.
    if ((body?.role === 'co_owner' || existingAdminRow?.role === 'co_owner') && !isTrueOwner(adminAccess)) {
      return json(
        { ok: false, code: 'FORBIDDEN', error: 'Only the Owner can appoint or change a Co-Owner.' },
        403
      );
    }

    const existingRole: AdminRole | null =
      existingAdminRow?.role === 'co_owner' ||
      existingAdminRow?.role === 'admin' ||
      existingAdminRow?.role === 'moderator'
        ? existingAdminRow.role
        : null;
    const role: AdminRole =
      body?.role === 'co_owner' || body?.role === 'admin' || body?.role === 'moderator'
        ? body.role
        : existingRole || 'moderator';
    const roleChanged = Boolean(existingAdminRow && body?.role !== undefined && body.role !== existingRole);

    let customBadge: CustomBadgeId = null;
    let customBadgeLabel: string | null = null;
    const hasBadgeField = Boolean(body && typeof body === 'object' && 'customBadge' in body);
    const hasLabelField = Boolean(body && typeof body === 'object' && 'customBadgeLabel' in body);

    if (hasBadgeField) {
      if (
        body.customBadge !== null &&
        body.customBadge !== '' &&
        body.customBadge !== 'maggie_rose' &&
        body.customBadge !== 'custom_shark'
      ) {
        return json({ ok: false, error: 'Unsupported custom badge.' }, 400);
      }
      ({ customBadge, customBadgeLabel } = normalizeCustomBadge(body.customBadge, body?.customBadgeLabel));
    } else if (
      existingAdminRow?.custom_badge === 'maggie_rose' ||
      existingAdminRow?.custom_badge === 'custom_shark'
    ) {
      ({ customBadge, customBadgeLabel } = normalizeCustomBadge(
        existingAdminRow.custom_badge,
        hasLabelField ? body?.customBadgeLabel : existingAdminRow.custom_badge_label
      ));
    }

    const basePermissions: AdminPermissionsMap =
      existingAdminRow && !roleChanged
        ? parsePermissionsJson(existingAdminRow.permissions_json, role)
        : getDefaultAdminPermissions(role);
    const permissions: AdminPermissionsMap = { ...basePermissions };
    if (body?.permissions && typeof body.permissions === 'object') {
      for (const key of ADMIN_PERMISSION_KEYS) {
        if (typeof body.permissions[key] === 'boolean') {
          permissions[key] = body.permissions[key];
        }
      }
    }

    const hasNotesField = Boolean(body && typeof body === 'object' && 'notes' in body);
    const notes = hasNotesField
      ? typeof body.notes === 'string'
        ? body.notes.trim()
        : ''
      : typeof existingAdminRow?.notes === 'string'
        ? existingAdminRow.notes
        : '';

    await env.DB.prepare(
      `INSERT INTO admin_users (user_id, role, permissions_json, granted_by, notes, custom_badge, custom_badge_label, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET role = excluded.role, permissions_json = excluded.permissions_json, notes = excluded.notes, custom_badge = excluded.custom_badge, custom_badge_label = excluded.custom_badge_label, updated_at = excluded.updated_at`
    )
      .bind(
        targetUser.id,
        role,
        JSON.stringify(permissions),
        currentUser.id,
        notes,
        customBadge,
        customBadgeLabel,
        nowIso,
        nowIso
      )
      .run();

    await recordAuditLog(
      env.DB,
      currentUser,
      'admin.grant',
      'admin_user',
      targetUser.id,
      { role, permissions, notes, customBadge, customBadgeLabel, username: targetUser.username },
      nowIso
    );

    const summary = resolveUserIdentitySummary(targetUser, env, nowIso, {
      adminRole: role,
      customBadge,
      customBadgeLabel,
    });

    await syncUserPresetBadge(
      env.DB,
      targetUser.id,
      {
        role,
        customBadge,
        isOwner: summary.isOwner,
        isCoOwner: summary.isCoOwner,
        isAdmin: summary.isAdmin,
        isModerator: summary.isModerator,
      },
      nowIso,
      { removeOtherRolePresets: roleChanged || hasBadgeField }
    );
    const updatedBadgeMap = await loadUserBadgesMap(env.DB, [targetUser.id]);

    return json({
      ok: true,
      admin: {
        userId: targetUser.id,
        username: targetUser.username,
        planTier: summary.effectiveTier,
        effectivePlanLabel: summary.effectivePlanLabel,
        entitlements: summary.entitlements,
        role,
        permissions,
        notes,
        isOwner: summary.isOwner,
        isCoOwner: summary.isCoOwner,
        isAdmin: summary.isAdmin,
        isModerator: summary.isModerator,
        isPro: summary.isPro,
        badge: summary.badge,
        customBadge: summary.customBadge,
        customBadgeLabel: summary.customBadgeLabel,
        assignedBadges: updatedBadgeMap.get(targetUser.id) || [],
      },
    });
  }

  const teamMemberMatch = path.match(/^\/api\/admin\/(?:team|admins)\/([a-zA-Z0-9_-]+)$/);
  if (teamMemberMatch && method === 'DELETE') {
    if (!checkPerm('manage_admins')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing manage_admins permission.' }, 403);
    }
    if (!hasOwnerRights(adminAccess)) {
      return json(
        { ok: false, code: 'FORBIDDEN', error: 'Only the Owner or a Co-Owner can revoke administrative privileges.' },
        403
      );
    }
    const targetUserId = teamMemberMatch[1];

    const adminRow = await env.DB.prepare(`SELECT * FROM admin_users WHERE user_id = ? LIMIT 1`)
      .bind(targetUserId)
      .first();

    if (!adminRow) {
      return json({ ok: false, error: 'Admin user not found.' }, 404);
    }

    const targetUser = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`)
      .bind(targetUserId)
      .first();

    if (targetUserId === currentUser.id) {
      return json({ ok: false, error: 'You cannot revoke your own administrative privileges.' }, 400);
    }

    if (isPermanentOwnerUsername(targetUser?.username)) {
      return json({ ok: false, error: 'Cannot revoke permanent owner.' }, 403);
    }

    if (adminRow.role === 'owner') {
      return json({ ok: false, error: 'Cannot revoke owner role.' }, 403);
    }
    if (adminRow.role === 'co_owner' && !isTrueOwner(adminAccess)) {
      return json({ ok: false, error: 'Only the Owner can remove a Co-Owner.' }, 403);
    }

    await env.DB.prepare(`DELETE FROM admin_users WHERE user_id = ?`).bind(targetUserId).run();

    await syncUserPresetBadge(
      env.DB,
      targetUserId,
      {
        role: null,
        customBadge: null,
        isOwner: false,
        isAdmin: false,
        isModerator: false,
      },
      nowIso,
      { removeOtherRolePresets: true }
    );

    if (targetUser?.username && targetUser.username.toLowerCase() === DEFAULT_ADMIN_USERNAME.toLowerCase()) {
      await env.DB.prepare(
        `INSERT INTO site_settings (key, value_json, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO NOTHING`
      )
        .bind(
          'seeded_default_admin_genai',
          JSON.stringify({ seededAt: nowIso, userId: targetUserId, revoked: true }),
          currentUser.id,
          nowIso
        )
        .run();
    }

    await recordAuditLog(
      env.DB,
      currentUser,
      'admin.revoke',
      'admin_user',
      targetUserId,
      { username: targetUser?.username },
      nowIso
    );

    return json({ ok: true, revoked: true });
  }

  // ==========================================
  // Audit Logs Endpoint
  // ==========================================
  // Per-day entry counts for the audit-log calendar (?from=YYYY-MM-DD&to=YYYY-MM-DD&tzOffset=<min>).
  if (path === '/api/admin/audit-logs/days' && method === 'GET') {
    if (!checkPerm('analytics') && !checkPerm('manage_admins')) {
      return json(
        { ok: false, code: 'FORBIDDEN', error: 'Missing analytics or manage_admins permission.' },
        403
      );
    }
    const tzOffsetParam = url.searchParams.get('tzOffset');
    const fromRange = resolveLocalDayUtcRange(url.searchParams.get('from'), tzOffsetParam);
    const toRange = resolveLocalDayUtcRange(url.searchParams.get('to'), tzOffsetParam);
    if (!fromRange || !toRange || fromRange.startIso > toRange.startIso) {
      return json({ ok: false, error: 'Provide from/to dates in YYYY-MM-DD format.' }, 400);
    }
    if (Date.parse(toRange.endIso) - Date.parse(fromRange.startIso) > 62 * 24 * 60 * 60 * 1000) {
      return json({ ok: false, error: 'Date range may span at most 62 days.' }, 400);
    }
    // created_at is UTC; shift by the viewer's offset so days are grouped in local time.
    const shift = `${-fromRange.tzOffsetMinutes} minutes`;
    const daysRes = await env.DB.prepare(
      `SELECT substr(datetime(created_at, ?), 1, 10) AS day, COUNT(*) AS cnt FROM admin_audit_logs WHERE created_at >= ? AND created_at < ? GROUP BY day ORDER BY day ASC`
    )
      .bind(shift, fromRange.startIso, toRange.endIso)
      .all();
    const days: Record<string, number> = {};
    for (const r of daysRes.results || []) {
      if (r && typeof r.day === 'string') days[r.day] = Number(r.cnt || 0);
    }
    return json({ ok: true, days });
  }

  if (path === '/api/admin/audit-logs' && method === 'GET') {
    if (!checkPerm('analytics') && !checkPerm('manage_admins')) {
      return json(
        { ok: false, code: 'FORBIDDEN', error: 'Missing analytics or manage_admins permission.' },
        403
      );
    }

    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '50', 10)));
    const offset = (page - 1) * limit;

    // Optional single-day filter in the viewer's local timezone (?date=YYYY-MM-DD&tzOffset=<min>).
    const dayRange = resolveLocalDayUtcRange(
      url.searchParams.get('date'),
      url.searchParams.get('tzOffset')
    );
    if (url.searchParams.get('date') && !dayRange) {
      return json({ ok: false, error: 'Date must be in YYYY-MM-DD format.' }, 400);
    }

    const [rowsRes, countRes] = dayRange
      ? await Promise.all([
          env.DB.prepare(
            `SELECT * FROM admin_audit_logs WHERE created_at >= ? AND created_at < ? ORDER BY created_at DESC LIMIT ? OFFSET ?`
          )
            .bind(dayRange.startIso, dayRange.endIso, limit, offset)
            .all(),
          env.DB.prepare(
            `SELECT COUNT(*) AS cnt FROM admin_audit_logs WHERE created_at >= ? AND created_at < ?`
          )
            .bind(dayRange.startIso, dayRange.endIso)
            .first(),
        ])
      : await Promise.all([
          env.DB.prepare(
            `SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT ? OFFSET ?`
          )
            .bind(limit, offset)
            .all(),
          env.DB.prepare(`SELECT COUNT(*) AS cnt FROM admin_audit_logs`).first(),
        ]);

    const logs: AdminAuditLogRecord[] = (rowsRes.results || []).map((r: any) => ({
      id: r.id,
      actorUserId: r.actor_user_id,
      actorUsername: r.actor_username,
      action: r.action,
      targetType: r.target_type,
      targetId: r.target_id,
      details: JSON.parse(r.details_json || '{}'),
      createdAt: r.created_at,
    }));

    return json({
      ok: true,
      logs,
      total: Number(countRes?.cnt || 0),
      page,
      limit,
    });
  }

  // ==========================================
  // Site Controls Endpoints
  // ==========================================
  if (path === '/api/admin/site-controls' && method === 'GET') {
    if (!checkPerm('site_controls')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing site_controls permission.' }, 403);
    }
    const siteControls = await getSiteControls(env.DB);
    return json({ ok: true, siteControls });
  }

  if (path === '/api/admin/site-controls' && method === 'PUT') {
    if (!checkPerm('site_controls')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing site_controls permission.' }, 403);
    }
    const body = await parseJsonBody(request);
    const current = await getSiteControls(env.DB);

    const filteredPages: RouteId[] = filterAllowedStudioRoutes(
      Array.isArray(body?.underConstructionPages)
        ? body.underConstructionPages
        : current.underConstructionPages
    );

    const filteredComingSoonPages: RouteId[] = filterAllowedStudioRoutes(
      Array.isArray(body?.comingSoonPages)
        ? body.comingSoonPages
        : current.comingSoonPages
    );

    const nextState: SiteControlsState = {
      siteFrozen: typeof body?.siteFrozen === 'boolean' ? body.siteFrozen : current.siteFrozen,
      freezeMessage:
        typeof body?.freezeMessage === 'string' && body.freezeMessage.trim()
          ? body.freezeMessage.trim()
          : current.freezeMessage,
      underConstructionAll:
        typeof body?.underConstructionAll === 'boolean' ? body.underConstructionAll : current.underConstructionAll,
      underConstructionPages: filteredPages,
      comingSoonPages: filteredComingSoonPages,
      comingSoonLockAccess:
        typeof body?.comingSoonLockAccess === 'boolean' ? body.comingSoonLockAccess : current.comingSoonLockAccess,
      comingSoonTitle:
        typeof body?.comingSoonTitle === 'string' && body.comingSoonTitle.trim()
          ? body.comingSoonTitle.trim()
          : current.comingSoonTitle,
      comingSoonMessage:
        typeof body?.comingSoonMessage === 'string' && body.comingSoonMessage.trim()
          ? body.comingSoonMessage.trim()
          : current.comingSoonMessage,
      comingSoonEta:
        typeof body?.comingSoonEta === 'string' ? body.comingSoonEta.trim() : current.comingSoonEta,
      constructionTitle:
        typeof body?.constructionTitle === 'string' && body.constructionTitle.trim()
          ? body.constructionTitle.trim()
          : current.constructionTitle,
      constructionMessage:
        typeof body?.constructionMessage === 'string' && body.constructionMessage.trim()
          ? body.constructionMessage.trim()
          : current.constructionMessage,
      constructionEta:
        typeof body?.constructionEta === 'string' ? body.constructionEta.trim() : current.constructionEta,
      pageConstructionLockAccess:
        typeof body?.pageConstructionLockAccess === 'boolean'
          ? body.pageConstructionLockAccess
          : current.pageConstructionLockAccess,
      pageConstructionTitle:
        typeof body?.pageConstructionTitle === 'string' && body.pageConstructionTitle.trim()
          ? body.pageConstructionTitle.trim().slice(0, 120)
          : current.pageConstructionTitle,
      pageConstructionMessage:
        typeof body?.pageConstructionMessage === 'string' && body.pageConstructionMessage.trim()
          ? body.pageConstructionMessage.trim().slice(0, 1000)
          : current.pageConstructionMessage,
      pageConstructionEta:
        typeof body?.pageConstructionEta === 'string'
          ? body.pageConstructionEta.trim().slice(0, 60)
          : current.pageConstructionEta,
      freezeTitle:
        typeof body?.freezeTitle === 'string' && body.freezeTitle.trim()
          ? body.freezeTitle.trim().slice(0, 120)
          : current.freezeTitle,
      freezeEta:
        typeof body?.freezeEta === 'string' ? body.freezeEta.trim().slice(0, 60) : current.freezeEta,
      allowAdminBypass:
        typeof body?.allowAdminBypass === 'boolean' ? body.allowAdminBypass : current.allowAdminBypass,
      disableRegistrations:
        typeof body?.disableRegistrations === 'boolean' ? body.disableRegistrations : current.disableRegistrations,
      disablePosting:
        typeof body?.disablePosting === 'boolean' ? body.disablePosting : current.disablePosting,
      disableAiStudio:
        typeof body?.disableAiStudio === 'boolean' ? body.disableAiStudio : current.disableAiStudio,
      updatedAt: nowIso,
      updatedBy: currentUser.id,
    };

    await env.DB.prepare(
      `INSERT INTO site_settings (key, value_json, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
    )
      .bind('site_controls', JSON.stringify(nextState), currentUser.id, nowIso)
      .run();

    await recordAuditLog(
      env.DB,
      currentUser,
      'site.controls_update',
      'site_settings',
      'site_controls',
      { changes: body },
      nowIso
    );

    return json({ ok: true, siteControls: nextState });
  }

  if (path === '/api/admin/site-controls/revoke-all-sessions' && method === 'POST') {
    if (!checkPerm('site_controls')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing site_controls permission.' }, 403);
    }

    const res = await env.DB.prepare(
      `DELETE FROM sessions WHERE user_id NOT IN (SELECT user_id FROM admin_users) AND user_id NOT IN (SELECT id FROM users WHERE LOWER(username) = 'ghostrider279')`
    ).run();

    const revokedCount = Number(res?.meta?.changes ?? res?.changes ?? 0);

    await recordAuditLog(
      env.DB,
      currentUser,
      'site.sessions_purge',
      'sessions',
      'all_non_admin',
      { revokedCount },
      nowIso
    );

    return json({ ok: true, revokedCount });
  }

  // ==========================================
  // Badges Studio & Ranking (manage_badges)
  // ==========================================
  if (path === '/api/admin/badges' && method === 'GET') {
    if (!checkPerm('manage_badges') && !checkPerm('moderate_users')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing manage_badges permission.' }, 403);
    }

    await syncStaffPresetBadges(env.DB, nowIso);

    const badgesRes = await env.DB.prepare(
      `SELECT * FROM badges ORDER BY rank ASC, created_at ASC`
    ).all();
    const badges = (badgesRes.results || []).map(mapBadgeRow);

    let users: any[] | undefined;
    if (url.searchParams.get('includeUsers') === '1') {
      const usersRes = await env.DB.prepare(
        `SELECT id, username, display_name, avatar_data_url FROM users ORDER BY created_at DESC LIMIT 200`
      ).all();
      const userIds = (usersRes.results || []).map((u: any) => String(u.id));
      const badgeMap = await loadUserBadgesMap(env.DB, userIds);
      users = (usersRes.results || []).map((u: any) => ({
        id: u.id,
        username: u.username,
        displayName: u.display_name,
        avatarDataUrl: u.avatar_data_url || null,
        assignedBadges: badgeMap.get(String(u.id)) || [],
      }));
    }

    return json({ ok: true, badges, ...(users ? { users } : {}) });
  }

  if (path === '/api/admin/badges' && method === 'POST') {
    if (!checkPerm('manage_badges')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing manage_badges permission.' }, 403);
    }

    await ensurePresetBadgesSeeded(env.DB, nowIso);

    const body = await parseJsonBody(request);
    const name = body?.name ? String(body.name).trim() : '';
    if (!name || name.length > 48) {
      return json({ ok: false, error: 'Badge name must be between 1 and 48 characters.' }, 400);
    }

    const rawSlug = body?.slug ? String(body.slug).trim() : name;
    const baseSlug = rawSlug
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || `badge-${crypto.randomUUID().slice(0, 8)}`;

    const existingSlug = await env.DB.prepare(`SELECT id FROM badges WHERE LOWER(slug) = LOWER(?) LIMIT 1`)
      .bind(baseSlug)
      .first();
    const slug = existingSlug ? `${baseSlug}-${crypto.randomUUID().slice(0, 4)}` : baseSlug;

    const description = body?.description ? String(body.description).trim().slice(0, 200) : '';
    const svgMarkup = sanitizeBadgeSvg(body?.svgMarkup);
    const iconName = body?.iconName ? String(body.iconName).trim().slice(0, 40) : 'award';
    const colorHex = normalizeHex(body?.colorHex) || '#8B75C9';
    const bgHex = normalizeHex(body?.bgHex) || '#1F1B2E';
    let defaultNextRank = 1;
    if (body?.rank === undefined || !Number.isFinite(Number(body?.rank))) {
      const rankRows = await env.DB.prepare(`SELECT rank FROM badges`).all();
      const maxExistingRank = (rankRows.results || []).reduce(
        (acc: number, row: any) => Math.max(acc, Number(row?.rank ?? 0) || 0),
        0
      );
      defaultNextRank = Math.min(10000, maxExistingRank + 1);
    }
    const requestedRank = Number.isFinite(Number(body?.rank))
      ? Math.max(1, Math.min(10000, Math.round(Number(body.rank))))
      : null;
    const rankNum = requestedRank ?? defaultNextRank;

    const id = crypto.randomUUID();
    await env.DB.prepare(
      `INSERT INTO badges (id, slug, name, description, svg_markup, icon_name, color_hex, bg_hex, rank, is_system, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
    )
      .bind(id, slug, name, description, svgMarkup, iconName, colorHex, bgHex, rankNum, currentUser.id, nowIso, nowIso)
      .run();

    await compactBadgeRanks(
      env.DB,
      nowIso,
      requestedRank !== null ? { id, rank: requestedRank } : undefined
    );

    await recordAuditLog(
      env.DB,
      currentUser,
      'badge.create',
      'badge',
      id,
      { slug, name, rank: rankNum },
      nowIso
    );

    const created = await env.DB.prepare(`SELECT * FROM badges WHERE id = ? LIMIT 1`).bind(id).first();
    return json({ ok: true, badge: mapBadgeRow(created) }, 201);
  }

  if (path === '/api/admin/badges/reorder' && method === 'PUT') {
    if (!checkPerm('manage_badges')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing manage_badges permission.' }, 403);
    }

    const body = await parseJsonBody(request);
    if (Array.isArray(body?.ranks)) {
      // Ranks are compact positions (1..N): move each badge to the requested position in order,
      // shifting the current occupant down instead of tying with it.
      for (const item of body.ranks) {
        if (!item?.id) continue;
        const rankNum = Math.max(1, Math.min(10000, Math.round(Number(item.rank ?? 100))));
        await compactBadgeRanks(env.DB, nowIso, { id: String(item.id), rank: rankNum });
      }
    } else if (Array.isArray(body?.badgeIds)) {
      for (let i = 0; i < body.badgeIds.length; i++) {
        const badgeId = String(body.badgeIds[i] || '').trim();
        if (!badgeId) continue;
        await env.DB.prepare(`UPDATE badges SET rank = ?, updated_at = ? WHERE id = ?`)
          .bind((i + 1), nowIso, badgeId)
          .run();
      }
    } else {
      return json({ ok: false, error: 'Provide badgeIds array or ranks array.' }, 400);
    }

    await compactBadgeRanks(env.DB, nowIso);

    await recordAuditLog(
      env.DB,
      currentUser,
      'badge.reorder',
      'badge',
      'all',
      { body },
      nowIso
    );

    const updatedRes = await env.DB.prepare(`SELECT * FROM badges ORDER BY rank ASC, created_at ASC`).all();
    return json({ ok: true, badges: (updatedRes.results || []).map(mapBadgeRow) });
  }

  const badgeItemMatch = path.match(/^\/api\/admin\/badges\/([a-zA-Z0-9_-]+)$/);
  if (badgeItemMatch) {
    if (!checkPerm('manage_badges')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing manage_badges permission.' }, 403);
    }
    const badgeId = badgeItemMatch[1];
    const existing = await env.DB.prepare(`SELECT * FROM badges WHERE id = ? LIMIT 1`).bind(badgeId).first();
    if (!existing) {
      return json({ ok: false, error: 'Badge not found.' }, 404);
    }

    if (method === 'PUT') {
      const body = await parseJsonBody(request);
      const name = typeof body?.name === 'string' && body.name.trim()
        ? body.name.trim().slice(0, 48)
        : existing.name;
      const description = typeof body?.description === 'string'
        ? body.description.trim().slice(0, 200)
        : existing.description;
      const svgMarkup = typeof body?.svgMarkup === 'string'
        ? sanitizeBadgeSvg(body.svgMarkup)
        : existing.svg_markup;
      const iconName = typeof body?.iconName === 'string' && body.iconName.trim()
        ? body.iconName.trim().slice(0, 40)
        : existing.icon_name;
      const colorHex = body?.colorHex ? normalizeHex(body.colorHex) || existing.color_hex : existing.color_hex;
      const bgHex = body?.bgHex ? normalizeHex(body.bgHex) || existing.bg_hex : existing.bg_hex;
      const requestedRank = body?.rank !== undefined && Number.isFinite(Number(body.rank))
        ? Math.max(1, Math.min(10000, Math.round(Number(body.rank))))
        : null;
      const rankNum = requestedRank ?? Number(existing.rank ?? 100);

      await env.DB.prepare(
        `UPDATE badges SET name = ?, description = ?, svg_markup = ?, icon_name = ?, color_hex = ?, bg_hex = ?, rank = ?, updated_at = ? WHERE id = ?`
      )
        .bind(name, description, svgMarkup, iconName, colorHex, bgHex, rankNum, nowIso, badgeId)
        .run();

      if (requestedRank !== null && requestedRank !== Number(existing.rank)) {
        await compactBadgeRanks(env.DB, nowIso, { id: badgeId, rank: requestedRank });
      }

      await recordAuditLog(
        env.DB,
        currentUser,
        'badge.update',
        'badge',
        badgeId,
        { name, rank: rankNum },
        nowIso
      );

      const updated = await env.DB.prepare(`SELECT * FROM badges WHERE id = ? LIMIT 1`).bind(badgeId).first();
      return json({ ok: true, badge: mapBadgeRow(updated) });
    }

    if (method === 'DELETE') {
      await Promise.all([
        env.DB.prepare(`DELETE FROM user_badges WHERE badge_id = ?`).bind(badgeId).run(),
        env.DB.prepare(`DELETE FROM badges WHERE id = ?`).bind(badgeId).run(),
      ]);

      if (isPresetBadgeId(badgeId)) {
        await markPresetBadgeDeleted(env.DB, badgeId, currentUser.id, nowIso);
      }

      await compactBadgeRanks(env.DB, nowIso);
      await recordAuditLog(
        env.DB,
        currentUser,
        'badge.delete',
        'badge',
        badgeId,
        { name: existing.name, slug: existing.slug },
        nowIso
      );

      return json({ ok: true, deleted: true });
    }
  }

  // ==========================================
  // Safety review: flagged Prizm AI messages and marketplace activity
  // ==========================================
  if (path === '/api/admin/safety-review' && method === 'GET') {
    if (!checkPerm('moderate_users')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderation permission.' }, 403);
    }
    const [flagRes, wellbeingRes, bulkRes] = await Promise.all([
      env.DB.prepare(
        `SELECT f.id, f.user_id, f.category, f.severity, f.source, f.message_text, f.reply_text, f.context_json, f.created_at, u.username, u.watchlisted_at, u.watchlisted_reason FROM ai_safety_flags f LEFT JOIN users u ON u.id = f.user_id WHERE f.severity != 'wellbeing' ORDER BY f.created_at DESC LIMIT 200`
      ).all(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM ai_safety_flags WHERE severity = 'wellbeing'`).first(),
      env.DB.prepare(
        `SELECT n.id, n.target_id, n.summary, n.created_at, u.username, u.watchlisted_at FROM admin_notifications n LEFT JOIN users u ON u.id = n.target_id WHERE n.kind = 'marketplace_bulk_access' ORDER BY n.created_at DESC LIMIT 50`
      ).all(),
    ]);
    const bulkAlerts = (bulkRes.results || []).map((r: any) => ({
      id: r.id,
      userId: r.target_id || null,
      username: r.username || '(deleted account)',
      watchlisted: Boolean(r.watchlisted_at),
      summary: r.summary,
      createdAt: r.created_at,
    }));
    const flags = (flagRes.results || []).map((r: any) => {
      let context: Array<{ role: string; text: string }> = [];
      try {
        context = JSON.parse(r.context_json || '[]');
      } catch {
        context = [];
      }
      return {
        id: r.id,
        userId: r.user_id || null,
        username: r.username || (r.user_id ? '(deleted account)' : 'guest'),
        watchlisted: Boolean(r.watchlisted_at),
        watchlistedReason: r.watchlisted_reason || '',
        category: r.category,
        severity: r.severity,
        source: r.source,
        message: r.message_text || '',
        reply: r.reply_text || '',
        context: Array.isArray(context) ? context : [],
        createdAt: r.created_at,
      };
    });
    return json({ ok: true, flags, bulkAlerts, wellbeingCount: Number(wellbeingRes?.cnt || 0) });
  }

  const safetyFlagMatch = path.match(/^\/api\/admin\/safety-flags\/([a-zA-Z0-9_-]+)$/);
  if (safetyFlagMatch && method === 'DELETE') {
    if (!checkPerm('moderate_users')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderation permission.' }, 403);
    }
    const flag = await env.DB.prepare(`SELECT id, user_id, category FROM ai_safety_flags WHERE id = ?`)
      .bind(safetyFlagMatch[1])
      .first();
    if (!flag) {
      return json({ ok: false, code: 'NOT_FOUND', error: 'Flag not found.' }, 404);
    }
    await env.DB.prepare(`DELETE FROM ai_safety_flags WHERE id = ?`).bind(flag.id).run();
    await recordAuditLog(
      env.DB,
      currentUser,
      'ai_safety_flag_dismissed',
      'user',
      String(flag.user_id || 'guest'),
      { flagId: flag.id, category: flag.category },
      nowIso
    );
    return json({ ok: true, dismissed: true });
  }

  const marketActivityMatch = path.match(/^\/api\/admin\/users\/([a-zA-Z0-9_-]+)\/marketplace-activity$/);
  if (marketActivityMatch && method === 'GET') {
    if (!checkPerm('moderate_users')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderation permission.' }, 403);
    }
    const uid = marketActivityMatch[1];
    const [actRes, claimRes] = await Promise.all([
      env.DB.prepare(
        `SELECT item_id, action, created_at FROM marketplace_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 500`
      )
        .bind(uid)
        .all(),
      env.DB.prepare(
        `SELECT item_id, project_name, licence_id, claimed_at FROM marketplace_claims WHERE user_id = ? ORDER BY claimed_at DESC`
      )
        .bind(uid)
        .all(),
    ]);
    const activity = (actRes.results || []).map((r: any) => ({ itemId: r.item_id, action: r.action, createdAt: r.created_at }));
    const counts: Record<string, number> = { view: 0, ide: 0, download: 0, copy: 0 };
    for (const r of activity) counts[r.action] = (counts[r.action] || 0) + 1;
    const claims = (claimRes.results || []).map((r: any) => ({
      itemId: r.item_id,
      projectName: r.project_name,
      licenceId: r.licence_id,
      claimedAt: r.claimed_at,
    }));
    return json({ ok: true, activity, counts, claims });
  }

  // ==========================================
  // Admin Watchlist & Security Notifications
  // ==========================================
  if (path === '/api/admin/notifications' && method === 'GET') {
    if (!checkPerm('moderate_users') && !checkPerm('analytics')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing notification view permission.' }, 403);
    }

    const [listRes, unreadRes] = await Promise.all([
      env.DB.prepare(
        `SELECT * FROM admin_notifications ORDER BY created_at DESC LIMIT 100`
      ).all(),
      env.DB.prepare(`SELECT COUNT(*) AS cnt FROM admin_notifications WHERE is_read = 0`).first(),
    ]);

    const notifications = (listRes.results || []).map((row: any) => {
      let details: Record<string, any> = {};
      try {
        details = JSON.parse(row.details_json || '{}');
      } catch {
        details = {};
      }
      return {
        id: row.id,
        kind: row.kind,
        actorUserId: row.actor_user_id || null,
        actorUsername: row.actor_username || '',
        targetType: row.target_type || '',
        targetId: row.target_id || '',
        summary: row.summary,
        details,
        isRead: Boolean(row.is_read),
        createdAt: row.created_at,
      };
    });

    return json({
      ok: true,
      unreadCount: Number(unreadRes?.cnt || 0),
      notifications,
    });
  }

  if (path === '/api/admin/notifications/read' && method === 'POST') {
    if (!checkPerm('moderate_users')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderate_users permission.' }, 403);
    }

    const body = await parseJsonBody(request);
    const markAll = Boolean(body?.markAll) || !Array.isArray(body?.notificationIds);

    if (markAll) {
      await env.DB.prepare(`UPDATE admin_notifications SET is_read = 1 WHERE is_read = 0`).run();
    } else {
      const ids = body.notificationIds.map((x: any) => String(x || '').trim()).filter(Boolean);
      for (const id of ids) {
        await env.DB.prepare(`UPDATE admin_notifications SET is_read = 1 WHERE id = ?`).bind(id).run();
      }
    }

    const unreadRes = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM admin_notifications WHERE is_read = 0`).first();
    return json({ ok: true, unreadCount: Number(unreadRes?.cnt || 0) });
  }

  // ==========================================
  // Flagged Username Keywords & Banned Identifiers
  // ==========================================
  if (path === '/api/admin/flagged-keywords' && method === 'GET') {
    if (!checkPerm('moderate_users')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderation permission.' }, 403);
    }

    const rows = await env.DB.prepare(
      `SELECT * FROM flagged_username_keywords ORDER BY created_at DESC LIMIT 200`
    ).all();

    const keywords = (rows.results || []).map((r: any) => ({
      id: r.id,
      keyword: r.keyword,
      sourceUsername: r.source_username,
      sourceStatus: r.source_status,
      sourceUserId: r.source_user_id || null,
      extractedBy: r.extracted_by || 'gemini',
      notes: r.notes || '',
      createdBy: r.created_by || null,
      createdAt: r.created_at,
    }));

    return json({ ok: true, keywords });
  }

  const flaggedKwMatch = path.match(/^\/api\/admin\/flagged-keywords\/([a-zA-Z0-9_-]+)$/);
  if (flaggedKwMatch && method === 'DELETE') {
    if (!checkPerm('moderate_users')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderate_users permission.' }, 403);
    }
    const kwId = flaggedKwMatch[1];
    const existing = await env.DB.prepare(`SELECT * FROM flagged_username_keywords WHERE id = ? LIMIT 1`)
      .bind(kwId)
      .first();
    if (!existing) {
      return json({ ok: false, error: 'Flagged keyword not found.' }, 404);
    }
    await env.DB.prepare(`DELETE FROM flagged_username_keywords WHERE id = ?`).bind(kwId).run();
    await recordAuditLog(
      env.DB,
      currentUser,
      'keyword.delete',
      'flagged_username_keywords',
      kwId,
      { keyword: existing.keyword },
      nowIso
    );
    return json({ ok: true, deleted: true });
  }

  if (path === '/api/admin/banned-identifiers' && method === 'GET') {
    if (!checkPerm('moderate_users')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing moderation permission.' }, 403);
    }
    const rows = await env.DB.prepare(
      `SELECT * FROM banned_identifiers ORDER BY created_at DESC LIMIT 200`
    ).all();
    const identifiers = (rows.results || []).map((r: any) => ({
      id: r.id,
      kind: r.kind,
      normalizedValue: r.normalized_value,
      reason: r.reason || '',
      bannedBy: r.banned_by || null,
      createdAt: r.created_at,
    }));
    return json({ ok: true, identifiers });
  }

  // ==========================================
  // Site Updates Changelog Management
  // ==========================================
  if (path === '/api/admin/updates' && method === 'POST') {
    if (!checkPerm('announcements') && !checkPerm('site_controls')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing announcements permission.' }, 403);
    }

    const body = await parseJsonBody(request);
    const title = body?.title ? String(body.title).trim().slice(0, 120) : '';
    const summaryWhat = body?.summaryWhat ? String(body.summaryWhat).trim().slice(0, 2000) : '';
    const version = body?.version ? String(body.version).trim().slice(0, 32) : '';
    const category = ['release', 'feature', 'fix', 'security'].includes(String(body?.category))
      ? String(body.category)
      : 'release';
    const happenedAtRaw = body?.happenedAt ? String(body.happenedAt).trim() : '';
    const happenedAt = happenedAtRaw && !Number.isNaN(Date.parse(happenedAtRaw))
      ? new Date(happenedAtRaw).toISOString()
      : nowIso;

    if (!title || !summaryWhat) {
      return json({ ok: false, error: 'Title and update description are required.' }, 400);
    }

    const id = crypto.randomUUID();
    await env.DB.prepare(
      `INSERT INTO site_updates (id, version, category, title, summary_what, happened_at, author_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(id, version, category, title, summaryWhat, happenedAt, currentUser.id, nowIso, nowIso)
      .run();

    await recordAuditLog(
      env.DB,
      currentUser,
      'site_update.create',
      'site_updates',
      id,
      { title, version, category, happenedAt },
      nowIso
    );

    const created = await env.DB.prepare(
      `SELECT su.*, u.username AS author_username, u.display_name AS author_display_name
       FROM site_updates su LEFT JOIN users u ON u.id = su.author_id
       WHERE su.id = ? LIMIT 1`
    )
      .bind(id)
      .first();

    return json({ ok: true, update: mapSiteUpdateRow(created) }, 201);
  }

  const updateItemMatch = path.match(/^\/api\/admin\/updates\/([a-zA-Z0-9_-]+)$/);
  if (updateItemMatch) {
    if (!checkPerm('announcements') && !checkPerm('site_controls')) {
      return json({ ok: false, code: 'FORBIDDEN', error: 'Missing announcements permission.' }, 403);
    }
    const updateId = updateItemMatch[1];
    const existing = await env.DB.prepare(`SELECT * FROM site_updates WHERE id = ? LIMIT 1`)
      .bind(updateId)
      .first();
    if (!existing) {
      return json({ ok: false, error: 'Update entry not found.' }, 404);
    }

    if (method === 'PUT') {
      const body = await parseJsonBody(request);
      const title = typeof body?.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 120)
        : existing.title;
      const summaryWhat = typeof body?.summaryWhat === 'string' && body.summaryWhat.trim()
        ? body.summaryWhat.trim().slice(0, 2000)
        : existing.summary_what;
      const version = typeof body?.version === 'string' ? body.version.trim().slice(0, 32) : existing.version;
      const category = ['release', 'feature', 'fix', 'security'].includes(String(body?.category))
        ? String(body.category)
        : existing.category;
      const happenedAt = body?.happenedAt && !Number.isNaN(Date.parse(String(body.happenedAt)))
        ? new Date(String(body.happenedAt)).toISOString()
        : existing.happened_at;

      await env.DB.prepare(
        `UPDATE site_updates SET version = ?, category = ?, title = ?, summary_what = ?, happened_at = ?, updated_at = ? WHERE id = ?`
      )
        .bind(version, category, title, summaryWhat, happenedAt, nowIso, updateId)
        .run();

      await recordAuditLog(
        env.DB,
        currentUser,
        'site_update.update',
        'site_updates',
        updateId,
        { title, version, happenedAt },
        nowIso
      );

      const updated = await env.DB.prepare(
        `SELECT su.*, u.username AS author_username, u.display_name AS author_display_name
         FROM site_updates su LEFT JOIN users u ON u.id = su.author_id
         WHERE su.id = ? LIMIT 1`
      )
        .bind(updateId)
        .first();
      return json({ ok: true, update: mapSiteUpdateRow(updated) });
    }

    if (method === 'DELETE') {
      await env.DB.prepare(`DELETE FROM site_updates WHERE id = ?`).bind(updateId).run();
      await recordAuditLog(
        env.DB,
        currentUser,
        'site_update.delete',
        'site_updates',
        updateId,
        { title: existing.title },
        nowIso
      );
      return json({ ok: true, deleted: true });
    }
  }

  return json({ ok: false, error: `Admin route '${path}' not found.` }, 404);
}
