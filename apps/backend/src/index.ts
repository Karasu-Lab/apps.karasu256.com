import webpDecoder from '@jsquash/webp/codec/dec/webp_dec.wasm';
import { createApp } from './app';
import { parseEnv } from './config/env';
import { migrate } from './lib/migrate';
import { cleanupStaleReleases } from './permissions/actions/deploys';
import { createServices } from './utils/create-services';

type Bindings = Record<string, unknown> & { DB: D1Database; BUCKET: R2Bucket };

let migration: Promise<void> | undefined;

async function dependencies(env: Bindings) {
  migration ??= migrate(env.DB).catch((error) => {
    migration = undefined;
    throw error;
  });
  await migration;
  return { config: parseEnv(env), db: env.DB, bucket: env.BUCKET, webpDecoder };
}

export default {
  async fetch(request: Request, env: Bindings) {
    return createApp(await dependencies(env))(request);
  },
  async scheduled(_controller: ScheduledController, env: Bindings) {
    await cleanupStaleReleases(createServices(await dependencies(env)));
  },
} satisfies ExportedHandler<Bindings>;
