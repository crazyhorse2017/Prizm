-- 0011: Prizm AI safety flags (owner decision 2026-12-10). Only flagged chat messages are saved, for 90 days
-- (the Worker prunes older rows). Self-harm rows keep no text. user_id is NULL for signed-out visitors.
-- Run once in the D1 console (src/worker/schema.ts also creates this table automatically at runtime).
CREATE TABLE IF NOT EXISTS ai_safety_flags (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  category TEXT NOT NULL,
  severity TEXT NOT NULL,
  source TEXT NOT NULL,
  message_text TEXT,
  reply_text TEXT,
  context_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_safety_flags_user_time ON ai_safety_flags(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_safety_flags_time ON ai_safety_flags(created_at);
