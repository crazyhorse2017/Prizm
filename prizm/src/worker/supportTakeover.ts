/**
 * Live Approval-Gated Support Session Takeover State & Telemetry Helpers
 * Stored in site_settings under key `support_takeover:<targetUserId>` (redacted in exports).
 */

import type {
  AdminRole,
  SupportSessionInfo,
  SupportTakeoverClickEvent,
  SupportTakeoverTelemetry,
  SupportTakeoverTypingEvent,
} from '../types/prizm.ts';

export const SUPPORT_TAKEOVER_KEY_PREFIX = 'support_takeover:';
export const SUPPORT_TAKEOVER_REQUEST_TTL_MS = 2 * 60 * 1000; // 2 minutes for client approval
export const SUPPORT_TAKEOVER_ACTIVE_TTL_MS = 30 * 60 * 1000; // 30 minutes max active takeover

export interface SupportTakeoverRecord {
  id: string;
  status: 'pending' | 'active' | 'declined' | 'ended';
  adminUserId: string;
  adminUsername: string;
  adminDisplayName: string;
  adminRole: AdminRole;
  targetUserId: string;
  targetUsername: string;
  targetDisplayName: string;
  tokenHash: string;
  reason: string;
  requestedAt: string;
  requestExpiresAt: string;
  approvedAt: string | null;
  expiresAt: string | null;
  endedAt: string | null;
  endedBy: 'admin' | 'client' | 'system' | null;
  telemetry: SupportTakeoverTelemetry | null;
}

export function supportTakeoverKey(targetUserId: string): string {
  return `${SUPPORT_TAKEOVER_KEY_PREFIX}${targetUserId}`;
}

export async function readSupportTakeover(
  db: any,
  targetUserId: string
): Promise<SupportTakeoverRecord | null> {
  if (!db || !targetUserId) return null;
  const row = await db
    .prepare(`SELECT value_json FROM site_settings WHERE key = ? LIMIT 1`)
    .bind(supportTakeoverKey(targetUserId))
    .first();
  if (!row?.value_json) return null;
  try {
    const parsed = JSON.parse(row.value_json);
    if (!parsed || typeof parsed !== 'object' || !parsed.id || !parsed.targetUserId) return null;
    return parsed as SupportTakeoverRecord;
  } catch {
    return null;
  }
}

export async function writeSupportTakeover(
  db: any,
  record: SupportTakeoverRecord,
  actorUserId: string | null,
  nowIso: string
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO site_settings (key, value_json, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
    )
    .bind(supportTakeoverKey(record.targetUserId), JSON.stringify(record), actorUserId, nowIso)
    .run();
}

export function toPublicSupportSessionInfo(record: SupportTakeoverRecord): SupportSessionInfo {
  return {
    id: record.id,
    active: record.status === 'active',
    status: record.status,
    adminUserId: record.adminUserId,
    adminUsername: record.adminUsername,
    adminDisplayName: record.adminDisplayName,
    adminRole: record.adminRole,
    targetUserId: record.targetUserId,
    targetUsername: record.targetUsername,
    targetDisplayName: record.targetDisplayName,
    startedAt: record.requestedAt,
    approvedAt: record.approvedAt,
    requestExpiresAt: record.requestExpiresAt,
    expiresAt: record.expiresAt || record.requestExpiresAt,
    endedAt: record.endedAt,
    endedBy: record.endedBy,
    reason: record.reason || '',
    telemetry: record.status === 'active' ? record.telemetry : null,
  };
}

function clampPct(raw: unknown, fallback = 50): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n * 100) / 100));
}

export function sanitizeSupportTelemetry(
  raw: any,
  nowIso: string,
  previous?: SupportTakeoverTelemetry | null
): SupportTakeoverTelemetry {
  const xPct = clampPct(raw?.xPct, previous?.xPct ?? 50);
  const yPct = clampPct(raw?.yPct, previous?.yPct ?? 50);
  const page = String(raw?.page ?? previous?.page ?? 'profile').trim().slice(0, 64);
  const path = String(raw?.path ?? previous?.path ?? '/profile').trim().slice(0, 200);

  let lastClick: SupportTakeoverClickEvent | null = previous?.lastClick ?? null;
  if (raw?.lastClick && typeof raw.lastClick === 'object' && raw.lastClick.id) {
    lastClick = {
      id: String(raw.lastClick.id).slice(0, 48),
      xPct: clampPct(raw.lastClick.xPct, xPct),
      yPct: clampPct(raw.lastClick.yPct, yPct),
      label: String(raw.lastClick.label || 'Element').trim().slice(0, 80),
      at: String(raw.lastClick.at || nowIso).slice(0, 40),
    };
  }

  let typing: SupportTakeoverTypingEvent | null = previous?.typing ?? null;
  if (raw?.typing === null) {
    typing = null;
  } else if (raw?.typing && typeof raw.typing === 'object') {
    typing = {
      active: Boolean(raw.typing.active),
      label: String(raw.typing.label || 'Input').trim().slice(0, 60),
      preview: String(raw.typing.preview || '').slice(0, 140),
      updatedAt: String(raw.typing.updatedAt || nowIso).slice(0, 40),
    };
  }

  return {
    xPct,
    yPct,
    page,
    path,
    lastClick,
    typing,
    updatedAt: nowIso,
  };
}
