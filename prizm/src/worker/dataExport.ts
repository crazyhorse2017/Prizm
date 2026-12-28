/**
 * Owner database export: one redacted snapshot of every D1 table, used by
 *  - the Owner-only "Export to Excel" button in Administrator Tools (session-authenticated), and
 *  - the Owner's live Google Sheet, which pulls the same snapshot on a schedule with a read-only
 *    "live sheet" token (`Authorization: Bearer pzls_...`).
 *
 * Security model:
 *  - Only the true Owner can download a snapshot or create / revoke the live sheet token.
 *  - The token is 256 bits of randomness; only its SHA-256 hash is stored (site_settings key
 *    `live_sheet_sync`), it is shown once, it can only read this snapshot, and revoking it (or making
 *    a new one) stops the old one immediately.
 *  - Every row goes through redactTableRow (password hashes/salts, codes, session tokens, billing
 *    ids) plus export-only rules: no session token fragments, no message ciphertext, no key backups,
 *    no image data, no live-sheet token hash, and long values are shortened to fit a spreadsheet cell.
 */

import type { DatabaseExport, DatabaseExportTable, LiveSheetSyncStatus } from '../types/prizm.ts';

/** site_settings key holding the live sheet token's hash and metadata. */
export const LIVE_SHEET_SETTING_KEY = 'live_sheet_sync';
/** Public path the Owner's Google Sheet (or Excel Power Query) reads from. */
export const LIVE_SHEET_EXPORT_PATH = '/api/live-sheet/v1/export';
export const LIVE_SHEET_TOKEN_PREFIX = 'pzls_';
/** Newest rows per table in one snapshot (keeps the response and the sheet a sensible size). */
export const EXPORT_ROW_LIMIT = 5000;
/** Longest value kept in one cell (Excel's hard limit is 32,767 characters). */
export const EXPORT_CELL_MAX_CHARS = 2000;
/** "Last used" is only rewritten this often, so a sheet refreshing every minute doesn't write each time. */
const LAST_USED_WRITE_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Redact sensitive fields (hashes, salts, verification codes, session tokens) from table row viewer.
 * (Also the first step of every export row.)
 */
export function redactTableRow(
  tableName: string,
  row: Record<string, any>
): Record<string, any> {
  if (!row || typeof row !== 'object') {
    return row;
  }
  const cloned = { ...row };

  if (tableName === 'users') {
    if ('password_hash' in cloned) cloned.password_hash = '[REDACTED]';
    if ('password_salt' in cloned) cloned.password_salt = '[REDACTED]';
    if ('pending_code' in cloned) cloned.pending_code = cloned.pending_code ? '[REDACTED_HASH]' : null;
    if ('e2ee_key_backup_json' in cloned && cloned.e2ee_key_backup_json) cloned.e2ee_key_backup_json = '[ENCRYPTED_BACKUP]';
    if (typeof cloned.preferences_json === 'string') {
      try {
        const parsed = JSON.parse(cloned.preferences_json);
        if (parsed && typeof parsed === 'object') {
          delete parsed._verification;
          delete parsed._passwordReset;
          delete parsed._passwordChange;
          delete parsed._loginGuard;
          delete parsed._adminStepUp;
          delete parsed._supportSession;
          delete parsed._forcePasswordReset;
          if (parsed._billing && typeof parsed._billing === 'object') {
            parsed._billing = {
              ...parsed._billing,
              stripeCustomerId: parsed._billing.stripeCustomerId ? '[REDACTED]' : null,
              stripeSubscriptionId: parsed._billing.stripeSubscriptionId ? '[REDACTED]' : null,
            };
          }
          cloned.preferences_json = JSON.stringify(parsed);
        }
      } catch {
        // ignore
      }
    }
  }

  if (tableName === 'sessions') {
    if ('token_hash' in cloned) {
      const th = String(cloned.token_hash || '');
      if (th.length >= 10) {
        cloned.token_hash = `${th.slice(0, 6)}...${th.slice(-4)}`;
      } else {
        cloned.token_hash = '[REDACTED]';
      }
    }
  }

  if (tableName === 'developer_purchases') {
    for (const stripeCol of ['stripe_session_id', 'stripe_payment_intent_id'] as const) {
      if (stripeCol in cloned && cloned[stripeCol]) {
        const val = String(cloned[stripeCol]);
        cloned[stripeCol] = val.length >= 12 ? `${val.slice(0, 6)}...${val.slice(-4)}` : '[REDACTED]';
      }
    }
  }

  // The live sheet token's hash and live support-takeover records never leave the server.
  if (
    tableName === 'site_settings' &&
    (cloned.key === LIVE_SHEET_SETTING_KEY || String(cloned.key || '').startsWith('support_takeover:'))
  ) {
    cloned.value_json = '[REDACTED]';
  }

  return cloned;
}

