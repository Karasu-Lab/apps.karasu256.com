import { AwsV4Signer } from 'aws4fetch';
import { describe, expect, it } from 'vitest';
import { presign } from '../src/lib/sigv4';

describe('SigV4', () => {
  const credentials = {
    endpoint: 'https://account.r2.cloudflarestorage.com',
    bucket: 'apps',
    region: 'auto',
    accessKeyId: 'id',
    secretAccessKey: 'secret',
  };
  const now = new Date('2026-01-01T00:00:00Z');

  it('is deterministic and signs the requested headers', () => {
    const options = { method: 'PUT' as const, key: 'a b/c.apk', expiresIn: 60, now };
    const url = new URL(presign(credentials, { ...options, headers: { 'content-length': '3' } }));
    expect(url.pathname).toBe('/apps/a%20b/c.apk');
    expect(url.searchParams.get('X-Amz-SignedHeaders')).toBe('content-length;host');
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);
    expect(presign(credentials, { ...options, headers: { 'content-length': '3' } })).toBe(url.toString());
    expect(presign(credentials, { ...options, headers: { 'content-length': '4' } })).not.toBe(url.toString());
  });

  it.each([
    ['PUT', { 'content-length': '3', 'content-type': 'application/vnd.android.package-archive', 'x-amz-checksum-sha256': 'ab+/=' }],
    ['GET', {}],
    ['HEAD', {}],
    ['GET', {}, 'com.example_1.apk'],
  ] as const)('signs a %s URL the same way as a reference implementation', async (method, headers, filename?: string) => {
    const signed = new URL(presign(credentials, { method, key: 'apps/a b/c.apk', expiresIn: 900, headers, filename, now }));
    const url = new URL(`${credentials.endpoint}/apps/apps/a%20b/c.apk?X-Amz-Content-Sha256=UNSIGNED-PAYLOAD&X-Amz-Expires=900`);
    if (filename) url.searchParams.set('response-content-disposition', `attachment; filename="${filename}"`);
    const reference = await new AwsV4Signer({
      method,
      url: url.toString(),
      headers,
      accessKeyId: credentials.accessKeyId,
      secretAccessKey: credentials.secretAccessKey,
      service: 's3',
      region: credentials.region,
      datetime: '20260101T000000Z',
      signQuery: true,
      allHeaders: true,
    }).sign();
    expect(signed.pathname).toBe(reference.url.pathname);
    expect(signed.searchParams.get('X-Amz-Signature')).toBe(reference.url.searchParams.get('X-Amz-Signature'));
  });
});
