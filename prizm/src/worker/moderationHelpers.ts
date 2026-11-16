/**
 * Shared Worker Moderation, Watchlist, Badge Hydration, and Safety Helpers
 * Imported by both admin.ts and router.ts (zero circular dependencies).
 */

import type {
  Env,
  PostStyleConfig,
  UserAssignedBadge,
} from '../types/prizm.ts';
import {
  PRESET_BADGE_DEFINITIONS,
  PRESET_BADGE_IDS,
  PRESET_BADGE_OPT_OUTS_SETTING_KEY,
  isPresetBadgeId,
  resolveEligiblePresetBadgeId,
  type PresetBadgeUserEligibilityInput,
} from '../utils/badgeIcons.ts';
import { normalizeHex } from '../utils/colorMath.ts';
import { getMaxAssignedBadgesForUser, sortAssignedBadges } from '../utils/plans.ts';
import { extractUsernameModerationKeywords } from './keywordModeration.ts';
import { sanitizeBadgeSvg } from '../utils/svgBadge.ts';
import { extractMentionHandles } from '../utils/mentions.ts';

export { sanitizeBadgeSvg };

export const PRESET_BADGES_CATALOG_STATE_KEY = 'preset_badges_catalog_state_v1';

async function readSiteSettingJson<T>(db: any, key: string, fallback: T): Promise<T> {
  if (!db || typeof db.prepare !== 'function') return fallback;
  try {
    const row = await db
      .prepare(`SELECT value_json FROM site_settings WHERE key = ? LIMIT 1`)
      .bind(key)
      .first();
    if (row && typeof row.value_json === 'string' && row.value_json.trim()) {
      return JSON.parse(row.value_json) as T;
    }
  } catch {
    // Fallback cleanly if site_settings isn't initialized yet
  }
  return fallback;
}

