import * as asn1js from 'asn1js';
import { zipSync } from 'fflate';
import * as pkijs from 'pkijs';

function pemToDer(pem: string): Uint8Array<ArrayBuffer> {
  return new Uint8Array(Buffer.from(pem.replace(/-----[^-]+-----|\s/g, ''), 'base64'));
}

async function digest(data: Uint8Array<ArrayBuffer>): Promise<string> {
  return Buffer.from(await crypto.subtle.digest('SHA-256', data)).toString('base64');
}

export async function certificateFingerprint(certificatePem: string): Promise<string> {
  return Buffer.from(await crypto.subtle.digest('SHA-256', pemToDer(certificatePem))).toString('hex');
}

async function signDetached(data: Uint8Array<ArrayBuffer>, keyPem: string, certificatePem: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(keyPem), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const certificate = pkijs.Certificate.fromBER(pemToDer(certificatePem));
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, data);

  const signedData = new pkijs.SignedData({
    version: 1,
    digestAlgorithms: [new pkijs.AlgorithmIdentifier({ algorithmId: '2.16.840.1.101.3.4.2.1' })],
    encapContentInfo: new pkijs.EncapsulatedContentInfo({ eContentType: '1.2.840.113549.1.7.1' }),
    certificates: [certificate],
    signerInfos: [
      new pkijs.SignerInfo({
        version: 1,
        sid: new pkijs.IssuerAndSerialNumber({ issuer: certificate.issuer, serialNumber: certificate.serialNumber }),
        digestAlgorithm: new pkijs.AlgorithmIdentifier({ algorithmId: '2.16.840.1.101.3.4.2.1' }),
        signatureAlgorithm: new pkijs.AlgorithmIdentifier({ algorithmId: '1.2.840.113549.1.1.1', algorithmParams: new asn1js.Null() }),
        signature: new asn1js.OctetString({ valueHex: signature }),
      }),
    ],
  });
  const content = new pkijs.ContentInfo({ contentType: '1.2.840.113549.1.7.2', content: signedData.toSchema(true) });
  return new Uint8Array(content.toSchema().toBER());
}

export async function signedJar(name: string, data: Uint8Array<ArrayBuffer>, keyPem: string, certificatePem: string): Promise<Uint8Array> {
  const encode = (text: string): Uint8Array<ArrayBuffer> => new Uint8Array(new TextEncoder().encode(text));
  const section = `Name: ${name}\r\nSHA-256-Digest: ${await digest(data)}\r\n\r\n`;
  const manifest = encode(`Manifest-Version: 1.0\r\nCreated-By: 1.0\r\n\r\n${section}`);
  const signatureFile = encode(
    `Signature-Version: 1.0\r\nSHA-256-Digest-Manifest: ${await digest(manifest)}\r\n\r\n` +
      `Name: ${name}\r\nSHA-256-Digest: ${await digest(encode(section))}\r\n\r\n`
  );
  return zipSync({
    'META-INF/MANIFEST.MF': manifest,
    'META-INF/REPO.SF': signatureFile,
    'META-INF/REPO.RSA': await signDetached(signatureFile, keyPem, certificatePem),
    [name]: data,
  });
}
