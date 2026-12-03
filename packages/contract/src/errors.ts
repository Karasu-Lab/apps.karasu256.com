import { z } from 'zod';

export const ErrorCode = {
  UNAUTHORIZED: 0x19101,
  INVALID_ORIGIN: 0x19301,
  TOKEN_METHOD_NOT_ALLOWED: 0x19302,
  NOT_FOUND: 0x19401,
  SIGNING_NOT_REGISTERED: 0x19901,
  SIGNING_MISMATCH: 0x19902,
  VERSION_EXISTS: 0x19903,
  RELEASE_DELETED: 0x19904,
  NO_DATA: 0x19905,
  NO_PENDING_ICON: 0x19906,
  INDEX_BUSY: 0x19907,
  UNSUPPORTED_APP_BUNDLE: 0x19f01,
  INVALID_REQUEST: 0x1a601,
  UPLOAD_MISMATCH: 0x1a602,
  INTERNAL: 0x1f401,
  UPLOAD_FAILED: 0x1f601,
  CONNECTION: 0x1f701,
} as const;

export class AppError extends Error {
  constructor(
    readonly code: number,
    options?: ErrorOptions
  ) {
    const label = Object.entries(ErrorCode).find(([, value]) => value === code)?.[0];
    super(`${label} 0x${code.toString(16)}`, options);
    this.name = 'AppError';
  }

  get status(): number {
    return this.code >> 8;
  }
}

export const errorBodySchema = z.object({ error: z.number() });
