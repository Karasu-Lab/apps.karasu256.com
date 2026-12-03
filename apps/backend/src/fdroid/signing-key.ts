import * as asn1js from 'asn1js';
import { decryptKey, readPrivateKey } from 'openpgp';
import * as pkijs from 'pkijs';
import type { Config } from '../config/env';
import { decrypt, encrypt } from '../lib/encryption';

export type SigningKey = { privateKey: string; certificate: string };

type RsaParams = Record<'n' | 'e' | 'd' | 'p' | 'q' | 'u', Uint8Array>;

function toPem(label: string, der: ArrayBuffer): string {
  return `-----BEGIN ${label}-----\n${Buffer.from(der).toString('base64')}\n-----END ${label}-----\n`;
}

const toBigInt = (bytes: Uint8Array) => BigInt(`0x${Buffer.from(bytes).toString('hex')}`);
const toBase64Url = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64url');

function toBytes(value: bigint): Uint8Array {
  const hex = value.toString(16);
  return Buffer.from(hex.length % 2 ? `0${hex}` : hex, 'hex');
}

function toJwk({ n, e, d, p, q, u }: RsaParams) {
  const exponent = (prime: Uint8Array) => toBase64Url(toBytes(toBigInt(d) % (toBigInt(prime) - BigInt(1))));
  return {
    kty: 'RSA',
    n: toBase64Url(n),
    e: toBase64Url(e),
    d: toBase64Url(d),
    p: toBase64Url(q),
    q: toBase64Url(p),
    dp: exponent(q),
    dq: exponent(p),
    qi: toBase64Url(u),
  };
}

export async function deriveSigningKey(encodedKey: string, passphrase: string, validDays = 10000): Promise<SigningKey> {
  const decoded = Buffer.from(encodedKey, 'base64');
  const armored = decoded.toString('utf8').trimStart();
  const locked = armored.startsWith('-----BEGIN')
    ? await readPrivateKey({ armoredKey: armored })
    : await readPrivateKey({ binaryKey: new Uint8Array(decoded) });
  const gpg = locked.isDecrypted() ? locked : await decryptKey({ privateKey: locked, passphrase });
  if (!gpg.getAlgorithmInfo().algorithm.startsWith('rsa')) throw new Error('GPG_PRIVATE_KEY must be an RSA key');

  const packet = gpg.keyPacket as unknown as { publicParams: object; privateParams: object };
  const jwk = toJwk({ ...packet.publicParams, ...packet.privateParams } as RsaParams);
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const privateKey = await crypto.subtle.importKey('jwk', jwk, algorithm, true, ['sign']);
  const publicKey = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, algorithm, true, ['verify']);

  const certificate = new pkijs.Certificate();
  certificate.version = 2;
  certificate.serialNumber = new asn1js.Integer({ value: 1 });
  for (const name of [certificate.issuer, certificate.subject]) {
    name.typesAndValues.push(new pkijs.AttributeTypeAndValue({ type: '2.5.4.3', value: new asn1js.Utf8String({ value: 'repository' }) }));
  }
  const notBefore = gpg.getCreationTime();
  const notAfter = new Date(notBefore.getTime() + validDays * 24 * 60 * 60 * 1000);
  certificate.notBefore.value = notBefore;
  certificate.notAfter = new pkijs.Time({ type: notAfter.getUTCFullYear() < 2050 ? 0 : 1, value: notAfter });
  certificate.subjectPublicKeyInfo = pkijs.PublicKeyInfo.fromBER((await crypto.subtle.exportKey('spki', publicKey)) as ArrayBuffer);
  await certificate.sign(privateKey, 'SHA-256');

  return {
    privateKey: toPem('PRIVATE KEY', (await crypto.subtle.exportKey('pkcs8', privateKey)) as ArrayBuffer),
    certificate: toPem('CERTIFICATE', certificate.toSchema(true).toBER()),
  };
}

export async function loadSigningKey(db: D1Database, config: Config, purpose = 'repo_signing.private_key'): Promise<SigningKey> {
  const select = () => db.prepare('SELECT private_key AS privateKey, certificate FROM repo_signing WHERE id = 1').first<SigningKey>();
  const derived = await deriveSigningKey(config.GPG_PRIVATE_KEY, config.GPG_KEY_PASS);
  let stored = await select();
  if (!stored) {
    await db
      .prepare('INSERT OR IGNORE INTO repo_signing (id, private_key, certificate, created_at) VALUES (1, ?, ?, ?)')
      .bind(await encrypt(config.APPS_SECRET, purpose, derived.privateKey), derived.certificate, Date.now())
      .run();
    stored = (await select()) as SigningKey;
  }
  if (stored.certificate !== derived.certificate) throw new Error('GPG_PRIVATE_KEY does not match the stored signing key');
  return { certificate: stored.certificate, privateKey: await decrypt(config.APPS_SECRET, purpose, stored.privateKey) };
}
