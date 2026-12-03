import { certificateSha1Schema, certificateSha256Schema } from 'contract';

export async function appSigning(db: D1Database): Promise<D1PreparedStatement[]> {
  const fingerprints = await db
    .prepare(
      `SELECT s.user_id, s.package_name, s.sha1, s.sha256 FROM signing_fingerprint s
       LEFT JOIN app a ON a.package_name = s.package_name
       WHERE a.owner_id IS NULL OR a.owner_id = s.user_id
       ORDER BY s.rowid DESC`
    )
    .all<Record<string, string>>();
  const releases = await db.prepare('SELECT id, signer_sha1, signer_sha256 FROM release').all<Record<string, string>>();

  return [
    db.prepare('CREATE TABLE app_signing (app_id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL, sha1 TEXT NOT NULL, sha256 TEXT NOT NULL)'),
    ...fingerprints.results.map((row) =>
      db
        .prepare('INSERT OR IGNORE INTO app_signing (app_id, user_id, sha1, sha256) VALUES (?, ?, ?, ?)')
        .bind(row.package_name, row.user_id, certificateSha1Schema.parse(row.sha1), certificateSha256Schema.parse(row.sha256))
    ),
    ...releases.results.map((row) =>
      db
        .prepare('UPDATE release SET signer_sha1 = ?, signer_sha256 = ? WHERE id = ?')
        .bind(certificateSha1Schema.parse(row.signer_sha1), certificateSha256Schema.parse(row.signer_sha256), row.id)
    ),
  ];
}
