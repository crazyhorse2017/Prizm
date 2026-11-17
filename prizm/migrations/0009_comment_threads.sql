-- 0009: threaded comment replies + community notifications.
-- A comment with parent_id = NULL is a top-level comment on the post; otherwise it replies to
-- another comment on the same post. users.notifications_seen_at marks when the user last opened
-- their notifications (everything newer counts as unread). Run once in the D1 console
-- (src/worker/schema.ts also adds these columns automatically at runtime if this was never run).
ALTER TABLE post_comments ADD COLUMN parent_id TEXT;
CREATE INDEX IF NOT EXISTS idx_post_comments_parent ON post_comments(parent_id);
ALTER TABLE users ADD COLUMN notifications_seen_at TEXT;
