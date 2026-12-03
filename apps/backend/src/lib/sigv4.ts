import { createHash, createHmac } from 'node:crypto';

export type S3Credentials = {
  endpoint: string;
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
};

export type PresignOptions = {
  method: 'GET' | 'PUT' | 'HEAD';
  key: string;
  expiresIn: number;
  headers?: Record<string, string>;
  filename?: string;
  now?: Date;
};

function encodeSegment(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data, 'utf8').digest();
}

export function presign(credentials: S3Credentials, options: PresignOptions): string {
  const endpoint = new URL(credentials.endpoint);
  const amzDate = (options.now ?? new Date()).toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const scope = `${dateStamp}/${credentials.region}/s3/aws4_request`;

  const headers: Record<string, string> = { host: endpoint.host };
  for (const [name, value] of Object.entries(options.headers ?? {})) headers[name.toLowerCase()] = value.trim();
  const headerNames = Object.keys(headers).sort();
  const signedHeaders = headerNames.join(';');

  const path = [credentials.bucket, ...options.key.split('/')].map(encodeSegment).join('/');
  const canonicalUri = `${endpoint.pathname.replace(/\/$/, '')}/${path}`;
  const query = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Content-Sha256', 'UNSIGNED-PAYLOAD'],
    ['X-Amz-Credential', `${credentials.accessKeyId}/${scope}`],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(options.expiresIn)],
    ['X-Amz-SignedHeaders', signedHeaders],
    ...(options.filename ? [['response-content-disposition', `attachment; filename="${options.filename}"`]] : []),
  ]
    .map(([key, value]) => `${encodeSegment(key)}=${encodeSegment(value)}`)
    .join('&');

  const canonicalRequest = [
    options.method,
    canonicalUri,
    query,
    headerNames.map((name) => `${name}:${headers[name]}\n`).join(''),
    signedHeaders,
    'UNSIGNED-PAYLOAD',
  ].join('\n');

  const signingKey = hmac(hmac(hmac(hmac(`AWS4${credentials.secretAccessKey}`, dateStamp), credentials.region), 's3'), 'aws4_request');
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, createHash('sha256').update(canonicalRequest, 'utf8').digest('hex')].join('\n');

  return `${endpoint.origin}${canonicalUri}?${query}&X-Amz-Signature=${hmac(signingKey, stringToSign).toString('hex')}`;
}
