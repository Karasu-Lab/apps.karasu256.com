import { generateKey } from 'openpgp';
import { describe, expect, it } from 'vitest';
import { deriveSigningKey } from '../src/fdroid/signing-key';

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
