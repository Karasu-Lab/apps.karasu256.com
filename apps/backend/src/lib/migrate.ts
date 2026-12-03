import schema from '../../migrations/0001_init.sql?raw';
import { appSigning } from '../migrations/0002-app-signing';

export async function migrate(db: D1Database): Promise<void> {
  await db.prepare('CREATE TABLE IF NOT EXISTS schema_migration (name TEXT PRIMARY KEY NOT NULL, applied_at INTEGER NOT NULL)').run();
  const { results } = await db.prepare('SELECT name FROM schema_migration').all<{ name: string }>();
  const applied = new Set(results.map((row) => row.name));

  for (const { name, statements } of [
    {
      name: '0001_init',
      statements: async () =>
        schema
          .split(';')
          .map((statement) => statement.trim())
          .filter(Boolean)
          .map((statement) => db.prepare(statement)),
    },
    { name: '0002_app_signing', statements: () => appSigning(db) },
  ]) {
    if (applied.has(name)) continue;
    await db.batch([db.prepare('INSERT INTO schema_migration (name, applied_at) VALUES (?, ?)').bind(name, Date.now()), ...(await statements())]);
  }
}
