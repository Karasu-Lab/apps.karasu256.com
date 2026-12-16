import type { Config } from '../config/env';
import { FdroidRepository } from '../fdroid/repository';
import { type Bucket, Storage } from '../lib/storage';
import { AccountRepository } from '../repositories/accounts';
import { AppRepository } from '../repositories/apps';
import { ApkIconExtractor } from './apk/icon';

export type Dependencies = {
  config: Config;
  db: D1Database;
  bucket: Bucket;
  webpDecoder: WebAssembly.Module;
  fetch?: typeof fetch;
};

export function createServices({ config, db, bucket, webpDecoder, fetch: fetcher }: Dependencies) {
  const accounts = new AccountRepository(db);
  const apps = new AppRepository(db);
  const storage = new Storage(config, bucket);
  return {
    config,
    accounts,
    apps,
    storage,
    apkIcons: new ApkIconExtractor(webpDecoder),
    fdroid: new FdroidRepository(config, db, apps, storage),
    fetch: fetcher ?? (((input, init) => fetch(input, init)) as typeof fetch),
  };
}

export type Services = ReturnType<typeof createServices>;
