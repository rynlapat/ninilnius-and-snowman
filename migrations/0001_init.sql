CREATE TABLE players (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,
  token_hash TEXT NOT NULL UNIQUE,
  cat TEXT NOT NULL,
  state TEXT NOT NULL,
  lifetime REAL NOT NULL,
  per_sec REAL NOT NULL,
  synced_at INTEGER NOT NULL,
  outfit TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 0
);
