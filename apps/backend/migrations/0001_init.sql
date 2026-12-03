CREATE TABLE "user" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "emailVerified" INTEGER NOT NULL,
  "image" TEXT,
  "createdAt" TEXT NOT NULL,
  "updatedAt" TEXT NOT NULL
);

CREATE TABLE "session" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "expiresAt" TEXT NOT NULL,
  "token" TEXT NOT NULL UNIQUE,
  "createdAt" TEXT NOT NULL,
  "updatedAt" TEXT NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId" TEXT NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE
);

CREATE TABLE "account" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" TEXT,
  "refreshTokenExpiresAt" TEXT,
  "scope" TEXT,
  "password" TEXT,
  "createdAt" TEXT NOT NULL,
  "updatedAt" TEXT NOT NULL
);

CREATE TABLE "verification" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "identifier" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "expiresAt" TEXT NOT NULL,
  "createdAt" TEXT NOT NULL,
  "updatedAt" TEXT NOT NULL
);

CREATE TABLE profile (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  image TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE deploy_token (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  prefix TEXT NOT NULL,
  permissions INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER,
  revoked_at INTEGER,
  last_used_at INTEGER
);

CREATE TABLE app (
  id TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL,
  package_name TEXT NOT NULL UNIQUE,
  statuses TEXT NOT NULL,
  metadata TEXT NOT NULL,
  icon_key TEXT,
  icon_size INTEGER,
  icon_sha256 TEXT,
  pending_icon_key TEXT,
  pending_icon_size INTEGER,
  pending_icon_sha256 TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE signing_fingerprint (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  package_name TEXT NOT NULL,
  sha1 TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  UNIQUE (user_id, package_name, sha256)
);

CREATE TABLE release (
  id TEXT PRIMARY KEY NOT NULL,
  app_id TEXT NOT NULL REFERENCES app (id),
  token_id TEXT NOT NULL,
  version_code INTEGER NOT NULL,
  version_name TEXT NOT NULL,
  min_sdk INTEGER NOT NULL,
  target_sdk INTEGER NOT NULL,
  max_sdk INTEGER,
  permissions TEXT NOT NULL,
  nativecode TEXT NOT NULL,
  signer_sha1 TEXT NOT NULL,
  signer_sha256 TEXT NOT NULL,
  apk_key TEXT NOT NULL,
  size INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  icon_key TEXT,
  icon_size INTEGER,
  icon_sha256 TEXT,
  created_at INTEGER NOT NULL,
  uploaded_at INTEGER,
  published_at INTEGER,
  deleted_at INTEGER,
  UNIQUE (app_id, version_code)
);

CREATE TABLE repo_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  generation INTEGER NOT NULL,
  prefix TEXT,
  previous_prefix TEXT,
  timestamp INTEGER NOT NULL
);

INSERT INTO repo_state (id, generation, prefix, previous_prefix, timestamp) VALUES (1, 0, NULL, NULL, 0);
