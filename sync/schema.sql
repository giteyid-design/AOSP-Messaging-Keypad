-- Infrastructure metadata only; never store plaintext SMS or credentials.
CREATE TABLE IF NOT EXISTS schema_metadata (
  version INTEGER PRIMARY KEY,
  installed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO schema_metadata(version) VALUES (1);

CREATE TABLE IF NOT EXISTS linked_devices (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('phone','browser')),
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  ticket_hash TEXT UNIQUE,
  created_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE TABLE IF NOT EXISTS pairing_tickets (
  ticket_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
INSERT OR IGNORE INTO schema_metadata(version) VALUES (2);
