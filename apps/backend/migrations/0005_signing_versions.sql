ALTER TABLE app_signing ADD COLUMN versions TEXT NOT NULL DEFAULT '[]';

UPDATE app_signing SET versions = (
  SELECT json_group_array(json_object('versionCode', release.version_code, 'versionName', release.version_name))
  FROM release JOIN app ON app.id = release.app_id
  WHERE app.package_name = app_signing.app_id AND release.uploaded_at IS NOT NULL
);
