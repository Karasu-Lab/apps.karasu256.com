import {
  allowsMethod,
  appMetadataSchema,
  createFingerprintSchema,
  createTokenSchema,
  deployRequestSchema,
  encodeMethods,
  iconUploadSchema,
} from 'contract';
import { Elysia } from 'elysia';
import type { z } from 'zod';
import type { Config } from './config/env';
import { FdroidRepository, REPO_PATH } from './fdroid/repository';
import { serveRepoFile } from './fdroid/serve';
import { createAuth } from './lib/auth';
import { forbidden, HttpError, notFound, unauthorized } from './lib/errors';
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
  throw new HttpError(
    422,
    'invalid_request',
    result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)
  );
}

function errorResponse(request: Request, error: unknown, code: string | number): Response {
  const requestId = request.headers.get('cf-ray') ?? crypto.randomUUID();
  const known =
    error instanceof HttpError
      ? { status: error.status, error: error.code, details: error.details }
      : code === 'NOT_FOUND'
        ? { status: 404, error: 'not_found' }
        : code === 'PARSE'
          ? { status: 400, error: 'invalid_request', details: String(error) }
          : { status: 500, error: 'internal_error' };
  const { status, ...body } = known;
  const entry = { requestId, method: request.method, path: new URL(request.url).pathname, status, ...body };
  if (status >= 500) console.error(entry, error);
  else console.warn(entry, error);
  return Response.json({ ...body, requestId }, { status });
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
  return { accounts, storage, fdroid, apps: new AppService(apps, accounts, storage, fdroid) };
}

export function createApp(dependencies: Dependencies) {
  const { config, db } = dependencies;
  const fetcher = dependencies.fetch ?? ((input, init) => fetch(input, init));
  const { accounts, storage, fdroid, apps } = createServices(dependencies);
  const auth = createAuth(config, db, accounts);
  const appOrigin = new URL(config.APP_URL).origin;

  async function user(request: Request): Promise<string> {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw unauthorized();
    const safe = request.method === 'GET' || request.method === 'HEAD';
    if (!safe && request.headers.get('origin') !== appOrigin) throw forbidden('invalid_origin');
    return session.user.id;
  }

  async function deployer(request: Request): Promise<TokenGrant> {
    const secret = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    const grant = secret ? await accounts.verifyToken(secret) : null;
    if (!grant) throw unauthorized();
    if (!allowsMethod(grant.permissions, request.method)) throw forbidden('method_not_allowed_for_token');
    return grant;
  }

  const elysia = new Elysia({ aot: false })
    .onError(({ request, error, code }) => errorResponse(request, error, code))
    .get('/api/me', async ({ request }) => {
      const profile = await accounts.findProfile(await user(request));
      if (!profile) throw notFound();
      return profile;
    })
    .post('/api/deploy', async ({ request, body }) => {
      const grant = await deployer(request);
      if (isAppBundle(body)) throw new HttpError(415, 'unsupported_app_bundle');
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
      const expiresAt = input.expiresInDays ? Date.now() + input.expiresInDays * 24 * 60 * 60 * 1000 : null;
      return accounts.createToken(userId, input.name, encodeMethods(input.methods), expiresAt);
    })
    .delete('/api/tokens/:id', async ({ request, params }) => {
      if (!(await accounts.revokeToken(await user(request), params.id))) throw notFound();
      return { ok: true };
    })
    .get('/api/signing', async ({ request }) => accounts.listFingerprints(await user(request)))
    .post('/api/signing', async ({ request, body }) => {
      const userId = await user(request);
      return accounts.addFingerprint(userId, parse(createFingerprintSchema, body));
    })
    .delete('/api/signing/:id', async ({ request, params }) => {
      if (!(await accounts.removeFingerprint(await user(request), params.id))) throw notFound();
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
        console.error({ method: request.method, path: new URL(request.url).pathname, status: response.status }, await response.clone().text());
      }
      return withCors(request, response);
    } catch (error) {
      return withCors(request, errorResponse(request, error, 'UNKNOWN'));
    }
  };
}
