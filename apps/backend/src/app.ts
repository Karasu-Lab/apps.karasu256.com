import {
  allowsMethod,
  AppError,
  appMetadataSchema,
  createFingerprintSchema,
  createTokenSchema,
  deployRequestSchema,
  encodeMethods,
  errorLogSchema,
  iconUploadSchema,
  InternalError,
  InvalidOriginError,
  InvalidRequestError,
  NotFoundError,
  PackageRegisteredError,
  TokenMethodNotAllowedError,
  UnauthorizedError,
  UnsupportedAppBundleError,
} from 'contract';
import { Elysia } from 'elysia';
import type { z } from 'zod';
import type { Config } from './config/env';
import { FdroidRepository, REPO_PATH } from './fdroid/repository';
import { serveRepoFile } from './fdroid/serve';
import { createAuth } from './lib/auth';
import { type Bucket, Storage } from './lib/storage';
import { AccountRepository, type TokenGrant } from './repositories/accounts';
import { AppRepository } from './repositories/apps';
import { AppService } from './services/apps';

export type Dependencies = {
  config: Config;
  db: D1Database;
  bucket: Bucket;
  fetch?: typeof fetch;
};

function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new InvalidRequestError({ cause: result.error });
}

function respondWithError(request: Request, error: unknown, code: string | number = 'UNKNOWN'): Response {
  const Fallback = code === 'NOT_FOUND' ? NotFoundError : code === 'PARSE' ? InvalidRequestError : InternalError;
  const failure = error instanceof AppError ? error : new Fallback({ cause: error });
  if (failure.loggable) {
    const entry = errorLogSchema.parse({ method: request.method, path: new URL(request.url).pathname, error: failure });
    if (failure.status >= 500) console.error(entry);
    else console.warn(entry);
  }
  return Response.json({ error: failure.code }, { status: failure.status });
}

function isAppBundle(body: unknown): boolean {
  const input = body as { aab?: unknown; apk?: { fileName?: unknown } } | null;
  if (input?.aab !== undefined) return true;
  return typeof input?.apk?.fileName === 'string' && input.apk.fileName.toLowerCase().endsWith('.aab');
}

export function createServices({ config, db, bucket }: Dependencies) {
  const accounts = new AccountRepository(db);
  const apps = new AppRepository(db);
  const storage = new Storage(config, bucket);
  const fdroid = new FdroidRepository(config, db, apps, storage);
  return { accounts, storage, fdroid, appRepository: apps, apps: new AppService(apps, accounts, storage, fdroid) };
}

