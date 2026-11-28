-- Favors between two users with mobile-focused idempotency support
CREATE TABLE IF NOT EXISTS favors (
  id TEXT PRIMARY KEY,
  created_by_id TEXT NOT NULL,
  requester_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'general' CHECK (
    category IN ('general', 'errand', 'chore', 'ride', 'food', 'other')
  ),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'accepted', 'completed', 'declined', 'cancelled')
  ),
  due_at TEXT,
  idempotency_key TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (requester_id <> recipient_id)
);

CREATE INDEX IF NOT EXISTS idx_favors_requester_created
  ON favors (requester_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_favors_recipient_status
  ON favors (recipient_id, status, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_favors_idempotency
  ON favors (created_by_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
