import { createApp, createServices } from './app';
import { parseEnv } from './config/env';

type Bindings = Record<string, unknown> & { DB: D1Database; BUCKET: R2Bucket };

const dependencies = (env: Bindings) => ({ config: parseEnv(env), db: env.DB, bucket: env.BUCKET });

export default {
  fetch(request: Request, env: Bindings) {
    return createApp(dependencies(env))(request);
  },
  async scheduled(_controller: ScheduledController, env: Bindings) {
    await createServices(dependencies(env)).apps.cleanup();
  },
} satisfies ExportedHandler<Bindings>;
