import { decodeMethods, type DeployToken, type Fingerprint, type Profile } from 'contract';

type Row = Record<string, any>;

export type TokenGrant = { id: string; userId: string; permissions: number };

async function sha256Hex(value: string): Promise<string> {
  return Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))).toString('hex');
}

function toToken(row: Row): DeployToken {
  return {
    id: row.id,
    name: row.name,
    prefix: row.prefix,
    methods: decodeMethods(row.permissions),
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    lastUsedAt: row.last_used_at,
  };
}

function toFingerprint(row: Row): Fingerprint {
  return { packageName: row.app_id, sha1: row.sha1, sha256: row.sha256 };
}

export class AccountRepository {
  constructor(private readonly db: D1Database) {}

  async saveProfile(profile: Profile): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO profile (user_id, name, email, image, updated_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (user_id) DO UPDATE SET name = excluded.name, email = excluded.email, image = excluded.image, updated_at = excluded.updated_at`
      )
      .bind(profile.id, profile.name, profile.email, profile.image, Date.now())
      .run();
  }

  async findProfile(userId: string): Promise<Profile | null> {
    const row = await this.db.prepare('SELECT * FROM profile WHERE user_id = ?').bind(userId).first<Row>();
    return row ? { id: row.user_id, name: row.name, email: row.email, image: row.image } : null;
  }

  async createToken(userId: string, name: string, permissions: number, expiresAt: number | null) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const secret = `dt_${Buffer.from(bytes).toString('base64url')}`;
    const id = crypto.randomUUID();
    await this.db
      .prepare(
        'INSERT INTO deploy_token (id, user_id, name, token_hash, prefix, permissions, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(id, userId, name, await sha256Hex(secret), secret.slice(0, 8), permissions, Date.now(), expiresAt)
      .run();
    const row = await this.db.prepare('SELECT * FROM deploy_token WHERE id = ?').bind(id).first<Row>();
    return { token: toToken(row as Row), secret };
  }

  async listTokens(userId: string): Promise<DeployToken[]> {
    const { results } = await this.db.prepare('SELECT * FROM deploy_token WHERE user_id = ? ORDER BY created_at DESC').bind(userId).all<Row>();
    return results.map(toToken);
  }

  async revokeToken(userId: string, id: string): Promise<boolean> {
    const { meta } = await this.db
      .prepare('UPDATE deploy_token SET revoked_at = COALESCE(revoked_at, ?) WHERE id = ? AND user_id = ?')
      .bind(Date.now(), id, userId)
      .run();
    return meta.changes > 0;
  }

  async verifyToken(secret: string): Promise<TokenGrant | null> {
    const now = Date.now();
    const row = await this.db
      .prepare('SELECT * FROM deploy_token WHERE token_hash = ? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > ?)')
      .bind(await sha256Hex(secret), now)
      .first<Row>();
    if (!row) return null;
    await this.db.prepare('UPDATE deploy_token SET last_used_at = ? WHERE id = ?').bind(now, row.id).run();
    return { id: row.id, userId: row.user_id, permissions: row.permissions };
  }

  async listFingerprints(userId: string): Promise<Fingerprint[]> {
    const { results } = await this.db.prepare('SELECT * FROM app_signing WHERE user_id = ? ORDER BY app_id').bind(userId).all<Row>();
    return results.map(toFingerprint);
  }

  async findFingerprint(userId: string, packageName: string): Promise<Fingerprint | null> {
    const row = await this.db.prepare('SELECT * FROM app_signing WHERE app_id = ? AND user_id = ?').bind(packageName, userId).first<Row>();
    return row ? toFingerprint(row) : null;
  }

  async saveFingerprint(userId: string, input: Fingerprint): Promise<boolean> {
    const { meta } = await this.db
      .prepare(
        `INSERT INTO app_signing (app_id, user_id, sha1, sha256) VALUES (?, ?, ?, ?)
         ON CONFLICT (app_id) DO UPDATE SET sha1 = excluded.sha1, sha256 = excluded.sha256 WHERE app_signing.user_id = excluded.user_id`
      )
      .bind(input.packageName, userId, input.sha1, input.sha256)
      .run();
    return meta.changes > 0;
  }

  async removeFingerprint(userId: string, packageName: string): Promise<boolean> {
    const { meta } = await this.db.prepare('DELETE FROM app_signing WHERE app_id = ? AND user_id = ?').bind(packageName, userId).run();
    return meta.changes > 0;
  }
}
