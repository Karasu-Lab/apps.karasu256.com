import { NotFoundError } from 'contract';
import type { Config } from '../config/env';
import { presign, type S3Credentials } from './sigv4';

export type Bucket = {
  head(key: string): Promise<{ size: number; checksums: { sha256?: ArrayBuffer } } | null>;
  get(key: string, options?: { range: { offset: number; length: number } }): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
  put(key: string, value: Uint8Array, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  delete(keys: string | string[]): Promise<void>;
};

export type Upload = { url: string; headers: Record<string, string> };

export class Storage {
  private readonly credentials: S3Credentials;

  constructor(
    config: Config,
    readonly bucket: Bucket
  ) {
    this.credentials = {
      endpoint: config.STORAGE_ENDPOINT,
      bucket: config.STORAGE_BUCKET,
      region: config.STORAGE_REGION,
      accessKeyId: config.STORAGE_ACCESS_KEY_ID,
      secretAccessKey: config.STORAGE_SECRET_ACCESS_KEY,
    };
  }

  presignUpload(key: string, file: { size: number; sha256: string }, contentType: string, expiresIn = 900): Upload {
    const headers = {
      'content-length': String(file.size),
      'content-type': contentType,
      'x-amz-checksum-sha256': Buffer.from(file.sha256, 'hex').toString('base64'),
    };
    return { url: presign(this.credentials, { method: 'PUT', key, expiresIn, headers }), headers };
  }

  presignDownload(key: string, method: 'GET' | 'HEAD' = 'GET', expiresIn = 300, filename?: string): string {
    return presign(this.credentials, { method, key, expiresIn, filename });
  }

  async matches(key: string, file: { size: number; sha256: string }): Promise<boolean> {
    const object = await this.bucket.head(key);
    if (!object?.checksums.sha256 || object.size !== file.size) return false;
    return Buffer.from(object.checksums.sha256).toString('hex') === file.sha256;
  }

  async readRange(key: string, offset: number, length: number): Promise<Uint8Array> {
    const object = await this.bucket.get(key, { range: { offset, length } });
    if (!object) throw new NotFoundError({ cause: key });
    return new Uint8Array(await object.arrayBuffer());
  }

  async read(key: string): Promise<Uint8Array<ArrayBuffer>> {
    const object = await this.bucket.get(key);
    if (!object) throw new NotFoundError({ cause: key });
    return new Uint8Array(await object.arrayBuffer());
  }

  async remove(keys: (string | null)[]): Promise<void> {
    const existing = keys.filter((key): key is string => key !== null);
    if (existing.length > 0) await this.bucket.delete(existing);
  }
}
