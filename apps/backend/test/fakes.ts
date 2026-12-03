import { createHash, generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import * as asn1js from 'asn1js';
import * as pkijs from 'pkijs';
import { vi } from 'vitest';
import { createApp } from '../src/app';
import { parseEnv } from '../src/config/env';

export const APP_URL = 'https://app.example.com';
export const API_URL = 'https://api.example.com';
export const ISSUER = 'https://id.example.com';
export const STORAGE_URL = 'https://storage.example.com';

export function memoryD1(schema = readFileSync(join(import.meta.dirname, '../migrations/0001_init.sql'), 'utf8')): D1Database {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(schema);

  const statement = (sql: string, values: any[] = []) => {
    const execute = () => {
      const prepared = sqlite.prepare(sql);
      if (prepared.columns().length > 0) return { results: prepared.all(...values), meta: { changes: 0, last_row_id: 0 } };
      const { changes, lastInsertRowid } = prepared.run(...values);
      return { results: [], meta: { changes: Number(changes), last_row_id: Number(lastInsertRowid) } };
    };
    return {
      bind: (...next: any[]) => statement(sql, next),
      first: async () => execute().results[0] ?? null,
      all: async () => ({ success: true, ...execute() }),
      run: async () => ({ success: true, ...execute() }),
    };
  };

  return {
    prepare: (sql: string) => statement(sql),
    batch: async (statements: any[]) => Promise.all(statements.map((item) => item.all())),
    exec: async (sql: string) => sqlite.exec(sql),
  } as unknown as D1Database;
}

type StoredObject = { body: Uint8Array; sha256?: Buffer };

export class FakeStorage {
  readonly objects = new Map<string, StoredObject>();

  readonly bucket = {
    head: async (key: string) => {
      const object = this.objects.get(key);
      if (!object) return null;
      return { size: object.body.byteLength, checksums: { sha256: object.sha256 ? new Uint8Array(object.sha256).buffer : undefined } };
    },
    put: async (key: string, value: Uint8Array) => {
      this.objects.set(key, { body: value });
    },
    delete: async (keys: string | string[]) => {
      for (const key of [keys].flat()) this.objects.delete(key);
    },
  };

  readonly fetch = async (input: string | URL | Request, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(input.toString());
    if (url.origin !== STORAGE_URL || !url.searchParams.get('X-Amz-Signature')) return new Response(null, { status: 403 });
    const key = decodeURIComponent(url.pathname.replace(/^\/[^/]+\//, ''));
    const headers = new Headers(init.headers);

    if (init.method === 'PUT') {
      const body = new Uint8Array(await new Response(init.body).arrayBuffer());
      const sha256 = createHash('sha256').update(body).digest();
      if (headers.get('content-length') !== String(body.byteLength)) return new Response(null, { status: 400 });
      if (headers.get('x-amz-checksum-sha256') !== sha256.toString('base64')) return new Response(null, { status: 400 });
      this.objects.set(key, { body, sha256 });
      return new Response(null, { status: 200 });
    }

    const object = this.objects.get(key);
    if (!object) return new Response(null, { status: 404 });
    const range = headers.get('range')?.match(/^bytes=(\d+)-(\d+)$/);
    const body = range ? object.body.slice(Number(range[1]), Number(range[2]) + 1) : object.body;
    return new Response(init.method === 'HEAD' ? null : new Uint8Array(body), {
      status: range ? 206 : 200,
      headers: { 'content-length': String(body.byteLength) },
    });
  };
}

export async function signingMaterial() {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'der' },
  });
  const certificate = new pkijs.Certificate();
  certificate.version = 2;
  certificate.serialNumber = new asn1js.Integer({ value: 1 });
  for (const name of [certificate.issuer, certificate.subject]) {
    name.typesAndValues.push(new pkijs.AttributeTypeAndValue({ type: '2.5.4.3', value: new asn1js.Utf8String({ value: 'test' }) }));
  }
  certificate.notBefore.value = new Date('2020-01-01');
  certificate.notAfter.value = new Date('2049-01-01');
  certificate.subjectPublicKeyInfo = pkijs.PublicKeyInfo.fromBER(new Uint8Array(publicKey));
  const der = Buffer.from(privateKey.replace(/-----[^-]+-----|\s/g, ''), 'base64');
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  await certificate.sign(key, 'SHA-256');
  const body = Buffer.from(certificate.toSchema(true).toBER()).toString('base64');
  return { key: privateKey, certificate: `-----BEGIN CERTIFICATE-----\n${body}\n-----END CERTIFICATE-----\n` };
}

const signing = await signingMaterial();

export const testEnv = {
  APP_ENV: 'local',
  OIDC_ISSUER: ISSUER,
  OIDC_CLIENT_ID: 'client',
  OIDC_CLIENT_SECRET: 'client-secret',
  BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret',
  API_URL,
  APP_URL,
  COOKIE_PREFIX: 'test',
  REPO_NAME: 'Test Repository',
  STORAGE_ENDPOINT: STORAGE_URL,
  STORAGE_BUCKET: 'bucket',
  STORAGE_ACCESS_KEY_ID: 'access',
  STORAGE_SECRET_ACCESS_KEY: 'secret',
  REPO_SIGNING_KEY: signing.key,
  REPO_SIGNING_CERT: signing.certificate,
};

