import { AppState, type AppStatus } from 'access';
import { type AppMetadata, appMetadataSchema, appStatusesSchema, type Release } from 'contract';

type FileRef = { key: string; size: number; sha256: string };

export type App = {
  id: string;
  ownerId: string;
  packageName: string;
  statuses: AppStatus[];
  state: AppState;
  metadata: AppMetadata;
  icon: FileRef | null;
  pendingIcon: FileRef | null;
  createdAt: number;
  updatedAt: number;
};

export type StoredRelease = Release & {
  appId: string;
  tokenId: string;
  variant: string;
  apkKey: string;
  icon: FileRef | null;
  createdAt: number;
};

type Row = Record<string, any>;

function fileRef(key: string | null, size: number | null, sha256: string | null): FileRef | null {
  return key === null ? null : { key, size: size as number, sha256: sha256 as string };
}

function toApp(row: Row): App {
  const statuses = appStatusesSchema.parse(JSON.parse(row.statuses));
  return {
    id: row.id,
    ownerId: row.owner_id,
    packageName: row.package_name,
    statuses,
    state: new AppState(statuses),
    metadata: appMetadataSchema.parse(JSON.parse(row.metadata)),
    icon: fileRef(row.icon_key, row.icon_size, row.icon_sha256),
    pendingIcon: fileRef(row.pending_icon_key, row.pending_icon_size, row.pending_icon_sha256),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toRelease(row: Row): StoredRelease {
  return {
    id: row.id,
    appId: row.app_id,
    tokenId: row.token_id,
    variant: row.variant,
    versionCode: row.version_code,
    versionName: row.version_name,
    minSdkVersion: row.min_sdk,
    targetSdkVersion: row.target_sdk,
    maxSdkVersion: row.max_sdk,
    permissions: JSON.parse(row.permissions),
    nativecode: JSON.parse(row.nativecode),
    signerSha1: row.signer_sha1,
    signerSha256: row.signer_sha256,
    apkKey: row.apk_key,
    size: row.size,
    sha256: row.sha256,
    icon: fileRef(row.icon_key, row.icon_size, row.icon_sha256),
    createdAt: row.created_at,
    uploadedAt: row.uploaded_at,
    publishedAt: row.published_at,
    deletedAt: row.deleted_at,
  };
}

export class AppRepository {
  constructor(private readonly db: D1Database) {}

  async findOwned(ownerId: string, id: string): Promise<App | null> {
    const row = await this.db.prepare('SELECT * FROM app WHERE id = ? AND owner_id = ?').bind(id, ownerId).first<Row>();
    return row ? toApp(row) : null;
  }

  async listOwned(ownerId: string): Promise<App[]> {
    const { results } = await this.db.prepare('SELECT * FROM app WHERE owner_id = ? ORDER BY updated_at DESC').bind(ownerId).all<Row>();
    return results.map(toApp);
  }

  async findByPackage(packageName: string): Promise<App | null> {
    const row = await this.db.prepare('SELECT * FROM app WHERE package_name = ?').bind(packageName).first<Row>();
    return row ? toApp(row) : null;
  }

  async listPublished(): Promise<App[]> {
    const { results } = await this.db.prepare('SELECT * FROM app ORDER BY package_name').all<Row>();
    return results.map(toApp).filter((app) => app.state.isPublished);
  }

  async create(ownerId: string, packageName: string, metadata: AppMetadata): Promise<App> {
    const id = crypto.randomUUID();
    const now = Date.now();
    await this.db
      .prepare('INSERT INTO app (id, owner_id, package_name, statuses, metadata, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, ownerId, packageName, JSON.stringify(AppState.derive([], false).statuses), JSON.stringify(metadata), now, now)
      .run();
    return (await this.findOwned(ownerId, id)) as App;
  }

  async setMetadata(appId: string, metadata: AppMetadata): Promise<void> {
    await this.db.prepare('UPDATE app SET metadata = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(metadata), Date.now(), appId).run();
  }

  async setIcon(appId: string, icon: FileRef | null): Promise<void> {
    await this.db
      .prepare('UPDATE app SET icon_key = ?, icon_size = ?, icon_sha256 = ?, updated_at = ? WHERE id = ?')
      .bind(icon?.key ?? null, icon?.size ?? null, icon?.sha256 ?? null, Date.now(), appId)
      .run();
  }

  async clearReleaseIcons(appId: string, key: string): Promise<void> {
    await this.db
      .prepare('UPDATE release SET icon_key = NULL, icon_size = NULL, icon_sha256 = NULL WHERE app_id = ? AND icon_key = ?')
      .bind(appId, key)
      .run();
  }

  async setPendingIcon(appId: string, icon: FileRef | null): Promise<void> {
    await this.db
      .prepare('UPDATE app SET pending_icon_key = ?, pending_icon_size = ?, pending_icon_sha256 = ? WHERE id = ?')
      .bind(icon?.key ?? null, icon?.size ?? null, icon?.sha256 ?? null, appId)
      .run();
  }

  async releases(appId: string): Promise<StoredRelease[]> {
    const { results } = await this.db.prepare('SELECT * FROM release WHERE app_id = ? ORDER BY version_code DESC').bind(appId).all<Row>();
    return results.map(toRelease);
  }

  async findOwnedRelease(ownerId: string, releaseId: string): Promise<{ app: App; release: StoredRelease } | null> {
    const row = await this.db.prepare('SELECT * FROM release WHERE id = ?').bind(releaseId).first<Row>();
    if (!row) return null;
    const app = await this.findOwned(ownerId, row.app_id);
    return app ? { app, release: toRelease(row) } : null;
  }

  async insertRelease(release: StoredRelease): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO release (id, app_id, token_id, version_code, version_name, min_sdk, target_sdk, max_sdk, permissions, nativecode,
          signer_sha1, signer_sha256, apk_key, size, sha256, icon_key, icon_size, icon_sha256, created_at, variant)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        release.id,
        release.appId,
        release.tokenId,
        release.versionCode,
        release.versionName,
        release.minSdkVersion,
        release.targetSdkVersion,
        release.maxSdkVersion,
        JSON.stringify(release.permissions),
        JSON.stringify(release.nativecode),
        release.signerSha1,
        release.signerSha256,
        release.apkKey,
        release.size,
        release.sha256,
        release.icon?.key ?? null,
        release.icon?.size ?? null,
        release.icon?.sha256 ?? null,
        release.createdAt,
        release.variant
      )
      .run();
  }

  async variants(appId: string): Promise<string[]> {
    const { results } = await this.db.prepare('SELECT name FROM app_variant WHERE app_id = ? ORDER BY created_at, rowid').bind(appId).all<Row>();
    return results.map((row) => row.name);
  }

  async addVariant(appId: string, name: string): Promise<void> {
    await this.db.prepare('INSERT OR IGNORE INTO app_variant (app_id, name, created_at) VALUES (?, ?, ?)').bind(appId, name, Date.now()).run();
  }

  async removeVariants(appId: string): Promise<void> {
    await this.db.prepare('DELETE FROM app_variant WHERE app_id = ?').bind(appId).run();
  }

  async findApkIcon(apkSha256: string): Promise<FileRef | null> {
    const row = await this.db.prepare('SELECT * FROM apk_icon WHERE apk_sha256 = ?').bind(apkSha256).first<Row>();
    return row ? fileRef(row.icon_key, row.icon_size, row.icon_sha256) : null;
  }

  async insertApkIcon(release: StoredRelease, icon: FileRef): Promise<void> {
    await this.db
      .prepare(
        `INSERT OR IGNORE INTO apk_icon (apk_sha256, app_id, version_code, variant, icon_key, icon_size, icon_sha256, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(release.sha256, release.appId, release.versionCode, release.variant, icon.key, icon.size, icon.sha256, Date.now())
      .run();
  }

  async isApkIconKey(key: string): Promise<boolean> {
    return (await this.db.prepare('SELECT 1 FROM apk_icon WHERE icon_key = ?').bind(key).first<Row>()) !== null;
  }

  async removeApkIcons(appId: string): Promise<string[]> {
    const { results } = await this.db.prepare('SELECT icon_key FROM apk_icon WHERE app_id = ?').bind(appId).all<Row>();
    await this.db.prepare('DELETE FROM apk_icon WHERE app_id = ?').bind(appId).run();
    return results.map((row) => row.icon_key);
  }

  async removeRelease(releaseId: string): Promise<void> {
    await this.db.prepare('DELETE FROM release WHERE id = ?').bind(releaseId).run();
  }

  async markUploaded(releaseId: string): Promise<void> {
    await this.db.prepare('UPDATE release SET uploaded_at = ? WHERE id = ? AND uploaded_at IS NULL').bind(Date.now(), releaseId).run();
  }

  async markDeleted(releaseId: string): Promise<void> {
    await this.db.prepare('UPDATE release SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL').bind(Date.now(), releaseId).run();
  }

  async publishDrafts(appId: string): Promise<void> {
    await this.db
      .prepare('UPDATE release SET published_at = ? WHERE app_id = ? AND published_at IS NULL AND uploaded_at IS NOT NULL AND deleted_at IS NULL')
      .bind(Date.now(), appId)
      .run();
  }

  async refreshStatuses(appId: string, wantsPublic: boolean): Promise<AppStatus[]> {
    const statuses = appStatusesSchema.parse(AppState.derive(await this.releases(appId), wantsPublic).statuses);
    await this.db.prepare('UPDATE app SET statuses = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(statuses), Date.now(), appId).run();
    return statuses;
  }

  async staleReleases(before: number): Promise<StoredRelease[]> {
    const { results } = await this.db.prepare('SELECT * FROM release WHERE uploaded_at IS NULL AND created_at < ?').bind(before).all<Row>();
    return results.map(toRelease);
  }
}
