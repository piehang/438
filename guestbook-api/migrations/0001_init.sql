CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  topic TEXT NOT NULL CHECK (length(topic) BETWEEN 1 AND 40),
  content TEXT NOT NULL CHECK (length(content) BETWEEN 1 AND 1000),
  likes INTEGER NOT NULL DEFAULT 0 CHECK (likes >= 0),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_created_id
  ON messages(created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS message_likes (
  message_id INTEGER NOT NULL,
  visitor_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (message_id, visitor_hash),
  FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rate_limits (
  ip_hash TEXT NOT NULL,
  window_key TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (ip_hash, window_key)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_updated_at
  ON rate_limits(updated_at);
