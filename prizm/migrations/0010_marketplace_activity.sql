-- 0010: Developer Marketplace activity log and Pro allowance claims (bulk-download detection, owner decision 2026-12-10).
-- One row per view, IDE open, download or copy of an item's code. Rows older than 3 days are pruned
-- by the Worker as new ones arrive. Run once in the D1 console (src/worker/schema.ts also creates
-- this table automatically at runtime if this was never run).
CREATE TABLE IF NOT EXISTS marketplace_activity (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_marketplace_activity_user_time ON marketplace_activity(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_marketplace_activity_time ON marketplace_activity(created_at);
-- Items a Pro member added to their library with the monthly allowance (5 in any 30 days). A claim is
-- permanent: the item stays unlocked after Pro ends. project_name is the project registered for the licence.
CREATE TABLE IF NOT EXISTS marketplace_claims (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  project_name TEXT NOT NULL,
  licence_id TEXT NOT NULL,
  claimed_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_marketplace_claims_user_item ON marketplace_claims(user_id, item_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_claims_user_time ON marketplace_claims(user_id, claimed_at);
