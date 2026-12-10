/**
 * Prizm Administrator Tools Schema Bootstrapper
 * Idempotently initializes developer tables, admin columns, and owner credentials
 * across fresh environments and incremental D1 migrations.
 */

import {
  PERMANENT_OWNER_USERNAME,
  DEFAULT_ADMIN_USERNAME,
  getDefaultAdminPermissions,
} from '../utils/plans.ts';
import {
  syncStaffPresetBadges,
  syncUserPresetBadge,
} from './moderationHelpers.ts';

const schemaInitMap = new WeakMap<object, Promise<void>>();

interface TableColumnDef {
  name: string;
  definition: string;
}

const USER_V3_COLUMNS: readonly TableColumnDef[] = [
  { name: 'suspended_at', definition: 'TEXT' },
  { name: 'suspended_reason', definition: "TEXT NOT NULL DEFAULT ''" },
  { name: 'suspended_by', definition: 'TEXT' },
];

const USER_V5_COLUMNS: readonly TableColumnDef[] = [
  { name: 'account_status', definition: "TEXT NOT NULL DEFAULT 'active'" },
  { name: 'frozen_at', definition: 'TEXT' },
  { name: 'frozen_reason', definition: "TEXT NOT NULL DEFAULT ''" },
  { name: 'frozen_by', definition: 'TEXT' },
  { name: 'watchlisted_at', definition: 'TEXT' },
  { name: 'watchlisted_reason', definition: "TEXT NOT NULL DEFAULT ''" },
  { name: 'watchlisted_by', definition: 'TEXT' },
  { name: 'e2ee_public_key_json', definition: 'TEXT' },
];

const USER_V6_COLUMNS: readonly TableColumnDef[] = [
  { name: 'e2ee_key_backup_json', definition: 'TEXT' },
];

const DM_V6_COLUMNS: readonly TableColumnDef[] = [
  { name: 'edited_at', definition: 'TEXT' },
  { name: 'deleted_at', definition: 'TEXT' },
];

const ADMIN_USER_V4_COLUMNS: readonly TableColumnDef[] = [
  { name: 'custom_badge', definition: 'TEXT' },
  { name: 'custom_badge_label', definition: 'TEXT' },
];

const POST_V4_COLUMNS: readonly TableColumnDef[] = [
  { name: 'image_data_url', definition: 'TEXT' },
  { name: 'code_snippet', definition: 'TEXT' },
  { name: 'code_language', definition: 'TEXT' },
];

const POST_V5_COLUMNS: readonly TableColumnDef[] = [
  { name: 'style_json', definition: "TEXT NOT NULL DEFAULT '{}'" },
];

const POST_V8_COLUMNS: readonly TableColumnDef[] = [
  { name: 'images_json', definition: "TEXT NOT NULL DEFAULT '[]'" },
  { name: 'file_json', definition: 'TEXT' },
];

// V9: threaded comment replies (mirrors migrations/0009_comment_threads.sql)
const COMMENT_V9_COLUMNS: readonly TableColumnDef[] = [
  { name: 'parent_id', definition: 'TEXT' },
];
const USER_V9_COLUMNS: readonly TableColumnDef[] = [
  { name: 'notifications_seen_at', definition: 'TEXT' },
];
const COMMENT_V9_INDEX ='CREATE INDEX IF NOT EXISTS idx_post_comments_parent ON post_comments(parent_id)';

