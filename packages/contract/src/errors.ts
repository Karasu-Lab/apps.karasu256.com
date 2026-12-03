import { z } from 'zod';

// Append new kinds at the end: the number is part of the error code sent to clients.
export enum ErrorKind {
  UNAUTHORIZED,
  INVALID_ORIGIN,
  TOKEN_METHOD_NOT_ALLOWED,
  NOT_FOUND,
  SIGNING_NOT_REGISTERED,
  SIGNING_MISMATCH,
  VERSION_EXISTS,
  RELEASE_DELETED,
  NO_DATA,
  NO_PENDING_ICON,
  INDEX_BUSY,
  UNSUPPORTED_APP_BUNDLE,
  INVALID_REQUEST,
  UPLOAD_MISMATCH,
  INTERNAL,
  UPLOAD_FAILED,
  CONNECTION,
}

const FATAL_SHIFT = 18;
const STATUS_SHIFT = 8;
const STATUS_MASK = 0x3ff;

export type ErrorDefinition = { fatal: boolean; status: number; kind: ErrorKind };

export function encodeErrorCode({ fatal, status, kind }: ErrorDefinition): number {
  return (Number(fatal) << FATAL_SHIFT) ^ (status << STATUS_SHIFT) ^ kind;
}

export class ErrorCode {
  static readonly UNAUTHORIZED = new ErrorCode({ fatal: false, status: 401, kind: ErrorKind.UNAUTHORIZED });
  static readonly INVALID_ORIGIN = new ErrorCode({ fatal: false, status: 403, kind: ErrorKind.INVALID_ORIGIN });
  static readonly TOKEN_METHOD_NOT_ALLOWED = new ErrorCode({ fatal: false, status: 403, kind: ErrorKind.TOKEN_METHOD_NOT_ALLOWED });
  static readonly NOT_FOUND = new ErrorCode({ fatal: false, status: 404, kind: ErrorKind.NOT_FOUND });
  static readonly SIGNING_NOT_REGISTERED = new ErrorCode({ fatal: false, status: 409, kind: ErrorKind.SIGNING_NOT_REGISTERED });
  static readonly SIGNING_MISMATCH = new ErrorCode({ fatal: false, status: 409, kind: ErrorKind.SIGNING_MISMATCH });
  static readonly VERSION_EXISTS = new ErrorCode({ fatal: false, status: 409, kind: ErrorKind.VERSION_EXISTS });
  static readonly RELEASE_DELETED = new ErrorCode({ fatal: false, status: 409, kind: ErrorKind.RELEASE_DELETED });
  static readonly NO_DATA = new ErrorCode({ fatal: false, status: 409, kind: ErrorKind.NO_DATA });
  static readonly NO_PENDING_ICON = new ErrorCode({ fatal: false, status: 409, kind: ErrorKind.NO_PENDING_ICON });
  static readonly INDEX_BUSY = new ErrorCode({ fatal: false, status: 409, kind: ErrorKind.INDEX_BUSY });
  static readonly UNSUPPORTED_APP_BUNDLE = new ErrorCode({ fatal: false, status: 415, kind: ErrorKind.UNSUPPORTED_APP_BUNDLE });
  static readonly INVALID_REQUEST = new ErrorCode({ fatal: false, status: 422, kind: ErrorKind.INVALID_REQUEST });
  static readonly UPLOAD_MISMATCH = new ErrorCode({ fatal: false, status: 422, kind: ErrorKind.UPLOAD_MISMATCH });
  static readonly INTERNAL = new ErrorCode({ fatal: true, status: 500, kind: ErrorKind.INTERNAL });
  static readonly UPLOAD_FAILED = new ErrorCode({ fatal: true, status: 502, kind: ErrorKind.UPLOAD_FAILED });
  static readonly CONNECTION = new ErrorCode({ fatal: true, status: 503, kind: ErrorKind.CONNECTION });

  readonly code: number;

  private constructor(definition: ErrorDefinition) {
    this.code = encodeErrorCode(definition);
  }

  static of(code: number): ErrorCode | undefined {
    return Object.values(ErrorCode).find((value: ErrorCode) => value.code === code);
  }
}

export class AppError extends Error {
  readonly loggable: boolean = true;
  readonly code: number;

  constructor(errorCode: ErrorCode, options?: ErrorOptions) {
    super(ErrorKind[errorCode.code & 0xff], options);
    this.name = 'AppError';
    this.code = errorCode.code;
  }

  get status(): number {
    return (this.code >> STATUS_SHIFT) & STATUS_MASK;
  }
}

export class UnauthorizedError extends AppError {
  override readonly loggable = false;

  constructor(options?: ErrorOptions) {
    super(ErrorCode.UNAUTHORIZED, options);
  }
}

export function toAppError(code: number, options?: ErrorOptions): AppError {
  if (code === ErrorCode.UNAUTHORIZED.code) return new UnauthorizedError(options);
  return new AppError(ErrorCode.of(code) ?? ErrorCode.INTERNAL, options);
}

export const errorBodySchema = z.object({ error: z.number() });

export type SerializedError = { name: string; message: string; code?: number; stack?: string; cause?: unknown };

export const errorSchema: z.ZodType<SerializedError> = z.object({
  name: z.string(),
  message: z.string(),
  code: z.number().optional(),
  stack: z.string().optional(),
  cause: z.lazy(() => z.union([errorSchema, z.unknown()])).optional(),
});

export const errorLogSchema = z
  .object({
    method: z.string().optional(),
    path: z.string().optional(),
    error: errorSchema,
  })
  .transform((entry) => {
    let origin = entry.error;
    for (let cause = errorSchema.safeParse(origin.cause); cause.success; cause = errorSchema.safeParse(origin.cause)) origin = cause.data;
    const source = origin.stack
      ?.split('\n')
      .map((line) => line.trim())
      .find((line) => line.startsWith('at '));
    return { source, ...entry };
  });
