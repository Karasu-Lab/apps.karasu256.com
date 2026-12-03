INSERT OR IGNORE INTO app_signing (app_id, user_id, fingerprints)
SELECT package_name, owner_id, '[]' FROM app;

UPDATE app_signing SET versions = (
  SELECT json_group_array(json_object('versionCode', release.version_code, 'versionName', release.version_name))
  FROM release JOIN app ON app.id = release.app_id
  WHERE app.package_name = app_signing.app_id AND app.owner_id = app_signing.user_id AND release.uploaded_at IS NOT NULL
)
WHERE versions = '[]';