const DDL_STATEMENTS: readonly string[] = [
  // V10: Developer Marketplace activity log (mirrors migrations/0010_marketplace_activity.sql)
  'CREATE TABLE IF NOT EXISTS marketplace_activity (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  user_id TEXT NOT NULL,\n' +
    '  item_id TEXT NOT NULL,\n' +
    '  action TEXT NOT NULL,\n' +
    '  created_at TEXT NOT NULL\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_marketplace_activity_user_time ON marketplace_activity(user_id, created_at)',
  'CREATE INDEX IF NOT EXISTS idx_marketplace_activity_time ON marketplace_activity(created_at)',
  'CREATE TABLE IF NOT EXISTS marketplace_claims (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  user_id TEXT NOT NULL,\n' +
    '  item_id TEXT NOT NULL,\n' +
    '  project_name TEXT NOT NULL,\n' +
    '  licence_id TEXT NOT NULL,\n' +
    '  claimed_at TEXT NOT NULL\n' +
    ')',
  'CREATE UNIQUE INDEX IF NOT EXISTS idx_marketplace_claims_user_item ON marketplace_claims(user_id, item_id)',
  'CREATE INDEX IF NOT EXISTS idx_marketplace_claims_user_time ON marketplace_claims(user_id, claimed_at)',
  // V11: Prizm AI safety flags (mirrors migrations/0011_ai_safety_flags.sql)
  'CREATE TABLE IF NOT EXISTS ai_safety_flags (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  user_id TEXT,\n' +
    '  category TEXT NOT NULL,\n' +
    '  severity TEXT NOT NULL,\n' +
    '  source TEXT NOT NULL,\n' +
    '  message_text TEXT,\n' +
    '  reply_text TEXT,\n' +
    '  context_json TEXT,\n' +
    '  created_at TEXT NOT NULL\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_ai_safety_flags_user_time ON ai_safety_flags(user_id, created_at)',
  'CREATE INDEX IF NOT EXISTS idx_ai_safety_flags_time ON ai_safety_flags(created_at)',
  'CREATE TABLE IF NOT EXISTS admin_users (\n' +
    '  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,\n' +
    "  role TEXT NOT NULL CHECK (role IN ('owner', 'co_owner', 'admin', 'moderator')),\n" +
    "  permissions_json TEXT NOT NULL DEFAULT '{}',\n" +
    '  granted_by TEXT REFERENCES users(id) ON DELETE SET NULL,\n' +
    "  notes TEXT NOT NULL DEFAULT '',\n" +
    '  custom_badge TEXT,\n' +
    '  custom_badge_label TEXT,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  updated_at TEXT NOT NULL\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users(role)',
  'CREATE TABLE IF NOT EXISTS daily_color_meta (\n' +
    '  id INTEGER PRIMARY KEY CHECK (id = 1),\n' +
    '  reset_at TEXT,\n' +
    '  reset_by TEXT REFERENCES users(id) ON DELETE SET NULL,\n' +
    '  override_pick_date TEXT,\n' +
    '  override_hex TEXT,\n' +
    '  override_name TEXT,\n' +
    '  reset_count INTEGER NOT NULL DEFAULT 0,\n' +
    '  updated_at TEXT NOT NULL\n' +
    ')',
  'CREATE TABLE IF NOT EXISTS announcements (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  author_id TEXT REFERENCES users(id) ON DELETE SET NULL,\n' +
    '  title TEXT NOT NULL,\n' +
    '  body TEXT NOT NULL,\n' +
    "  badge_label TEXT NOT NULL DEFAULT '',\n" +
    "  cta_label TEXT NOT NULL DEFAULT '',\n" +
    "  cta_url TEXT NOT NULL DEFAULT '',\n" +
    "  colors_json TEXT NOT NULL DEFAULT '[]',\n" +
    "  style_json TEXT NOT NULL DEFAULT '{}',\n" +
    '  priority INTEGER NOT NULL DEFAULT 100,\n' +
    '  dismissible INTEGER NOT NULL DEFAULT 0,\n' +
    '  active INTEGER NOT NULL DEFAULT 1,\n' +
    '  starts_at TEXT,\n' +
    '  expires_at TEXT,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  updated_at TEXT NOT NULL\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_announcements_active_priority ON announcements(active, priority DESC, updated_at DESC)',
  'CREATE TABLE IF NOT EXISTS admin_audit_logs (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  actor_user_id TEXT NOT NULL,\n' +
    '  actor_username TEXT NOT NULL,\n' +
    '  action TEXT NOT NULL,\n' +
    '  target_type TEXT NOT NULL,\n' +
    '  target_id TEXT NOT NULL,\n' +
    "  details_json TEXT NOT NULL DEFAULT '{}',\n" +
    '  created_at TEXT NOT NULL\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON admin_audit_logs(created_at DESC)',
  'CREATE TABLE IF NOT EXISTS site_settings (\n' +
    '  key TEXT PRIMARY KEY,\n' +
    "  value_json TEXT NOT NULL DEFAULT '{}',\n" +
    '  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,\n' +
    '  updated_at TEXT NOT NULL\n' +
    ')',
  'CREATE TABLE IF NOT EXISTS developer_purchases (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  user_id TEXT NOT NULL,\n' +
    '  item_id TEXT NOT NULL,\n' +
    '  price_cents INTEGER NOT NULL,\n' +
    '  stripe_session_id TEXT,\n' +
    '  stripe_payment_intent_id TEXT,\n' +
    "  status TEXT NOT NULL DEFAULT 'paid',\n" +
    '  created_at TEXT NOT NULL\n' +
    ')',
  'CREATE UNIQUE INDEX IF NOT EXISTS idx_dev_purchases_user_item ON developer_purchases(user_id, item_id)',
  'CREATE INDEX IF NOT EXISTS idx_dev_purchases_pi ON developer_purchases(stripe_payment_intent_id)',
  'CREATE TABLE IF NOT EXISTS developer_ide_drafts (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  user_id TEXT NOT NULL,\n' +
    "  item_id TEXT NOT NULL DEFAULT '__scratch__',\n" +
    "  mode TEXT NOT NULL DEFAULT 'web',\n" +
    '  files_json TEXT NOT NULL,\n' +
    '  updated_at TEXT NOT NULL\n' +
    ')',
  'CREATE UNIQUE INDEX IF NOT EXISTS idx_dev_drafts_user_item ON developer_ide_drafts(user_id, item_id)',
  'CREATE TABLE IF NOT EXISTS friend_requests (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  sender_id TEXT NOT NULL,\n' +
    '  recipient_id TEXT NOT NULL,\n' +
    "  status TEXT NOT NULL DEFAULT 'pending',\n" +
    '  created_at TEXT NOT NULL,\n' +
    '  responded_at TEXT\n' +
    ')',
  'CREATE UNIQUE INDEX IF NOT EXISTS idx_friend_req_pair ON friend_requests(sender_id, recipient_id)',
  'CREATE INDEX IF NOT EXISTS idx_friend_req_recipient ON friend_requests(recipient_id, status)',
  // V5 Tables
  'CREATE TABLE IF NOT EXISTS badges (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  slug TEXT NOT NULL UNIQUE,\n' +
    '  name TEXT NOT NULL,\n' +
    "  description TEXT NOT NULL DEFAULT '',\n" +
    "  svg_markup TEXT NOT NULL DEFAULT '',\n" +
    "  icon_name TEXT NOT NULL DEFAULT 'award',\n" +
    "  color_hex TEXT NOT NULL DEFAULT '#8B75C9',\n" +
    "  bg_hex TEXT NOT NULL DEFAULT '#1F1B2E',\n" +
    '  rank INTEGER NOT NULL DEFAULT 100,\n' +
    '  is_system INTEGER NOT NULL DEFAULT 0,\n' +
    '  created_by TEXT,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  updated_at TEXT NOT NULL\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_badges_rank ON badges(rank ASC, created_at ASC)',
  'CREATE TABLE IF NOT EXISTS user_badges (\n' +
    '  user_id TEXT NOT NULL,\n' +
    '  badge_id TEXT NOT NULL,\n' +
    '  custom_label TEXT,\n' +
    '  assigned_by TEXT,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  PRIMARY KEY (user_id, badge_id)\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_user_badges_user ON user_badges(user_id, created_at ASC)',
  'CREATE TABLE IF NOT EXISTS site_updates (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    "  version TEXT NOT NULL DEFAULT '',\n" +
    "  category TEXT NOT NULL DEFAULT 'release',\n" +
    '  title TEXT NOT NULL,\n' +
    '  summary_what TEXT NOT NULL,\n' +
    '  happened_at TEXT NOT NULL,\n' +
    '  author_id TEXT,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  updated_at TEXT NOT NULL\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_site_updates_happened ON site_updates(happened_at DESC, created_at DESC)',
  'CREATE TABLE IF NOT EXISTS post_comments (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  post_id TEXT NOT NULL,\n' +
    '  author_id TEXT NOT NULL,\n' +
    '  body TEXT NOT NULL,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  updated_at TEXT NOT NULL\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_post_comments_post ON post_comments(post_id, created_at ASC)',
  'CREATE TABLE IF NOT EXISTS comment_likes (\n' +
    '  comment_id TEXT NOT NULL,\n' +
    '  user_id TEXT NOT NULL,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  PRIMARY KEY (comment_id, user_id)\n' +
    ')',
  'CREATE TABLE IF NOT EXISTS direct_messages (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  conversation_key TEXT NOT NULL,\n' +
    '  sender_id TEXT NOT NULL,\n' +
    '  recipient_id TEXT NOT NULL,\n' +
    '  is_request INTEGER NOT NULL DEFAULT 0,\n' +
    "  request_status TEXT NOT NULL DEFAULT 'accepted',\n" +
    '  encrypted_payload_json TEXT NOT NULL,\n' +
    '  sender_pub_jwk TEXT NOT NULL,\n' +
    '  recipient_pub_jwk TEXT,\n' +
    '  iv TEXT NOT NULL,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  read_at TEXT\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_dm_conv_created ON direct_messages(conversation_key, created_at ASC)',
  'CREATE INDEX IF NOT EXISTS idx_dm_recipient_req ON direct_messages(recipient_id, request_status, created_at DESC)',
  'CREATE INDEX IF NOT EXISTS idx_dm_sender ON direct_messages(sender_id, created_at DESC)',
  'CREATE TABLE IF NOT EXISTS admin_notifications (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  kind TEXT NOT NULL,\n' +
    '  actor_user_id TEXT,\n' +
    "  actor_username TEXT NOT NULL DEFAULT '',\n" +
    "  target_type TEXT NOT NULL DEFAULT '',\n" +
    "  target_id TEXT NOT NULL DEFAULT '',\n" +
    '  summary TEXT NOT NULL,\n' +
    "  details_json TEXT NOT NULL DEFAULT '{}',\n" +
    '  is_read INTEGER NOT NULL DEFAULT 0,\n' +
    '  created_at TEXT NOT NULL\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_admin_notif_created ON admin_notifications(is_read, created_at DESC)',
  'CREATE TABLE IF NOT EXISTS banned_identifiers (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  kind TEXT NOT NULL,\n' +
    '  normalized_value TEXT NOT NULL,\n' +
    "  reason TEXT NOT NULL DEFAULT '',\n" +
    '  banned_by TEXT,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  UNIQUE(kind, normalized_value)\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_banned_lookup ON banned_identifiers(kind, normalized_value)',
  'CREATE TABLE IF NOT EXISTS flagged_username_keywords (\n' +
    '  id TEXT PRIMARY KEY,\n' +
    '  keyword TEXT NOT NULL UNIQUE,\n' +
    '  source_username TEXT NOT NULL,\n' +
    '  source_status TEXT NOT NULL,\n' +
    '  source_user_id TEXT,\n' +
    "  extracted_by TEXT NOT NULL DEFAULT 'gemini',\n" +
    "  notes TEXT NOT NULL DEFAULT '',\n" +
    '  created_by TEXT,\n' +
    '  created_at TEXT NOT NULL\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_flagged_kw ON flagged_username_keywords(keyword)',
  'CREATE TABLE IF NOT EXISTS user_follows (\n' +
    '  follower_id TEXT NOT NULL,\n' +
    '  following_id TEXT NOT NULL,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  PRIMARY KEY (follower_id, following_id)\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_follows_follower ON user_follows(follower_id)',
  'CREATE INDEX IF NOT EXISTS idx_follows_following ON user_follows(following_id)',
  'CREATE TABLE IF NOT EXISTS dm_thread_states (\n' +
    '  user_id TEXT NOT NULL,\n' +
    '  peer_id TEXT NOT NULL,\n' +
    '  cleared_before_at TEXT,\n' +
    '  deleted_at TEXT,\n' +
    "  retention_mode TEXT NOT NULL DEFAULT 'never',\n" +
    '  last_viewed_at TEXT,\n' +
    '  updated_at TEXT NOT NULL,\n' +
    '  PRIMARY KEY (user_id, peer_id)\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_dm_thread_state_user ON dm_thread_states(user_id)',
  // V8: Direct Message emoji reactions
  'CREATE TABLE IF NOT EXISTS dm_reactions (\n' +
    '  message_id TEXT NOT NULL,\n' +
    '  user_id TEXT NOT NULL,\n' +
    '  emoji TEXT NOT NULL,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  PRIMARY KEY (message_id, user_id, emoji)\n' +
    ')',
  'CREATE INDEX IF NOT EXISTS idx_dm_reactions_message ON dm_reactions(message_id)',
];

