-- Infrastructure metadata only; never store plaintext SMS or credentials.
CREATE TABLE IF NOT EXISTS schema_metadata (
  version INTEGER PRIMARY KEY,
  installed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO schema_metadata(version) VALUES (1);
