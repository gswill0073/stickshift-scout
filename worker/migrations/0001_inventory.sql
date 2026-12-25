CREATE TABLE refresh_attempt (
  day TEXT PRIMARY KEY
);

CREATE TABLE inventory_cache (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  day TEXT NOT NULL,
  captured_at TEXT NOT NULL,
  limited INTEGER NOT NULL CHECK (limited IN (0, 1)),
  listings TEXT NOT NULL
);

CREATE TABLE market_snapshot (
  day TEXT PRIMARY KEY,
  new_median REAL,
  new_count INTEGER NOT NULL,
  used_median REAL,
  used_count INTEGER NOT NULL
);
