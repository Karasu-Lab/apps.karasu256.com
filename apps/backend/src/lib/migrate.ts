import schema from '../../migrations/0001_init.sql?raw';

export async function migrate(db: D1Database, sql = schema): Promise<void> {
  const statements = sql
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);
  await db.batch(statements.map((statement) => db.prepare(statement)));
}
