import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/env';
import { signedJar } from '../src/fdroid/jar';
import { migrate } from '../src/lib/migrate';
import { presign } from '../src/lib/sigv4';
import { bytes, memoryD1, testEnv } from './fakes';

const hasJarsigner = spawnSync('jarsigner', ['-help']).error === undefined;

describe('environment', () => {
  it.each(['OIDC_CLIENT_ID', 'OIDC_CLIENT_SECRET'])('names the missing variable %s without leaking values', (name) => {
    const env = { ...testEnv, [name]: undefined };
    expect(() => parseEnv(env)).toThrow(`Invalid environment variables: ${name}`);
  });
});

describe('startup migration', () => {
  it('creates the schema and can run again', async () => {
    const db = memoryD1('');
    await migrate(db);
    await migrate(db);
    expect(await db.prepare('SELECT generation FROM repo_state').first()).toEqual({ generation: 0 });
  });
});

describe('SigV4', () => {
  it('is deterministic and signs the requested headers', () => {
    const credentials = {
      endpoint: 'https://storage.example.com',
      bucket: 'bucket',
      region: 'auto',
      accessKeyId: 'id',
      secretAccessKey: 'secret',
    };
    const options = { method: 'PUT' as const, key: 'a b/c.apk', expiresIn: 60, now: new Date('2026-01-01T00:00:00Z') };
    const url = new URL(presign(credentials, { ...options, headers: { 'content-length': '3' } }));
    expect(url.pathname).toBe('/bucket/a%20b/c.apk');
    expect(url.searchParams.get('X-Amz-SignedHeaders')).toBe('content-length;host');
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);
    expect(presign(credentials, { ...options, headers: { 'content-length': '3' } })).toBe(url.toString());
    expect(presign(credentials, { ...options, headers: { 'content-length': '4' } })).not.toBe(url.toString());
  });
});

describe('signed JAR', () => {
  it.skipIf(!hasJarsigner)('is accepted by jarsigner', async () => {
    const jar = await signedJar('entry.json', bytes('{}'), testEnv.REPO_SIGNING_KEY, testEnv.REPO_SIGNING_CERT);
    const path = join(mkdtempSync(join(tmpdir(), 'jar-')), 'entry.jar');
    writeFileSync(path, jar);
    expect(execFileSync('jarsigner', ['-J-Duser.language=en', '-verify', path]).toString()).toContain('jar verified');
  });
});
