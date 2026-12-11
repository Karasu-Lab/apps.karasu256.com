import type { TokenPermissions } from 'access';
import type { AppSigning, AppVersion, DeployToken, IdentityConflict, Profile } from 'contract';

type Row = Record<string, any>;

export type TokenGrant = { id: string; userId: string; permissions: TokenPermissions };

async function sha256Hex(value: string): Promise<string> {
  return Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))).toString('hex');
}

function toToken(row: Row): DeployToken {
  return {
    id: row.id,
    name: row.name,
    prefix: row.prefix,
    permissions: JSON.parse(row.scopes),
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    lastUsedAt: row.last_used_at,
  };
}

function toSigning(row: Row): AppSigning {
  const versions: AppVersion[] = JSON.parse(row.versions);
  return {
    packageName: row.app_id,
    fingerprints: JSON.parse(row.fingerprints),
    latestVersion: versions.sort((a, b) => b.versionCode - a.versionCode)[0] ?? null,
  };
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

  async findIdentityConflicts(userId: string, providerId: string): Promise<IdentityConflict[]> {
    const current = await this.db.prepare('SELECT email, emailVerified FROM "user" WHERE id = ?').bind(userId).first<Row>();
    if (!current?.emailVerified) return [];
    const { results } = await this.db
      .prepare(
        `SELECT u.id, u.name, u.email, u.image,
           EXISTS (SELECT 1 FROM account a WHERE a.userId = u.id AND a.providerId = ?) AS linked,
           (SELECT COUNT(*) FROM app WHERE owner_id = u.id) AS apps,
           (SELECT COUNT(*) FROM deploy_token WHERE user_id = u.id) AS tokens,
           (SELECT COUNT(*) FROM app_signing WHERE user_id = u.id) AS signing
         FROM "user" u
         WHERE u.id != ? AND lower(trim(u.email)) = lower(trim(?))
         ORDER BY u.createdAt`
      )
      .bind(providerId, userId, current.email)
      .all<Row>();
    return results.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      image: row.image,
      kind: row.linked ? 'merge' : 'migration',
      apps: row.apps,
      tokens: row.tokens,
      signing: row.signing,
    }));
  }

  async mergeIdentity(userId: string, sourceId: string, providerId: string): Promise<boolean> {
    if (!(await this.findIdentityConflicts(userId, providerId)).some(({ id }) => id === sourceId)) return false;
    await this.db.batch([
      this.db.prepare('UPDATE app SET owner_id = ? WHERE owner_id = ?').bind(userId, sourceId),
      this.db.prepare('UPDATE deploy_token SET user_id = ? WHERE user_id = ?').bind(userId, sourceId),
      this.db.prepare('UPDATE app_signing SET user_id = ? WHERE user_id = ?').bind(userId, sourceId),
      this.db.prepare('UPDATE account SET userId = ? WHERE userId = ?').bind(userId, sourceId),
      this.db.prepare('DELETE FROM "user" WHERE id = ?').bind(sourceId),
    ]);
    return true;
  }

  async createToken(userId: string, name: string, permissions: TokenPermissions, expiresAt: number | null) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const secret = `dt_${Buffer.from(bytes).toString('base64url')}`;
    const id = crypto.randomUUID();
    await this.db
      .prepare('INSERT INTO deploy_token (id, user_id, name, token_hash, prefix, scopes, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, userId, name, await sha256Hex(secret), secret.slice(0, 8), JSON.stringify(permissions), Date.now(), expiresAt)
      .run();
    const row = await this.db.prepare('SELECT * FROM deploy_token WHERE id = ?').bind(id).first<Row>();
    return { token: toToken(row as Row), secret };
  }

  async listTokens(userId: string): Promise<DeployToken[]> {
    const { results } = await this.db.prepare('SELECT * FROM deploy_token WHERE user_id = ? ORDER BY created_at DESC').bind(userId).all<Row>();
    return results.map(toToken);
  }

  async updateToken(userId: string, id: string, name: string, permissions: TokenPermissions): Promise<DeployToken | null> {
    await this.db
      .prepare('UPDATE deploy_token SET name = ?, scopes = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL')
      .bind(name, JSON.stringify(permissions), id, userId)
      .run();
    return (await this.listTokens(userId)).find((token) => token.id === id) ?? null;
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
    return { id: row.id, userId: row.user_id, permissions: JSON.parse(row.scopes) };
  }

  async listSigning(userId: string): Promise<AppSigning[]> {
    const { results } = await this.db.prepare('SELECT * FROM app_signing WHERE user_id = ? ORDER BY app_id').bind(userId).all<Row>();
    return results.map(toSigning);
  }

  async findSigning(userId: string, packageName: string): Promise<AppSigning | null> {
    const row = await this.db.prepare('SELECT * FROM app_signing WHERE app_id = ? AND user_id = ?').bind(packageName, userId).first<Row>();
    return row ? toSigning(row) : null;
  }

  async hasVersion(userId: string, packageName: string, versionCode: number): Promise<boolean> {
    const row = await this.db
      .prepare(
        `SELECT 1 FROM app_signing, json_each(app_signing.versions)
         WHERE app_id = ? AND user_id = ? AND json_extract(json_each.value, '$.versionCode') = ?`
      )
      .bind(packageName, userId, versionCode)
      .first<Row>();
    return row !== null && row !== undefined;
  }

  async recordVersion(userId: string, packageName: string, { versionCode, versionName }: AppVersion): Promise<void> {
    await this.db
      .prepare(
        `UPDATE app_signing SET versions = json_insert(versions, '$[#]', json_object('versionCode', ?, 'versionName', ?))
         WHERE app_id = ? AND user_id = ?`
      )
      .bind(versionCode, versionName, packageName, userId)
      .run();
  }

  async saveSigning(userId: string, { packageName, fingerprints }: Pick<AppSigning, 'packageName' | 'fingerprints'>): Promise<boolean> {
    const { meta } = await this.db
      .prepare(
        `INSERT INTO app_signing (app_id, user_id, fingerprints) VALUES (?, ?, ?)
         ON CONFLICT (app_id) DO UPDATE SET fingerprints = excluded.fingerprints WHERE app_signing.user_id = excluded.user_id`
      )
      .bind(packageName, userId, JSON.stringify(fingerprints))
      .run();
    return meta.changes > 0;
  }

  async removeSigning(userId: string, packageName: string): Promise<boolean> {
    const { meta } = await this.db.prepare('DELETE FROM app_signing WHERE app_id = ? AND user_id = ?').bind(packageName, userId).run();
    return meta.changes > 0;
  }
}
