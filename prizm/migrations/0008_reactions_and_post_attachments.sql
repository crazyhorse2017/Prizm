-- Prizm V8 Migration: Direct Message reactions + multi-image / file attachments on Community Posts.
-- (The worker also applies these automatically on startup via src/worker/schema.ts.)

-- Per-user emoji reactions on direct messages. Message contents stay end-to-end encrypted;
-- reactions are plain emoji metadata (like post likes). A user may add several different emoji
-- to one message, but each (message, user, emoji) pair only once.
CREATE TABLE IF NOT EXISTS dm_reactions (
  message_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  emoji TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (message_id, user_id, emoji)
);

CREATE INDEX IF NOT EXISTS idx_dm_reactions_message ON dm_reactions(message_id);

-- Community posts: up to 5 images (JSON array of image data URLs) and 1 non-image file
-- (JSON object { name, mimeType, size, dataUrl }). image_data_url keeps the first image for
-- backwards compatibility.
ALTER TABLE posts ADD COLUMN images_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE posts ADD COLUMN file_json TEXT;
