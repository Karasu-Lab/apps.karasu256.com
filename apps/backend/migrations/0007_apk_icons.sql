ALTER TABLE release ADD COLUMN variant TEXT NOT NULL DEFAULT 'release';

CREATE TABLE IF NOT EXISTS app_variant (
  app_id TEXT NOT NULL REFERENCES app (id),
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (app_id, name)
);

INSERT OR IGNORE INTO app_variant (app_id, name, created_at)
SELECT app_id, variant, MIN(created_at) FROM release WHERE uploaded_at IS NOT NULL GROUP BY app_id, variant;

CREATE TABLE IF NOT EXISTS apk_icon (
  apk_sha256 TEXT PRIMARY KEY NOT NULL,
  app_id TEXT NOT NULL REFERENCES app (id),
  version_code INTEGER NOT NULL,
  variant TEXT NOT NULL,
  icon_key TEXT NOT NULL,
  icon_size INTEGER NOT NULL,
  icon_sha256 TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
