PRAGMA foreign_keys = ON;

ALTER TABLE admin_users ADD COLUMN custom_badge TEXT;
ALTER TABLE admin_users ADD COLUMN custom_badge_label TEXT;

ALTER TABLE posts ADD COLUMN image_data_url TEXT;
ALTER TABLE posts ADD COLUMN code_snippet TEXT;
ALTER TABLE posts ADD COLUMN code_language TEXT;

CREATE TABLE IF NOT EXISTS developer_purchases (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  stripe_session_id TEXT,
  stripe_payment_intent_id TEXT,
  status TEXT NOT NULL DEFAULT 'paid',
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_dev_purchases_user_item ON developer_purchases(user_id, item_id);
CREATE INDEX IF NOT EXISTS idx_dev_purchases_pi ON developer_purchases(stripe_payment_intent_id);

CREATE TABLE IF NOT EXISTS developer_ide_drafts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  item_id TEXT NOT NULL DEFAULT '__scratch__',
  mode TEXT NOT NULL DEFAULT 'web',
  files_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_dev_drafts_user_item ON developer_ide_drafts(user_id, item_id);

CREATE TABLE IF NOT EXISTS friend_requests (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  responded_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_friend_req_pair ON friend_requests(sender_id, recipient_id);
CREATE INDEX IF NOT EXISTS idx_friend_req_recipient ON friend_requests(recipient_id, status);

INSERT OR IGNORE INTO friend_requests (id, sender_id, recipient_id, status, created_at)
SELECT 'fr_mig_' || f.user_id || '_' || f.friend_id, f.user_id, f.friend_id, 'pending', f.created_at
FROM friends f
WHERE NOT EXISTS (
  SELECT 1 FROM friends f2 WHERE f2.user_id = f.friend_id AND f2.friend_id = f.user_id
);

DELETE FROM friends
WHERE NOT EXISTS (
  SELECT 1 FROM friends f2 WHERE f2.user_id = friends.friend_id AND f2.friend_id = friends.user_id
);
