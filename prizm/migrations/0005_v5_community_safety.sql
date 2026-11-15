-- Prizm V5 Migration: Custom Badges & Ranking, Updates Log, E2EE Messaging,
-- Comments & Likes, Custom Styled Admin/Mod Posts, User Watchlist & Notifications,
-- Three-Tier Moderation (Freeze / Suspend / Ban), and AI Username Keyword Guard.

ALTER TABLE users ADD COLUMN account_status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE users ADD COLUMN frozen_at TEXT;
ALTER TABLE users ADD COLUMN frozen_reason TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN frozen_by TEXT;
ALTER TABLE users ADD COLUMN watchlisted_at TEXT;
ALTER TABLE users ADD COLUMN watchlisted_reason TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN watchlisted_by TEXT;
ALTER TABLE users ADD COLUMN e2ee_public_key_json TEXT;

ALTER TABLE posts ADD COLUMN style_json TEXT NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS badges (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  svg_markup TEXT NOT NULL DEFAULT '',
  icon_name TEXT NOT NULL DEFAULT 'award',
  color_hex TEXT NOT NULL DEFAULT '#8B75C9',
  bg_hex TEXT NOT NULL DEFAULT '#1F1B2E',
  rank INTEGER NOT NULL DEFAULT 100,
  is_system INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_badges_rank ON badges(rank ASC, created_at ASC);

CREATE TABLE IF NOT EXISTS user_badges (
  user_id TEXT NOT NULL,
  badge_id TEXT NOT NULL,
  custom_label TEXT,
  assigned_by TEXT,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, badge_id)
);

CREATE INDEX IF NOT EXISTS idx_user_badges_user ON user_badges(user_id, created_at ASC);

CREATE TABLE IF NOT EXISTS site_updates (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'release',
  title TEXT NOT NULL,
  summary_what TEXT NOT NULL,
  happened_at TEXT NOT NULL,
  author_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_site_updates_happened ON site_updates(happened_at DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS post_comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  author_id TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_post_comments_post ON post_comments(post_id, created_at ASC);

CREATE TABLE IF NOT EXISTS comment_likes (
  comment_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (comment_id, user_id)
);

CREATE TABLE IF NOT EXISTS direct_messages (
  id TEXT PRIMARY KEY,
  conversation_key TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  is_request INTEGER NOT NULL DEFAULT 0,
  request_status TEXT NOT NULL DEFAULT 'accepted',
  encrypted_payload_json TEXT NOT NULL,
  sender_pub_jwk TEXT NOT NULL,
  recipient_pub_jwk TEXT,
  iv TEXT NOT NULL,
  created_at TEXT NOT NULL,
  read_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_dm_conv_created ON direct_messages(conversation_key, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_dm_recipient_req ON direct_messages(recipient_id, request_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dm_sender ON direct_messages(sender_id, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_notifications (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  actor_user_id TEXT,
  actor_username TEXT NOT NULL DEFAULT '',
  target_type TEXT NOT NULL DEFAULT '',
  target_id TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_notif_created ON admin_notifications(is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS banned_identifiers (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  normalized_value TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  banned_by TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(kind, normalized_value)
);

CREATE INDEX IF NOT EXISTS idx_banned_lookup ON banned_identifiers(kind, normalized_value);

CREATE TABLE IF NOT EXISTS flagged_username_keywords (
  id TEXT PRIMARY KEY,
  keyword TEXT NOT NULL UNIQUE,
  source_username TEXT NOT NULL,
  source_status TEXT NOT NULL,
  source_user_id TEXT,
  extracted_by TEXT NOT NULL DEFAULT 'gemini',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_flagged_kw ON flagged_username_keywords(keyword);