async function writeSiteSettingJson(
  db: any,
  key: string,
  value: unknown,
  updatedBy: string | null,
  nowIso: string
): Promise<void> {
  if (!db || typeof db.prepare !== 'function') return;
  await db
    .prepare(
      `INSERT INTO site_settings (key, value_json, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
    )
    .bind(key, JSON.stringify(value), updatedBy, nowIso)
    .run();
}

export async function readDeletedPresetBadgeIds(db: any): Promise<Set<string>> {
  const state = await readSiteSettingJson<{ deletedIds?: unknown }>(
    db,
    PRESET_BADGES_CATALOG_STATE_KEY,
    {}
  );
  const out = new Set<string>();
  if (Array.isArray(state?.deletedIds)) {
    for (const id of state.deletedIds) {
      if (isPresetBadgeId(id)) {
        out.add(String(id));
      }
    }
  }
  return out;
}

export async function markPresetBadgeDeleted(
  db: any,
  badgeId: string,
  actorUserId: string | null,
  nowIso: string
): Promise<void> {
  if (!isPresetBadgeId(badgeId)) return;
  const deleted = await readDeletedPresetBadgeIds(db);
  if (deleted.has(badgeId)) return;
  deleted.add(badgeId);
  await writeSiteSettingJson(
    db,
    PRESET_BADGES_CATALOG_STATE_KEY,
    { deletedIds: Array.from(deleted) },
    actorUserId,
    nowIso
  );
}

export async function readPresetBadgeOptOuts(db: any): Promise<Record<string, string[]>> {
  const raw = await readSiteSettingJson<Record<string, unknown>>(
    db,
    PRESET_BADGE_OPT_OUTS_SETTING_KEY,
    {}
  );
  const clean: Record<string, string[]> = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [uid, val] of Object.entries(raw)) {
      if (!uid || !Array.isArray(val)) continue;
      const validIds = Array.from(
        new Set(val.filter((id): id is string => isPresetBadgeId(id)))
      );
      if (validIds.length > 0) {
        clean[uid] = validIds;
      }
    }
  }
  return clean;
}

export async function updatePresetBadgeOptOuts(
  db: any,
  userId: string,
  addOptOutIds: string[],
  clearOptOutIds: string[],
  actorUserId: string | null,
  nowIso: string
): Promise<void> {
  if (!db || !userId) return;
  const toAdd = addOptOutIds.filter((id) => isPresetBadgeId(id));
  const toClear = new Set(clearOptOutIds.filter((id) => isPresetBadgeId(id)));
  if (toAdd.length === 0 && toClear.size === 0) return;

  const optOuts = await readPresetBadgeOptOuts(db);
  const nextSet = new Set(optOuts[userId] || []);
  const beforeSize = nextSet.size;
  const beforeSerialized = JSON.stringify(Array.from(nextSet).sort());

  for (const id of toClear) {
    nextSet.delete(id);
  }
  for (const id of toAdd) {
    nextSet.add(id);
  }

  const nextSorted = Array.from(nextSet).sort();
  if (nextSet.size === beforeSize && JSON.stringify(nextSorted) === beforeSerialized) {
    return;
  }

  if (nextSorted.length > 0) {
    optOuts[userId] = nextSorted;
  } else {
    delete optOuts[userId];
  }

  await writeSiteSettingJson(
    db,
    PRESET_BADGE_OPT_OUTS_SETTING_KEY,
    optOuts,
    actorUserId,
    nowIso
  );
}

/**
 * Renumber every catalog badge into dense, 1-step ranks (1st, 2nd, 3rd...).
 * When `pinId` + `pinRank` are provided, that badge is inserted at the requested position
 * and every other badge shifts to make room (no gaps, no ties).
 */
export async function compactBadgeRanks(
  db: any,
  nowIso: string = new Date().toISOString(),
  pin?: { id: string; rank: number }
): Promise<void> {
  if (!db || typeof db.prepare !== 'function') return;
  const res = await db
    .prepare(`SELECT id, rank, created_at FROM badges ORDER BY rank ASC, created_at ASC`)
    .all();
  const rows: Array<{ id: string; rank: number }> = (res?.results || []).map((r: any) => ({
    id: String(r.id),
    rank: Number(r.rank),
  }));

  let ordered = rows.map((r) => r.id);
  if (pin && pin.id && ordered.includes(pin.id)) {
    ordered = ordered.filter((id) => id !== pin.id);
    const index = Math.max(0, Math.min(ordered.length, Math.round(Number(pin.rank) || 1) - 1));
    ordered.splice(index, 0, pin.id);
  }

  const currentRank = new Map(rows.map((r) => [r.id, r.rank] as const));
  for (let i = 0; i < ordered.length; i++) {
    const id = ordered[i];
    if (currentRank.get(id) === i + 1) continue;
    await db
      .prepare(`UPDATE badges SET rank = ?, updated_at = ? WHERE id = ?`)
      .bind(i + 1, nowIso, id)
      .run();
  }
}

/**
 * Ensure the 4 editable, ranked preset badges (Maggie's Shark, Owner, Admin, Moderator)
 * exist in the catalog unless an admin explicitly deleted them.
 */
export async function ensurePresetBadgesSeeded(
  db: any,
  nowIso: string = new Date().toISOString()
): Promise<void> {
  if (!db || typeof db.prepare !== 'function') return;

  try {
    const [deletedIds, existingRes] = await Promise.all([
      readDeletedPresetBadgeIds(db),
      db.prepare(`SELECT id, slug, rank FROM badges`).all(),
    ]);

    const existingIds = new Set<string>();
    const existingSlugs = new Set<string>();
    for (const row of existingRes?.results || []) {
      if (row?.id) existingIds.add(String(row.id));
      if (row?.slug) existingSlugs.add(String(row.slug).toLowerCase());
    }

    let insertedAny = false;
    for (const def of PRESET_BADGE_DEFINITIONS) {
      if (
        deletedIds.has(def.id) ||
        existingIds.has(def.id) ||
        existingSlugs.has(def.slug.toLowerCase())
      ) {
        continue;
      }
      insertedAny = true;

      await db
        .prepare(
          `INSERT INTO badges (id, slug, name, description, svg_markup, icon_name, color_hex, bg_hex, rank, is_system, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
           ON CONFLICT(id) DO NOTHING`
        )
        .bind(
          def.id,
          def.slug,
          def.name,
          def.description,
          '',
          def.iconName,
          def.colorHex,
          def.bgHex,
          def.rank,
          null,
          nowIso,
          nowIso
        )
        .run();
    }

    // Migrate legacy 10/20/30/40 ranks (and any gaps) to dense 1-step ranks.
    const needsCompaction =
      insertedAny ||
      (existingRes?.results || []).some((row: any, _i: number, rows: any[]) => {
        const ranks = rows.map((r: any) => Number(r.rank)).sort((a: number, b: number) => a - b);
        return ranks.some((rank: number, idx: number) => rank !== idx + 1);
      });
    if (needsCompaction) {
      await compactBadgeRanks(db, nowIso);
    }
  } catch {
    // Non-fatal guard on transient schema bootstrap
  }
}

/**
 * Assign or update a user's eligible preset badge while honoring admin removals (opt-outs)
 * and deleted catalog presets, never taking away admin/mod roles or perks.
 */
export async function syncUserPresetBadge(
  db: any,
  userId: string,
  eligibilityInput: PresetBadgeUserEligibilityInput,
  nowIso: string = new Date().toISOString(),
  options: { removeOtherRolePresets?: boolean } = {}
): Promise<void> {
  if (!db || typeof db.prepare !== 'function' || !userId) return;

  try {
    await ensurePresetBadgesSeeded(db, nowIso);

    const eligiblePresetId = resolveEligiblePresetBadgeId(eligibilityInput);
    const badgeMap = await loadUserBadgesMap(db, [userId]);
    let current = [...(badgeMap.get(userId) || [])];

    if (options.removeOtherRolePresets) {
      const stalePresetIds = current
        .filter((b) => isPresetBadgeId(b.badgeId) && b.badgeId !== eligiblePresetId)
        .map((b) => b.badgeId);
      for (const staleId of stalePresetIds) {
        await db
          .prepare(`DELETE FROM user_badges WHERE user_id = ? AND badge_id = ?`)
          .bind(userId, staleId)
          .run();
      }
      if (stalePresetIds.length > 0) {
        const staleSet = new Set(stalePresetIds);
        current = current.filter((b) => !staleSet.has(b.badgeId));
      }
    }

    if (!eligiblePresetId) return;
    if (current.some((b) => b.badgeId === eligiblePresetId)) return;
    if (current.length >= getMaxAssignedBadgesForUser(eligibilityInput)) return;

    const [deletedIds, optOuts] = await Promise.all([
      readDeletedPresetBadgeIds(db),
      readPresetBadgeOptOuts(db),
    ]);
    if (deletedIds.has(eligiblePresetId)) return;
    if (Array.isArray(optOuts[userId]) && optOuts[userId].includes(eligiblePresetId)) {
      return;
    }

    const presetRow = await db
      .prepare(`SELECT id FROM badges WHERE id = ? LIMIT 1`)
      .bind(eligiblePresetId)
      .first();
    if (!presetRow?.id) return;

    await db
      .prepare(
        `INSERT INTO user_badges (user_id, badge_id, custom_label, assigned_by, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id, badge_id) DO NOTHING`
      )
      .bind(userId, eligiblePresetId, null, null, nowIso)
      .run();
  } catch {
    // Non-fatal guard
  }
}

/**
 * Ensure all existing staff/custom-crest accounts have their default preset badge synced
 * (respecting admin opt-outs and deleted presets).
 */
export async function syncStaffPresetBadges(
  db: any,
  nowIso: string = new Date().toISOString()
): Promise<void> {
  if (!db || typeof db.prepare !== 'function') return;

  try {
    await ensurePresetBadgesSeeded(db, nowIso);
    const adminRes = await db
      .prepare(
        `SELECT a.user_id, a.role, a.custom_badge, u.username FROM admin_users a JOIN users u ON u.id = a.user_id`
      )
      .all();

    for (const row of adminRes?.results || []) {
      const uid = String(row?.user_id || '');
      if (!uid) continue;
      const role = String(row?.role || '').toLowerCase();
      await syncUserPresetBadge(
        db,
        uid,
        {
          role,
          customBadge: row?.custom_badge ?? null,
          isOwner: role === 'owner',
          isAdmin: role === 'admin',
          isModerator: role === 'moderator',
        },
        nowIso,
        { removeOtherRolePresets: false }
      );
    }
  } catch {
    // Non-fatal guard
  }
}

/**
 * Validate and normalize custom post styling (allowed exclusively for Owners/Admins/Moderators).
 */
export function sanitizePostStyleConfig(rawStyle: any): PostStyleConfig | null {
  if (!rawStyle || typeof rawStyle !== 'object') return null;
  const surfaceBg = normalizeHex(rawStyle.surfaceBg);
  const gradientEnd = normalizeHex(rawStyle.gradientEnd);
  const borderColor = normalizeHex(rawStyle.borderColor);
  const accentColor = normalizeHex(rawStyle.accentColor);
  const textColor = normalizeHex(rawStyle.textColor);
  const mutedTextColor = normalizeHex(rawStyle.mutedTextColor);
  const badgeLabel =
    typeof rawStyle.badgeLabel === 'string'
      ? rawStyle.badgeLabel.trim().slice(0, 24)
      : '';

  if (
    !surfaceBg &&
    !gradientEnd &&
    !borderColor &&
    !accentColor &&
    !textColor &&
    !mutedTextColor &&
    !badgeLabel
  ) {
    return null;
  }

  return {
    ...(surfaceBg ? { surfaceBg } : {}),
    ...(gradientEnd ? { gradientEnd } : {}),
    ...(borderColor ? { borderColor } : {}),
    ...(accentColor ? { accentColor } : {}),
    ...(textColor ? { textColor } : {}),
    ...(mutedTextColor ? { mutedTextColor } : {}),
    ...(badgeLabel ? { badgeLabel } : {}),
  };
}

/**
 * Batch load assigned badges (sorted by rank ASC, max 3 per user) for a list of user IDs.
 */
export async function loadUserBadgesMap(
  db: any,
  userIds: string[]
): Promise<Map<string, UserAssignedBadge[]>> {
  const result = new Map<string, UserAssignedBadge[]>();
  const uniqueIds = Array.from(
    new Set((userIds || []).map((id) => String(id || '').trim()).filter(Boolean))
  );
  if (!db || uniqueIds.length === 0) {
    return result;
  }

  try {
    const placeholders = uniqueIds.map(() => '?').join(', ');
    const rowsRes = await db
      .prepare(
        `SELECT ub.user_id, ub.badge_id, ub.custom_label, ub.assigned_by, ub.created_at,
                b.slug, b.name, b.description, b.svg_markup, b.icon_name, b.color_hex, b.bg_hex, b.rank
         FROM user_badges ub
         JOIN badges b ON b.id = ub.badge_id
         WHERE ub.user_id IN (${placeholders})
         ORDER BY b.rank ASC, ub.created_at ASC`
      )
      .bind(...uniqueIds)
      .all();

    const grouped = new Map<string, UserAssignedBadge[]>();
    for (const row of rowsRes?.results || []) {
      const uid = String(row.user_id || '');
      if (!uid) continue;
      let bucket = grouped.get(uid);
      if (!bucket) {
        bucket = [];
        grouped.set(uid, bucket);
      }
      bucket.push({
        badgeId: row.badge_id,
        slug: row.slug,
        name: row.name,
        description: row.description || '',
        svgMarkup: row.svg_markup || '',
        iconName: row.icon_name || 'award',
        colorHex: row.color_hex || '#8B75C9',
        bgHex: row.bg_hex || '#1F1B2E',
        rank: Number.isFinite(Number(row.rank)) ? Number(row.rank) : 100,
        customLabel: row.custom_label || null,
        assignedBy: row.assigned_by || null,
        createdAt: row.created_at,
      });
    }

    for (const [uid, list] of grouped.entries()) {
      result.set(uid, sortAssignedBadges(list));
    }
  } catch {
    // Graceful fallback if table missing on transient init
  }

  return result;
}

/**
 * Record an audit log + admin/mod notification whenever a watchlisted user performs a social action.
 */
export async function recordWatchlistedActivity(
  db: any,
  actorUser: any,
  params: {
    action: string;
    notificationKind: string;
    targetType: string;
    targetId: string;
    summary: string;
    details?: Record<string, any>;
  },
  nowIso: string
): Promise<void> {
  if (!db || !actorUser?.watchlisted_at) return;

  const auditId = `aud_${crypto.randomUUID()}`;
  const notifId = `notif_${crypto.randomUUID()}`;
  const detailsJson = JSON.stringify({
    ...(params.details || {}),
    watchlistedReason: actorUser.watchlisted_reason || '',
  });

  try {
    await db
      .prepare(
        `INSERT INTO admin_audit_logs (id, actor_user_id, actor_username, action, target_type, target_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        auditId,
        actorUser.id,
        actorUser.username,
        params.action,
        params.targetType,
        params.targetId,
        detailsJson,
        nowIso
      )
      .run();

    await db
      .prepare(
        `INSERT INTO admin_notifications (id, kind, actor_user_id, actor_username, target_type, target_id, summary, details_json, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      )
      .bind(
        notifId,
        params.notificationKind,
        actorUser.id,
        actorUser.username,
        params.targetType,
        params.targetId,
        params.summary,
        detailsJson,
        nowIso
      )
      .run();
  } catch {
    // Non-fatal logging guard
  }
}

/**
 * Extract distinctive non-name username keywords using Gemini (or deterministic fallback)
 * when a user is banned or suspended, and persist them in flagged_username_keywords.
 */
export async function extractAndPersistFlaggedUsernameKeywords(
  db: any,
  username: string,
  sourceStatus: 'banned' | 'suspended',
  sourceUserId: string | null,
  createdBy: string | null,
  env: Env,
  nowIso: string
): Promise<{ keywords: string[]; extractedBy: 'gemini' | 'heuristic' }> {
  const { keywords, extractedBy } = await extractUsernameModerationKeywords(username, env);
  if (!db || keywords.length === 0) {
    return { keywords, extractedBy };
  }

  for (const kw of keywords) {
    const id = `kw_${crypto.randomUUID()}`;
    try {
      await db
        .prepare(
          `INSERT INTO flagged_username_keywords (id, keyword, source_username, source_status, source_user_id, extracted_by, notes, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(keyword) DO NOTHING`
        )
        .bind(
          id,
          kw,
          username,
          sourceStatus,
          sourceUserId,
          extractedBy,
          `Auto-extracted on ${sourceStatus} from @${username}`,
          createdBy,
          nowIso
        )
        .run();
    } catch {
      // Ignore individual conflict
    }
  }

  return { keywords, extractedBy };
}

/**
 * Batch-resolve existing non-suspended `@username` handles referenced across one or more text blocks.
 * Returns lowercase usernames that actually exist in `users`.
 */
export async function resolveExistingMentionHandles(
  db: any,
  texts: Array<string | null | undefined>
): Promise<string[]> {
  if (!db || typeof db.prepare !== 'function') return [];
  const candidateSet = new Set<string>();
  for (const text of texts || []) {
    if (!text) continue;
    for (const handle of extractMentionHandles(String(text))) {
      candidateSet.add(handle.toLowerCase());
      if (candidateSet.size >= 40) break;
    }
    if (candidateSet.size >= 40) break;
  }
  const candidates = Array.from(candidateSet);
  if (candidates.length === 0) return [];

  try {
    const placeholders = candidates.map(() => '?').join(', ');
    const rowsRes = await db
      .prepare(
        `SELECT LOWER(username) AS handle FROM users WHERE suspended_at IS NULL AND LOWER(username) IN (${placeholders})`
      )
      .bind(...candidates)
      .all();
    const resolved: string[] = [];
    for (const r of rowsRes?.results || []) {
      const h = String(r?.handle || r?.username || '').trim().toLowerCase();
      if (h) resolved.push(h);
    }
    return Array.from(new Set(resolved));
  } catch {
    return [];
  }
}
