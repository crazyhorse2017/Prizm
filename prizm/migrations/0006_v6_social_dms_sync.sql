-- Prizm V6 Migration: Account-Synced E2EE Key Backup, Followers Graph,
-- DM Per-User Clear/Delete/Retention States, and 15-Minute DM Edit/Delete Columns.

ALTER TABLE users ADD COLUMN e2ee_key_backup_json TEXT;

ALTER TABLE direct_messages ADD COLUMN edited_at TEXT;
ALTER TABLE direct_messages ADD COLUMN deleted_at TEXT;

CREATE TABLE IF NOT EXISTS user_follows (
  follower_id TEXT NOT NULL,
  following_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (follower_id, following_id)
);

CREATE INDEX IF NOT EXISTS idx_user_follows_follower ON user_follows(follower_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_follows_following ON user_follows(following_id, created_at DESC);

CREATE TABLE IF NOT EXISTS dm_thread_states (
  user_id TEXT NOT NULL,
  conversation_key TEXT NOT NULL,
  cleared_before_at TEXT,
  deleted_at TEXT,
  retention_mode TEXT NOT NULL DEFAULT 'never',
  last_viewed_at TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, conversation_key)
);

CREATE INDEX IF NOT EXISTS idx_dm_thread_states_user ON dm_thread_states(user_id, updated_at DESC);
