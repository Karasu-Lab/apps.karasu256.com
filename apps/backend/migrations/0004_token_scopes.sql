ALTER TABLE deploy_token ADD COLUMN scopes TEXT NOT NULL DEFAULT '{}';

UPDATE deploy_token SET scopes = '{"deploy":["POST"]}' WHERE permissions & 2;

ALTER TABLE deploy_token DROP COLUMN permissions;
