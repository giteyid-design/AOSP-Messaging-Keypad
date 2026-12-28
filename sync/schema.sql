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

-- Encrypted SMS records; no plaintext numbers, text, or message dates.
CREATE TABLE IF NOT EXISTS encrypted_sms (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  record_id TEXT NOT NULL UNIQUE,
  ciphertext TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sms_sync_state (
  id INTEGER PRIMARY KEY CHECK(id=1),
  last_upload INTEGER NOT NULL
);
INSERT OR IGNORE INTO schema_metadata(version) VALUES (3);

CREATE TABLE IF NOT EXISTS sms_outbox (
 id TEXT PRIMARY KEY,
 device_id TEXT NOT NULL,
 ciphertext TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('queued','claimed','submitted','failed','unknown','cancelled')),
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sms_outbox_state ON sms_outbox(state,created_at);
CREATE INDEX IF NOT EXISTS sms_outbox_device ON sms_outbox(device_id,created_at);
CREATE TABLE IF NOT EXISTS phone_presence (
 id INTEGER PRIMARY KEY CHECK(id=1),
 last_seen INTEGER NOT NULL,
 remote_enabled INTEGER NOT NULL
);
INSERT OR IGNORE INTO schema_metadata(version) VALUES (4);

-- One atomic encrypted phonebook snapshot, replaced rather than appended.
CREATE TABLE IF NOT EXISTS contact_snapshot (
 id INTEGER PRIMARY KEY CHECK(id=1),
 revision TEXT NOT NULL,
 ciphertext TEXT NOT NULL,
 updated_at INTEGER NOT NULL
);
INSERT OR IGNORE INTO schema_metadata(version) VALUES (5);