/**
 * Idempotently ensure required columns exist on an existing table.
 */
async function ensureTableColumns(
  db: any,
  tableName: string,
  columns: readonly TableColumnDef[]
): Promise<void> {
  const existingCols = new Set<string>();
  let inspected = false;
  try {
    const tableInfo = await db.prepare(`PRAGMA table_info(${tableName})`).all();
    const rows = Array.isArray(tableInfo) ? tableInfo : (tableInfo?.results ?? []);
    if (rows.length > 0) {
      inspected = true;
      for (const row of rows) {
        if (row && typeof row.name === 'string') {
          existingCols.add(row.name.toLowerCase());
        }
      }
    }
  } catch {
    inspected = false;
  }

  for (const col of columns) {
    if (inspected && existingCols.has(col.name.toLowerCase())) {
      continue;
    }
    try {
      await db.prepare(`ALTER TABLE ${tableName} ADD COLUMN ${col.name} ${col.definition}`).run();
    } catch {
      // Safe ignore if column already exists or mock D1
    }
  }
}

/**
 * V7: allow the 'co_owner' role. SQLite cannot alter a CHECK constraint in place, so when the
 * existing admin_users table still has the old ('owner','admin','moderator') constraint, rebuild
 * it (copy rows -> drop -> rename). Mirrors migrations/0007_co_owner_role.sql so Co-Owners work
 * even if that migration was never run in the D1 console.
 */
