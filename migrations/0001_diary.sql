CREATE TABLE IF NOT EXISTS diary_entries (
  id TEXT PRIMARY KEY,
  diary_date TEXT NOT NULL,
  content TEXT NOT NULL,
  version INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  write_nonce TEXT NOT NULL,
  backed_version INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS diary_order ON diary_entries(deleted, diary_date DESC, created_at DESC, id DESC);
CREATE TABLE IF NOT EXISTS diary_images (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES diary_entries(id),
  mime TEXT NOT NULL,
  position INTEGER NOT NULL,
  data BLOB NOT NULL,
  size INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS diary_images_entry ON diary_images(entry_id, position);
CREATE TABLE IF NOT EXISTS diary_sessions (token_hash TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS diary_login_limits (key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS diary_backup_jobs (
  entry_id TEXT PRIMARY KEY REFERENCES diary_entries(id),
  version INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_at INTEGER NOT NULL DEFAULT 0,
  error TEXT
);
CREATE TABLE IF NOT EXISTS diary_backup_files (entry_id TEXT PRIMARY KEY, paths TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS diary_locks (name TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL);
