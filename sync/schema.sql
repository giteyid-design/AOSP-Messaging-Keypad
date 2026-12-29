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

-- MMS attachments: encrypted chunks, published only after all chunks arrive.
CREATE TABLE IF NOT EXISTS mms_parts (
 id TEXT PRIMARY KEY,
 chunks INTEGER NOT NULL CHECK(chunks BETWEEN 1 AND 32),
 bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 2097152)
);
CREATE TABLE IF NOT EXISTS mms_chunks (
 part_id TEXT NOT NULL,
 idx INTEGER NOT NULL CHECK(idx BETWEEN 0 AND 31),
 ciphertext TEXT NOT NULL,
 PRIMARY KEY(part_id,idx)
);
CREATE TABLE IF NOT EXISTS mms_budget (
 id INTEGER PRIMARY KEY CHECK(id=1),
 used INTEGER NOT NULL DEFAULT 0 CHECK(used>=0)
);
INSERT OR IGNORE INTO mms_budget(id,used) VALUES(1,0);
DROP TRIGGER IF EXISTS mms_budget_guard;
CREATE TRIGGER IF NOT EXISTS mms_budget_guard BEFORE INSERT ON mms_chunks
WHEN NOT EXISTS(SELECT 1 FROM mms_chunks WHERE part_id=NEW.part_id AND idx=NEW.idx)
 AND (SELECT used FROM mms_budget WHERE id=1)+length(NEW.ciphertext)>268435456
BEGIN SELECT RAISE(ABORT,'MMS storage cap reached'); END;
CREATE TRIGGER IF NOT EXISTS mms_budget_add AFTER INSERT ON mms_chunks
BEGIN UPDATE mms_budget SET used=used+length(NEW.ciphertext) WHERE id=1; END;
INSERT OR IGNORE INTO schema_metadata(version) VALUES(6);

-- Read receipts use keyed message IDs, never plaintext numbers or contents.
-- Once a message is read, a delayed unread upload cannot revert it.
CREATE TABLE IF NOT EXISTS message_read_state (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 record_id TEXT NOT NULL UNIQUE,
 is_read INTEGER NOT NULL CHECK(is_read IN (0,1)),
 phone_pending INTEGER NOT NULL DEFAULT 0 CHECK(phone_pending IN (0,1))
);
CREATE INDEX IF NOT EXISTS message_read_pending ON message_read_state(phone_pending,seq);
INSERT OR IGNORE INTO schema_metadata(version) VALUES(7);

CREATE TABLE IF NOT EXISTS outbox_receipts (
 command_id TEXT PRIMARY KEY,
 status TEXT NOT NULL CHECK(status IN ('sending','sent','delivered','failed','partial','unknown')),
 updated_at INTEGER NOT NULL
);
INSERT OR IGNORE INTO schema_metadata(version) VALUES(8);

INSERT OR IGNORE INTO schema_metadata(version) VALUES(9);

-- Only track newly uploaded outgoing chunks; never infer deletion from missing manifests.
CREATE TABLE IF NOT EXISTS outgoing_attachment_gc (
 part_id TEXT PRIMARY KEY,
 command_id TEXT NOT NULL,
 device_id TEXT NOT NULL,
 touched_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS outgoing_attachment_gc_age ON outgoing_attachment_gc(touched_at);
CREATE TRIGGER IF NOT EXISTS mms_budget_subtract AFTER DELETE ON mms_chunks
BEGIN UPDATE mms_budget SET used=MAX(0,used-length(OLD.ciphertext)) WHERE id=1; END;
INSERT OR IGNORE INTO schema_metadata(version) VALUES(10);

CREATE TABLE IF NOT EXISTS phone_capabilities (
 id INTEGER PRIMARY KEY CHECK(id=1),
 multi_mms INTEGER NOT NULL DEFAULT 0 CHECK(multi_mms IN (0,1))
);
INSERT OR IGNORE INTO schema_metadata(version) VALUES(11);