/** Columns that are fully replaced in exports (on top of redactTableRow). */
const EXPORT_COLUMN_RULES: Record<string, Record<string, (value: unknown) => unknown>> = {
  sessions: { token_hash: (v) => (v ? '[REDACTED]' : v) },
  direct_messages: {
    encrypted_payload_json: (v) => (v ? '[end-to-end encrypted]' : v),
    iv: (v) => (v ? '[REDACTED]' : v),
  },
  users: {
    e2ee_key_backup_json: (v) => (v ? '[ENCRYPTED_BACKUP]' : v),
    e2ee_public_key_json: (v) => (v ? '[public key]' : v),
  },
};

/** Spreadsheet-safe cell value: data URLs become a short note, long text is shortened. */
export function sanitizeExportValue(value: unknown): string | number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'boolean') return value ? 1 : 0;
  let text = typeof value === 'string' ? value : String(value);
  if (/^data:[a-z]+\/[a-z0-9.+-]+;base64,/i.test(text)) {
    return `[image data · ${Math.max(1, Math.round((text.length * 3) / 4 / 1024))} KB]`;
  }
  // Inline images inside JSON blobs (post images, attachments) are just as large.
  text = text.replace(/data:[a-z]+\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+/gi, '[image data]');
  if (text.length > EXPORT_CELL_MAX_CHARS) {
    text = `${text.slice(0, EXPORT_CELL_MAX_CHARS)}… [${text.length.toLocaleString('en-US')} chars, shortened]`;
  }
  return text;
}

/** Redacted, spreadsheet-safe export row, in column order. */
export function sanitizeExportRow(
  tableName: string,
  columns: string[],
  row: Record<string, any>
): (string | number | null)[] {
  const redacted = redactTableRow(tableName, row || {});
  const rules = EXPORT_COLUMN_RULES[tableName] || {};
  return columns.map((col) => {
    const rule = rules[col];
    return sanitizeExportValue(rule ? rule(redacted[col]) : redacted[col]);
  });
}

const SAFE_TABLE_NAME = /^[A-Za-z0-9_]+$/;

/** Reads every table (newest rows first when the table has a created_at column) into one snapshot. */
export async function buildDatabaseExport(db: any, nowIso: string): Promise<DatabaseExport> {
  const tablesRes = await db
    .prepare(
      `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name`
    )
    .all();
  const names: string[] = (tablesRes?.results || [])
    .map((t: any) => String(t?.name || ''))
    .filter((n: string) => SAFE_TABLE_NAME.test(n));

  const tables: DatabaseExportTable[] = await Promise.all(
    names.map(async (name): Promise<DatabaseExportTable> => {
      const [infoRes, countRes] = await Promise.all([
        db.prepare(`PRAGMA table_info("${name}")`).all(),
        db.prepare(`SELECT COUNT(*) AS total FROM "${name}"`).first(),
      ]);
      const columns: string[] = (infoRes?.results || []).map((c: any) => String(c.name));
      const totalRows = Number(countRes?.total || 0);
      const order = columns.includes('created_at') ? `ORDER BY "created_at" DESC` : '';
      const rowsRes = await db
        .prepare(`SELECT * FROM "${name}" ${order} LIMIT ${EXPORT_ROW_LIMIT}`)
        .all();
      const rows = (rowsRes?.results || []).map((r: any) => sanitizeExportRow(name, columns, r));
      return { name, columns, rows, totalRows, truncated: totalRows > rows.length };
    })
  );

  return { generatedAt: nowIso, rowLimit: EXPORT_ROW_LIMIT, tables };
}

// ---------------------------------------------------------------------------
// Live sheet token
// ---------------------------------------------------------------------------

interface LiveSheetState {
  tokenHash: string;
  tokenPrefix: string;
  createdAt: string;
  createdBy: string;
  lastUsedAt: string | null;
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashLiveSheetToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return toHex(digest);
}

