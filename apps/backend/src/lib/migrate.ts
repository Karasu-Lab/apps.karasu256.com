import schema from '../../migrations/0001_init.sql?raw';
import signingList from '../../migrations/0003_signing_list.sql?raw';
import tokenScopes from '../../migrations/0004_token_scopes.sql?raw';
import signingVersions from '../../migrations/0005_signing_versions.sql?raw';
import missingVersions from '../../migrations/0006_missing_versions.sql?raw';
import apkIcons from '../../migrations/0007_apk_icons.sql?raw';
import { appSigning } from '../migrations/0002-app-signing';

export async function migrate(db: D1Database): Promise<void> {
  await db.prepare('CREATE TABLE IF NOT EXISTS schema_migration (name TEXT PRIMARY KEY NOT NULL, applied_at INTEGER NOT NULL)').run();
  const { results } = await db.prepare('SELECT name FROM schema_migration').all<{ name: string }>();
  const applied = new Set(results.map((row) => row.name));
  const fromSql = (sql: string) => async () =>
    sql
      .split(';')
      .map((statement) => statement.trim())
      .filter(Boolean)
      .map((statement) => db.prepare(statement));

  for (const { name, statements } of [
    { name: '0001_init', statements: fromSql(schema) },
    { name: '0002_app_signing', statements: () => appSigning(db) },
    { name: '0003_signing_list', statements: fromSql(signingList) },
    { name: '0004_token_scopes', statements: fromSql(tokenScopes) },
    { name: '0005_signing_versions', statements: fromSql(signingVersions) },
    { name: '0006_missing_versions', statements: fromSql(missingVersions) },
    { name: '0007_apk_icons', statements: fromSql(apkIcons) },
  ]) {
    if (applied.has(name)) continue;
    await db.batch([db.prepare('INSERT INTO schema_migration (name, applied_at) VALUES (?, ?)').bind(name, Date.now()), ...(await statements())]);
  }
}
