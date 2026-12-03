import { AppError, ErrorCode } from 'contract';
import type { Config } from '../config/env';
import { isLive } from '../lib/statuses';
import type { Storage } from '../lib/storage';
import type { AppRepository } from '../repositories/apps';
import { buildEntry, buildIndex, type PublishedApp } from './index-v2';
import { certificateFingerprint, signedJar } from './jar';
import { loadSigningKey } from './signing-key';

export const REPO_PATH = '/fdroid/repo';
export const INDEX_FILES: Record<string, string> = {
  'entry.jar': 'application/java-archive',
  'entry.json': 'application/json',
  'index-v2.json': 'application/json',
};

type State = { generation: number; prefix: string | null; previous_prefix: string | null; timestamp: number };

export class FdroidRepository {
  constructor(
    private readonly config: Config,
    private readonly db: D1Database,
    private readonly apps: AppRepository,
    private readonly storage: Storage
  ) {}

  get address(): string {
    return `${this.config.APP_URL}${REPO_PATH}`;
  }

  async info() {
    const { certificate } = await loadSigningKey(this.db, this.config);
    const fingerprint = (await certificateFingerprint(certificate)).toUpperCase();
    return { address: this.address, fingerprint, addUrl: `${this.address}?fingerprint=${fingerprint}` };
  }

  async state(): Promise<State> {
    return (await this.db.prepare('SELECT * FROM repo_state WHERE id = 1').first<State>()) as State;
  }

  async published(): Promise<PublishedApp[]> {
    const apps = await this.apps.listPublished();
    return Promise.all(
      apps.map(async (app) => ({
        app,
        releases: (await this.apps.releases(app.id)).filter((release) => isLive(release) && release.publishedAt !== null),
      }))
    );
  }

  async rebuild(maxAttempts = 5): Promise<void> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const state = await this.state();
      const timestamp = Math.max(Date.now(), state.timestamp + 1);
      const index = buildIndex({ name: this.config.REPO_NAME, address: this.address, timestamp }, await this.published());
      const indexBytes = new TextEncoder().encode(JSON.stringify(index));
      const entry = buildEntry(timestamp, {
        sha256: Buffer.from(await crypto.subtle.digest('SHA-256', indexBytes)).toString('hex'),
        size: indexBytes.byteLength,
        numPackages: Object.keys(index.packages).length,
      });
      const entryBytes = new Uint8Array(new TextEncoder().encode(JSON.stringify(entry)));
      const { privateKey, certificate } = await loadSigningKey(this.db, this.config);
      const jar = await signedJar('entry.json', entryBytes, privateKey, certificate);

      const prefix = `repo/${crypto.randomUUID()}`;
      const files: [string, Uint8Array][] = [
        ['index-v2.json', indexBytes],
        ['entry.json', entryBytes],
        ['entry.jar', jar],
      ];
      for (const [name, bytes] of files) {
        await this.storage.bucket.put(`${prefix}/${name}`, bytes, { httpMetadata: { contentType: INDEX_FILES[name] } });
      }

      const { meta } = await this.db
        .prepare('UPDATE repo_state SET generation = ?, prefix = ?, previous_prefix = ?, timestamp = ? WHERE id = 1 AND generation = ?')
        .bind(state.generation + 1, prefix, state.prefix, timestamp, state.generation)
        .run();
      const stale = meta.changes > 0 ? state.previous_prefix : prefix;
      if (stale) await this.storage.remove(Object.keys(INDEX_FILES).map((name) => `${stale}/${name}`));
      if (meta.changes > 0) return;
    }
    throw new AppError(ErrorCode.INDEX_BUSY);
  }
}