/** 32 random bytes, base64url, with a recognizable prefix (so leaked tokens are easy to spot). */
export function generateLiveSheetToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  const b64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${LIVE_SHEET_TOKEN_PREFIX}${b64}`;
}

/** Constant-time comparison of two equal-length hex digests. */
function digestsMatch(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function readLiveSheetState(db: any): Promise<LiveSheetState | null> {
  const row = await db
    .prepare(`SELECT value_json FROM site_settings WHERE key = ? LIMIT 1`)
    .bind(LIVE_SHEET_SETTING_KEY)
    .first();
  if (!row?.value_json) return null;
  try {
    const parsed = JSON.parse(String(row.value_json));
    if (!parsed || typeof parsed.tokenHash !== 'string' || parsed.tokenHash.length !== 64) return null;
    return {
      tokenHash: parsed.tokenHash,
      tokenPrefix: String(parsed.tokenPrefix || ''),
      createdAt: String(parsed.createdAt || ''),
      createdBy: String(parsed.createdBy || ''),
      lastUsedAt: parsed.lastUsedAt ? String(parsed.lastUsedAt) : null,
    };
  } catch {
    return null;
  }
}

async function writeLiveSheetState(db: any, state: LiveSheetState, actorId: string | null, nowIso: string) {
  await db
    .prepare(
      `INSERT INTO site_settings (key, value_json, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at`
    )
    .bind(LIVE_SHEET_SETTING_KEY, JSON.stringify(state), actorId, nowIso)
    .run();
}

function toStatus(state: LiveSheetState | null): LiveSheetSyncStatus {
  return {
    active: Boolean(state),
    tokenPrefix: state?.tokenPrefix || null,
    createdAt: state?.createdAt || null,
    lastUsedAt: state?.lastUsedAt || null,
    exportPath: LIVE_SHEET_EXPORT_PATH,
  };
}

export async function getLiveSheetStatus(db: any): Promise<LiveSheetSyncStatus> {
  return toStatus(await readLiveSheetState(db));
}

/** Creates (or replaces) the live sheet token. The plain token is returned once and never stored. */
export async function rotateLiveSheetToken(
  db: any,
  actor: { id?: string; username?: string } | null,
  nowIso: string
): Promise<{ token: string; status: LiveSheetSyncStatus }> {
  const token = generateLiveSheetToken();
  const state: LiveSheetState = {
    tokenHash: await hashLiveSheetToken(token),
    tokenPrefix: token.slice(0, LIVE_SHEET_TOKEN_PREFIX.length + 6),
    createdAt: nowIso,
    createdBy: String(actor?.username || ''),
    lastUsedAt: null,
  };
  await writeLiveSheetState(db, state, actor?.id || null, nowIso);
  return { token, status: toStatus(state) };
}

export async function revokeLiveSheetToken(db: any): Promise<LiveSheetSyncStatus> {
  await db.prepare(`DELETE FROM site_settings WHERE key = ?`).bind(LIVE_SHEET_SETTING_KEY).run();
  return toStatus(null);
}

const liveJson = (data: unknown, status: number): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });

/**
 * GET /api/live-sheet/v1/export with `Authorization: Bearer pzls_...`.
 * The token is only accepted in the header (never a URL parameter, so it can't end up in logs or
 * browser history).
 */
export async function handleLiveSheetExport(request: Request, env: any, nowIso: string): Promise<Response> {
  if (request.method !== 'GET') {
    return liveJson({ ok: false, error: 'Method not allowed.' }, 405);
  }
  if (!env?.DB) {
    return liveJson({ ok: false, error: 'Database unavailable.' }, 503);
  }
  const header = request.headers.get('Authorization') || '';
  const match = /^Bearer\s+(pzls_[A-Za-z0-9_-]{20,100})$/.exec(header.trim());
  const state = await readLiveSheetState(env.DB);
  if (!match || !state) {
    return liveJson({ ok: false, code: 'LIVE_SHEET_UNAUTHORIZED', error: 'Missing, invalid or revoked live sheet token.' }, 401);
  }
  const presentedHash = await hashLiveSheetToken(match[1]);
  if (!digestsMatch(presentedHash, state.tokenHash)) {
    return liveJson({ ok: false, code: 'LIVE_SHEET_UNAUTHORIZED', error: 'Missing, invalid or revoked live sheet token.' }, 401);
  }

  const lastUsedMs = state.lastUsedAt ? Date.parse(state.lastUsedAt) : 0;
  if (!Number.isFinite(lastUsedMs) || Date.parse(nowIso) - lastUsedMs >= LAST_USED_WRITE_INTERVAL_MS) {
    try {
      await writeLiveSheetState(env.DB, { ...state, lastUsedAt: nowIso }, null, nowIso);
    } catch {
      // "Last used" is informational; never fail the export over it.
    }
  }

  const snapshot = await buildDatabaseExport(env.DB, nowIso);
  return liveJson({ ok: true, ...snapshot }, 200);
}
