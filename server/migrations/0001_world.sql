CREATE TABLE IF NOT EXISTS world_cities (
 id TEXT PRIMARY KEY NOT NULL,
 token_hash TEXT UNIQUE NOT NULL,
 snapshot TEXT NOT NULL,
 cafe_count INTEGER NOT NULL,
 factory_count INTEGER NOT NULL,
 property_count INTEGER NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS world_recent ON world_cities(updated_at DESC,id DESC);
