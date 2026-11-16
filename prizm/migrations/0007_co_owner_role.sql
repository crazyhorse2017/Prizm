-- Prizm V7 Migration: add the Co-Owner staff role.
-- Co-Owners get Admin Unlimited perks and every owner right (only the Owner can appoint them).
-- SQLite cannot alter a CHECK constraint in place, so admin_users is rebuilt with the wider
-- role list and every existing row is copied across unchanged.
-- (The worker also performs this upgrade automatically on startup if it has not been run.)

DROP TABLE IF EXISTS admin_users_v7;

CREATE TABLE admin_users_v7 (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'co_owner', 'admin', 'moderator')),
  permissions_json TEXT NOT NULL DEFAULT '{}',
  granted_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT NOT NULL DEFAULT '',
  custom_badge TEXT,
  custom_badge_label TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT INTO admin_users_v7 (user_id, role, permissions_json, granted_by, notes, custom_badge, custom_badge_label, created_at, updated_at)
SELECT user_id, role, permissions_json, granted_by, notes, custom_badge, custom_badge_label, created_at, updated_at FROM admin_users;

DROP TABLE admin_users;

ALTER TABLE admin_users_v7 RENAME TO admin_users;

CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users(role);