function mockProvider() {
  const base64url = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const claims = (sub: string) => ({ sub, name: `User ${sub}`, email: `${sub}@example.com`, email_verified: true });
  vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.origin !== ISSUER) throw new Error(`Unexpected request to ${url.origin}`);
    if (url.pathname === '/.well-known/openid-configuration') {
      return Response.json({
        issuer: ISSUER,
        authorization_endpoint: `${ISSUER}/authorize`,
        token_endpoint: `${ISSUER}/token`,
        userinfo_endpoint: `${ISSUER}/userinfo`,
      });
    }
    if (url.pathname === '/token') {
      const sub = new URLSearchParams(await request.text()).get('code') as string;
      const idToken = `${base64url({ alg: 'none' })}.${base64url({ ...claims(sub), iss: ISSUER, aud: 'client' })}.x`;
      return Response.json({ access_token: sub, token_type: 'Bearer', expires_in: 3600, id_token: idToken });
    }
    if (url.pathname === '/userinfo') {
      return Response.json(claims(request.headers.get('authorization')?.replace('Bearer ', '') as string));
    }
    return new Response(null, { status: 404 });
  });
}

const cookies = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ');

export function createHarness() {
  mockProvider();
  const storage = new FakeStorage();
  const handle = createApp({ config: parseEnv(testEnv), db: memoryD1(), bucket: storage.bucket, fetch: storage.fetch as typeof fetch });

  type Options = { method?: string; body?: unknown; cookie?: string; token?: string; headers?: Record<string, string> };

  const request = (path: string, { method = 'GET', body, cookie, token, headers = {} }: Options = {}) =>
    handle(
      new Request(`${API_URL}${path}`, {
        method,
        headers: {
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
          ...(cookie ? { cookie, origin: APP_URL } : {}),
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    );

  const json = async <T = any>(path: string, options?: Options): Promise<T> => {
    const response = await request(path, options);
    if (!response.ok) throw new Error(`${path} failed with ${response.status}: ${await response.text()}`);
    return response.json() as Promise<T>;
  };

  async function signIn(sub: string): Promise<string> {
    const started = await request('/api/auth/sign-in/social', {
      method: 'POST',
      body: { provider: 'oidc', callbackURL: APP_URL },
      headers: { origin: APP_URL },
    });
    if (!started.ok) throw new Error(`sign-in failed with ${started.status}: ${await started.text()}`);
    const authorize = new URL(((await started.json()) as { url: string }).url);
    const redirect = new URL(authorize.searchParams.get('redirect_uri') as string);
    const callback = await request(`${redirect.pathname}?code=${sub}&state=${authorize.searchParams.get('state')}`, {
      headers: { cookie: cookies(started) },
    });
    const session = cookies(callback);
    if (!session.includes('session_token=')) {
      throw new Error(`callback did not create a session: ${callback.status} ${callback.headers.get('location')}`);
    }
    return session;
  }

  return { storage, request, json, signIn };
}

export type Harness = ReturnType<typeof createHarness>;

export const SIGNER = { sha1: 'a'.repeat(40), sha256: 'b'.repeat(64) };
export const PACKAGE = 'com.example.app';

export const bytes = (value: string): Uint8Array<ArrayBuffer> => new Uint8Array(new TextEncoder().encode(value));
export const sha256 = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');

export function deployBody(versionCode: number, apk = bytes(`apk-${versionCode}`), packageName = PACKAGE) {
  return {
    packageName,
    versionCode,
    versionName: `1.0.${versionCode}`,
    minSdkVersion: 24,
    targetSdkVersion: 35,
    name: 'Example',
    signer: SIGNER,
    apk: { fileName: 'app-release.apk', size: apk.byteLength, sha256: sha256(apk) },
  };
}

export async function onboard(harness: Harness, sub: string, packageName = PACKAGE) {
  const cookie = await harness.signIn(sub);
  const { secret, token } = await harness.json('/api/tokens', { method: 'POST', cookie, body: { name: 'ci', methods: ['POST'] } });
  await harness.json('/api/signing', { method: 'POST', cookie, body: { packageName, ...SIGNER } });
  return { cookie, secret: secret as string, tokenId: token.id as string };
}

export async function upload(harness: Harness, secret: string, versionCode: number, packageName = PACKAGE) {
  const apk = bytes(`apk-${versionCode}`);
  const deployed = await harness.json('/api/deploy', { method: 'POST', token: secret, body: deployBody(versionCode, apk, packageName) });
  const put = await harness.storage.fetch(deployed.uploads.apk.url, { method: 'PUT', headers: deployed.uploads.apk.headers, body: apk });
  if (!put.ok) throw new Error(`upload failed with ${put.status}`);
  const completed = await harness.json(`/api/deploy/${deployed.deployId}/complete`, { method: 'POST', token: secret });
  return { apk, releaseId: deployed.deployId as string, appId: deployed.appId as string, statuses: completed.statuses as string[] };
}