export const ADMIN_USERS_V7_REBUILD_STATEMENTS: readonly string[] = [
  'DROP TABLE IF EXISTS admin_users_v7',
  'CREATE TABLE admin_users_v7 (\n' +
    '  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,\n' +
    "  role TEXT NOT NULL CHECK (role IN ('owner', 'co_owner', 'admin', 'moderator')),\n" +
    "  permissions_json TEXT NOT NULL DEFAULT '{}',\n" +
    '  granted_by TEXT REFERENCES users(id) ON DELETE SET NULL,\n' +
    "  notes TEXT NOT NULL DEFAULT '',\n" +
    '  custom_badge TEXT,\n' +
    '  custom_badge_label TEXT,\n' +
    '  created_at TEXT NOT NULL,\n' +
    '  updated_at TEXT NOT NULL\n' +
    ')',
  'INSERT INTO admin_users_v7 (user_id, role, permissions_json, granted_by, notes, custom_badge, custom_badge_label, created_at, updated_at) ' +
    'SELECT user_id, role, permissions_json, granted_by, notes, custom_badge, custom_badge_label, created_at, updated_at FROM admin_users',
  'DROP TABLE admin_users',
  'ALTER TABLE admin_users_v7 RENAME TO admin_users',
  'CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users(role)',
];

