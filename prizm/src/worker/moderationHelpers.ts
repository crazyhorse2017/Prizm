/**
 * Shared Worker Moderation, Watchlist, Badge Hydration, and Safety Helpers
 * Imported by both admin.ts and router.ts (zero circular dependencies).
 */

import type {
  Env,
  PostStyleConfig,
  UserAssignedBadge,
} from '../types/prizm.ts';
import { normalizeHex } from '../utils/colorMath.ts';
import { sortAssignedBadges } from '../utils/plans.ts';
import { extractUsernameModerationKeywords } from './keywordModeration.ts';

/**
 * Strip unsafe tags, event attributes, and scriptable URIs from custom badge SVGs.
 */
export function sanitizeBadgeSvg(rawSvg: unknown): string {
  if (typeof rawSvg !== 'string') return '';
  let svg = rawSvg.trim();
  if (!svg || svg.length > 16000) return '';
  if (!/^<svg[\s>]/i.test(svg) || !/<\/svg>\s*$/i.test(svg)) {
    return '';
  }

  // Remove script, foreignObject, iframe, object, embed, style elements with expressions
  svg = svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/data:text\/html/gi, '');

  return svg.trim();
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
