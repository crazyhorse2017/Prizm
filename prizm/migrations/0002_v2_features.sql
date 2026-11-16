PRAGMA foreign_keys = ON;

ALTER TABLE users ADD COLUMN plan_tier TEXT NOT NULL DEFAULT 'free';
ALTER TABLE users ADD COLUMN preferences_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE users ADD COLUMN premium_expires_at TEXT;

CREATE TABLE IF NOT EXISTS daily_color_history (
  pick_date TEXT PRIMARY KEY,
  hex TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_daily_color_hex_date ON daily_color_history(hex, pick_date DESC);

CREATE TABLE IF NOT EXISTS ai_daily_usage (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  usage_date TEXT NOT NULL,
  credits_used INTEGER NOT NULL DEFAULT 0,
  mood_uses INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, usage_date)
);

CREATE TABLE IF NOT EXISTS saved_payment_methods (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  method_type TEXT NOT NULL DEFAULT 'card',
  label TEXT NOT NULL DEFAULT '',
  brand TEXT NOT NULL DEFAULT 'Card',
  last4 TEXT,
  exp_month TEXT,
  exp_year TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_saved_payment_methods_user ON saved_payment_methods(user_id, created_at DESC);
