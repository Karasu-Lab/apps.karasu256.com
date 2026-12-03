CREATE TABLE app_signing_list (
  app_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  fingerprints TEXT NOT NULL
);

INSERT INTO app_signing_list (app_id, user_id, fingerprints)
SELECT app_id, user_id, json_array(json_object('sha1', sha1, 'sha256', sha256)) FROM app_signing;

DROP TABLE app_signing;

ALTER TABLE app_signing_list RENAME TO app_signing;
