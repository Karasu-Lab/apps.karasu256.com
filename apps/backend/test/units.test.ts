import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateKey } from 'openpgp';
import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/env';
import { signedJar } from '../src/fdroid/jar';
import { deriveSigningKey } from '../src/fdroid/signing-key';
import { presign } from '../src/lib/sigv4';
import { bytes, testEnv } from './fakes';

const hasJarsigner = spawnSync('jarsigner', ['-help']).error === undefined;

describe('environment', () => {
  it.each(['OIDC_CLIENT_ID', 'OIDC_CLIENT_SECRET'])('names the missing variable %s without leaking values', (name) => {
    const env = { ...testEnv, [name]: undefined };
    expect(() => parseEnv(env)).toThrow(`Invalid environment variables: ${name}`);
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

describe('signing key', () => {
  it('accepts a base64 encoded binary export of the GPG key', async () => {
    const { privateKey } = await generateKey({
      type: 'rsa',
      rsaBits: 2048,
      userIDs: [{ name: 'test' }],
      passphrase: 'test-passphrase',
      format: 'binary',
    });
    const encoded = Buffer.from(privateKey).toString('base64');
    await expect(deriveSigningKey(encoded, 'test-passphrase')).resolves.toMatchObject({
      certificate: expect.stringContaining('BEGIN CERTIFICATE'),
    });
  });
});

describe('signed JAR', () => {
  it.skipIf(!hasJarsigner)('is accepted by jarsigner', async () => {
    const { privateKey, certificate } = await deriveSigningKey(testEnv.GPG_PRIVATE_KEY, testEnv.GPG_KEY_PASS);
    const jar = await signedJar('entry.json', bytes('{}'), privateKey, certificate);
    const path = join(mkdtempSync(join(tmpdir(), 'jar-')), 'entry.jar');
    writeFileSync(path, jar);
    expect(execFileSync('jarsigner', ['-J-Duser.language=en', '-verify', path]).toString()).toContain('jar verified');
  });
});