export function createApp(dependencies: Dependencies) {
  const { config, db } = dependencies;
  const fetcher = dependencies.fetch ?? ((input, init) => fetch(input, init));
  const { accounts, storage, fdroid, apps, appRepository } = createServices(dependencies);
  const auth = createAuth(config, db, accounts);
  const appOrigin = new URL(config.APP_URL).origin;

  async function user(request: Request): Promise<string> {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new UnauthorizedError();
    const safe = request.method === 'GET' || request.method === 'HEAD';
    if (!safe && request.headers.get('origin') !== appOrigin) throw new InvalidOriginError();
    return session.user.id;
  }

  async function deployer(request: Request): Promise<TokenGrant> {
    const secret = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    const grant = secret ? await accounts.verifyToken(secret) : null;
    if (!grant) throw new UnauthorizedError();
    if (!allowsMethod(grant.permissions, request.method)) throw new TokenMethodNotAllowedError();
    return grant;
  }

  const elysia = new Elysia({ aot: false })
    .onError(({ request, error, code }) => respondWithError(request, error, code))
    .get('/api/me', async ({ request }) => {
      const profile = await accounts.findProfile(await user(request));
      if (!profile) throw new NotFoundError();
      return profile;
    })
    .post('/api/deploy', async ({ request, body }) => {
      const grant = await deployer(request);
      if (isAppBundle(body)) throw new UnsupportedAppBundleError();
      return apps.deploy(grant, parse(deployRequestSchema, body));
    })
    .post('/api/deploy/:id/complete', async ({ request, params }) => apps.complete(await deployer(request), params.id))
    .get('/api/apps', async ({ request }) => apps.list(await user(request)))
    .get('/api/apps/:id', async ({ request, params }) => apps.detail(await user(request), params.id))
    .patch('/api/apps/:id', async ({ request, params, body }) => {
      const userId = await user(request);
      return apps.updateMetadata(userId, params.id, parse(appMetadataSchema, body));
    })
    .delete('/api/apps/:id', async ({ request, params }) => apps.remove(await user(request), params.id))
    .post('/api/apps/:id/publish', async ({ request, params }) => apps.publish(await user(request), params.id))
    .post('/api/apps/:id/unpublish', async ({ request, params }) => apps.unpublish(await user(request), params.id))
    .get('/api/apps/:id/files', async ({ request, params }) => apps.files(await user(request), params.id))
    .get('/api/apps/:id/files/:fileId', async ({ request, params }) => apps.fileUrl(await user(request), params.id, params.fileId))
    .delete('/api/apps/:id/files/:fileId', async ({ request, params }) => apps.removeFile(await user(request), params.id, params.fileId))
    .put('/api/apps/:id/icon', async ({ request, params, body }) => {
      const userId = await user(request);
      return apps.prepareIcon(userId, params.id, parse(iconUploadSchema, body));
    })
    .post('/api/apps/:id/icon/complete', async ({ request, params }) => apps.completeIcon(await user(request), params.id))
    .get('/api/tokens', async ({ request }) => accounts.listTokens(await user(request)))
    .post('/api/tokens', async ({ request, body }) => {
      const userId = await user(request);
      const input = parse(createTokenSchema, body);
      return accounts.createToken(userId, input.name, encodeMethods(input.methods), input.expiresAt ?? null);
    })
    .delete('/api/tokens/:id', async ({ request, params }) => {
      if (!(await accounts.revokeToken(await user(request), params.id))) throw new NotFoundError();
      return { ok: true };
    })
    .get('/api/signing', async ({ request }) => accounts.listFingerprints(await user(request)))
    .post('/api/signing', async ({ request, body }) => {
      const userId = await user(request);
      const input = parse(createFingerprintSchema, body);
      const app = await appRepository.findByPackage(input.packageName);
      if ((app && app.ownerId !== userId) || !(await accounts.saveFingerprint(userId, input))) throw new PackageRegisteredError();
      return input;
    })
    .get('/api/signing/:packageName', async ({ request, params }) => {
      const fingerprint = await accounts.findFingerprint(await user(request), params.packageName);
      if (!fingerprint) throw new NotFoundError();
      return fingerprint;
    })
    .delete('/api/signing/:packageName', async ({ request, params }) => {
      if (!(await accounts.removeFingerprint(await user(request), params.packageName))) throw new NotFoundError();
      return { ok: true };
    })
    .get('/api/repo', async ({ request }) => {
      await user(request);
      return fdroid.info();
    })
    .all(`${REPO_PATH}/*`, ({ request, params }) => serveRepoFile(fdroid, storage, fetcher, request, params['*']), { parse: 'none' });

  function withCors(request: Request, response: Response): Response {
    if (request.headers.get('origin') !== appOrigin) return response;
    const headers = new Headers(response.headers);
    headers.set('access-control-allow-origin', appOrigin);
    headers.set('access-control-allow-credentials', 'true');
    headers.append('vary', 'Origin');
    return new Response(response.body, { status: response.status, headers });
  }

  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') {
      return withCors(
        request,
        new Response(null, {
          status: 204,
          headers: { 'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE', 'access-control-allow-headers': 'content-type' },
        })
      );
    }
    const isAuth = new URL(request.url).pathname.startsWith('/api/auth/');
    try {
      const response = await (isAuth ? auth.handler(request) : elysia.handle(request));
      if (isAuth && response.status >= 400) {
        const cause = { status: response.status, body: await response.clone().text() };
        const error = response.status === 401 ? new UnauthorizedError({ cause }) : new InternalError({ cause });
        if (error.loggable) console.error(errorLogSchema.parse({ method: request.method, path: new URL(request.url).pathname, error }));
      }
      return withCors(request, response);
    } catch (error) {
      return withCors(request, respondWithError(request, error));
    }
  };
}