async function upgradeAdminRoleConstraint(db: any): Promise<void> {
  try {
    const row = await db
      .prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'admin_users' LIMIT 1`)
      .first();
    const ddl = typeof row?.sql === 'string' ? row.sql : '';
    if (!ddl || ddl.includes('co_owner')) return;
    const statements = ADMIN_USERS_V7_REBUILD_STATEMENTS.map((sql) => db.prepare(sql));
    if (typeof db.batch === 'function') {
      // D1 runs a batch as one transaction, so a failure leaves the original table untouched.
      await db.batch(statements);
    } else {
      for (const stmt of statements) {
        await stmt.run();
      }
    }
  } catch {
    // Another isolate may have upgraded it concurrently, or this is a mock D1 — safe to ignore.
  }
}

/**
 * Idempotently normalize legacy one-way friends rows into pending friend_requests
 * while preserving existing mutual (A,B)+(B,A) friendships untouched.
 */
async function normalizeLegacyFriends(db: any): Promise<void> {
  try {
    await db
      .prepare(
        `INSERT OR IGNORE INTO friend_requests (id, sender_id, recipient_id, status, created_at)
SELECT 'fr_mig_' || f.user_id || '_' || f.friend_id, f.user_id, f.friend_id, 'pending', f.created_at
FROM friends f
WHERE NOT EXISTS (
  SELECT 1 FROM friends f2 WHERE f2.user_id = f.friend_id AND f2.friend_id = f.user_id
)`
      )
      .run();
    await db
      .prepare(
        `DELETE FROM friends
WHERE NOT EXISTS (
  SELECT 1 FROM friends f2 WHERE f2.user_id = friends.friend_id AND f2.friend_id = friends.user_id
)`
      )
      .run();
  } catch {
    // Safe ignore if friends table absent or mock D1
  }
}

const COLUMN_UPGRADES: readonly { table: string; columns: readonly TableColumnDef[] }[] = [
  { table: 'users', columns: [...USER_V3_COLUMNS, ...USER_V5_COLUMNS, ...USER_V6_COLUMNS, ...USER_V9_COLUMNS] },
  { table: 'admin_users', columns: ADMIN_USER_V4_COLUMNS },
  { table: 'posts', columns: [...POST_V4_COLUMNS, ...POST_V5_COLUMNS, ...POST_V8_COLUMNS] },
  { table: 'direct_messages', columns: DM_V6_COLUMNS },
  { table: 'post_comments', columns: COMMENT_V9_COLUMNS },
];

/**
 * Fast path for real D1: send every CREATE ... IF NOT EXISTS plus the column checks as ONE batch
 * (one network round trip instead of ~50 sequential ones), then add only the columns that are
 * actually missing. Returns false when batching is unavailable or fails, so the caller falls back
 * to the original statement-by-statement path.
 */
async function runBatchedSchemaInit(db: any): Promise<boolean> {
  if (typeof db.batch !== 'function') return false;
  let results: any[];
  try {
    results = await db.batch([
      ...DDL_STATEMENTS.map((sql) => db.prepare(sql)),
      ...COLUMN_UPGRADES.map((u) => db.prepare(`PRAGMA table_info(${u.table})`)),
    ]);
  } catch {
    return false;
  }
  if (!Array.isArray(results) || results.length !== DDL_STATEMENTS.length + COLUMN_UPGRADES.length) {
    return false;
  }
  const pragmaResults = results.slice(DDL_STATEMENTS.length);
  const alters: string[] = [];
  for (let i = 0; i < COLUMN_UPGRADES.length; i++) {
    const rows = Array.isArray(pragmaResults[i]?.results) ? pragmaResults[i].results : [];
    if (rows.length === 0) return false; // couldn't inspect: use the careful path
    const existing = new Set(rows.map((r: any) => String(r?.name || '').toLowerCase()));
    for (const col of COLUMN_UPGRADES[i].columns) {
      if (!existing.has(col.name.toLowerCase())) {
        alters.push(`ALTER TABLE ${COLUMN_UPGRADES[i].table} ADD COLUMN ${col.name} ${col.definition}`);
      }
    }
  }
  for (const sql of alters) {
    try {
      await db.prepare(sql).run();
    } catch {
      // Another isolate may have added it concurrently
    }
  }
  try {
    await db.prepare(COMMENT_V9_INDEX).run();
  } catch {
    // Index is an optimization only
  }
  return true;
}

async function runSchemaInit(db: any, nowIso: string): Promise<void> {
  if (await runBatchedSchemaInit(db)) {
    // Independent steps run side by side; staff badges need the admin rows, so they go last.
    await Promise.all([upgradeAdminRoleConstraint(db), normalizeLegacyFriends(db)]);
    await Promise.all([syncPermanentOwnerAdminRow(db, nowIso), syncDefaultTeamAdminRows(db, nowIso)]);
    await syncStaffPresetBadges(db, nowIso);
    return;
  }

  // 1. Conditionally add missing V3/V5/V6 columns to users
  await ensureTableColumns(db, 'users', USER_V3_COLUMNS);
  await ensureTableColumns(db, 'users', USER_V5_COLUMNS);
  await ensureTableColumns(db, 'users', USER_V6_COLUMNS);
  await ensureTableColumns(db, 'users', USER_V9_COLUMNS);

  // 2. Execute idempotent CREATE TABLE & CREATE INDEX statements (V3 + V4 + V5 + V6)
  for (const statement of DDL_STATEMENTS) {
    try {
      await db.prepare(statement).run();
    } catch {
      // Safe ignore if already exists or mock D1
    }
  }

  // 3. Conditionally add missing V4/V5/V6 columns to admin_users, posts, and direct_messages
  await ensureTableColumns(db, 'admin_users', ADMIN_USER_V4_COLUMNS);
  await ensureTableColumns(db, 'posts', POST_V4_COLUMNS);
  await ensureTableColumns(db, 'posts', POST_V5_COLUMNS);
  await ensureTableColumns(db, 'posts', POST_V8_COLUMNS);
  await ensureTableColumns(db, 'direct_messages', DM_V6_COLUMNS);
  await ensureTableColumns(db, 'post_comments', COMMENT_V9_COLUMNS);
  try {
    await db.prepare(COMMENT_V9_INDEX).run();
  } catch {
    // Index is an optimization only
  }

  // 3b. V7: widen admin_users.role to allow 'co_owner' (after V4 columns exist so the copy is complete)
  await upgradeAdminRoleConstraint(db);

  // 4. Normalize legacy unreciprocated one-way friends rows to pending friend_requests
  await normalizeLegacyFriends(db);

  // 5. Sync permanent owner admin row
  await syncPermanentOwnerAdminRow(db, nowIso);

  // 6. Sync default team admin rows (@genai)
  await syncDefaultTeamAdminRows(db, nowIso);

  // 7. Seed preset badges and sync staff/team preset badges (respecting opt-outs)
  await syncStaffPresetBadges(db, nowIso);
}

/**
 * Ensure all Administrator Tools tables, columns, and owner admin records exist.
 * Uses a WeakMap keyed by db instance to run at most once per isolate.
 */
export async function ensureDeveloperSchema(
  db: any,
  nowIso: string = new Date().toISOString()
): Promise<void> {
  if (!db || typeof db.prepare !== 'function') {
    return;
  }

  if (typeof db === 'object') {
    const existing = schemaInitMap.get(db);
    if (existing) {
      return existing;
    }
  }

  const initPromise = (async () => {
    try {
      await runSchemaInit(db, nowIso);
    } catch (err) {
      if (typeof db === 'object') {
        schemaInitMap.delete(db);
      }
      throw err;
    }
  })();

  if (typeof db === 'object') {
    schemaInitMap.set(db, initPromise);
  }

  return initPromise;
}

/**
 * Sync the permanent owner admin row in admin_users if @ghostrider279 exists in users table.
 * Runs on every Owner request, so the upsert only writes (and bumps updated_at) when the row is
 * actually out of date — otherwise the live badge-revision check would see a "change" every poll
 * and refresh every open page.
 * Preserves empty initial database state if no user row exists yet.
 */
export async function syncPermanentOwnerAdminRow(
  db: any,
  nowIso: string = new Date().toISOString()
): Promise<void> {
  if (!db || typeof db.prepare !== 'function') {
    return;
  }

  const normalizedOwner = PERMANENT_OWNER_USERNAME.toLowerCase().trim();
  const ownerUser = await db
    .prepare(`SELECT id FROM users WHERE LOWER(username) = ? LIMIT 1`)
    .bind(normalizedOwner)
    .first();

  if (!ownerUser || !ownerUser.id) {
    return;
  }

  const permissionsJson = JSON.stringify(getDefaultAdminPermissions('owner'));

  await db
    .prepare(
      `INSERT INTO admin_users (user_id, role, permissions_json, granted_by, notes, created_at, updated_at) VALUES (?, 'owner', ?, ?, 'Permanent Prizm owner', ?, ?) ON CONFLICT(user_id) DO UPDATE SET role = 'owner', permissions_json = excluded.permissions_json, updated_at = excluded.updated_at WHERE admin_users.role <> 'owner' OR admin_users.permissions_json <> excluded.permissions_json`
    )
    .bind(ownerUser.id, permissionsJson, ownerUser.id, nowIso, nowIso)
    .run();

  await syncUserPresetBadge(
    db,
    ownerUser.id,
    { role: 'owner', isOwner: true },
    nowIso,
    { removeOtherRolePresets: false }
  );
}

/**
 * One-time auto-seed of @genai into admin_users if @genai exists in users table.
 * Uses site_settings marker 'seeded_default_admin_genai' so Owner changes/removals
 * are permanently preserved and fresh empty databases remain at 0 rows.
 */
export async function syncDefaultTeamAdminRows(
  db: any,
  nowIso: string = new Date().toISOString()
): Promise<void> {
  if (!db || typeof db.prepare !== 'function') {
    return;
  }

  const normalizedAdmin = DEFAULT_ADMIN_USERNAME.toLowerCase().trim();
  const genaiUser = await db
    .prepare(`SELECT id FROM users WHERE LOWER(username) = ? LIMIT 1`)
    .bind(normalizedAdmin)
    .first();

  if (!genaiUser || !genaiUser.id) {
    return;
  }

  const marker = await db
    .prepare(`SELECT value_json FROM site_settings WHERE key = 'seeded_default_admin_genai' LIMIT 1`)
    .first();

  if (marker) {
    return;
  }

  const existingAdmin = await db
    .prepare(`SELECT user_id FROM admin_users WHERE user_id = ? LIMIT 1`)
    .bind(genaiUser.id)
    .first();

  if (!existingAdmin) {
    const permissionsJson = JSON.stringify(getDefaultAdminPermissions('admin'));
    await db
      .prepare(
        `INSERT INTO admin_users (user_id, role, permissions_json, granted_by, notes, created_at, updated_at) VALUES (?, 'admin', ?, NULL, 'Auto-seeded default Prizm Admin (@genai)', ?, ?)`
      )
      .bind(genaiUser.id, permissionsJson, nowIso, nowIso)
      .run();

    await syncUserPresetBadge(
      db,
      genaiUser.id,
      { role: 'admin', isAdmin: true },
      nowIso,
      { removeOtherRolePresets: false }
    );
  }

  await db
    .prepare(
      `INSERT INTO site_settings (key, value_json, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO NOTHING`
    )
    .bind('seeded_default_admin_genai', JSON.stringify({ seededAt: nowIso, userId: genaiUser.id }), null, nowIso)
    .run();
}
