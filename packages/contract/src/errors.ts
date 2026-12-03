import { z } from 'zod';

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
  PACKAGE_REGISTERED,
}

export type ErrorDefinition = { fatal: boolean; status: number; kind: ErrorKind };

export function encodeErrorCode({ fatal, status, kind }: ErrorDefinition): number {
  return (Number(fatal) << 18) ^ (status << 8) ^ kind;
}

export class AppError extends Error {
  readonly loggable: boolean = true;
  readonly code: number;

  constructor(definition: ErrorDefinition, options?: ErrorOptions) {
    super(ErrorKind[definition.kind], options);
    this.name = 'AppError';
    this.code = encodeErrorCode(definition);
  }

  get status(): number {
    return (this.code >> 8) & 0x3ff;
  }
}

export class UnauthorizedError extends AppError {
  override readonly loggable = false;

  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 401, kind: ErrorKind.UNAUTHORIZED }, options);
  }
}

export class InvalidOriginError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 403, kind: ErrorKind.INVALID_ORIGIN }, options);
  }
}

export class TokenMethodNotAllowedError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 403, kind: ErrorKind.TOKEN_METHOD_NOT_ALLOWED }, options);
  }
}

export class NotFoundError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 404, kind: ErrorKind.NOT_FOUND }, options);
  }
}

export class SigningNotRegisteredError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 409, kind: ErrorKind.SIGNING_NOT_REGISTERED }, options);
  }
}

export class SigningMismatchError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 409, kind: ErrorKind.SIGNING_MISMATCH }, options);
  }
}

export class VersionExistsError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 409, kind: ErrorKind.VERSION_EXISTS }, options);
  }
}

export class ReleaseDeletedError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 409, kind: ErrorKind.RELEASE_DELETED }, options);
  }
}

export class NoDataError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 409, kind: ErrorKind.NO_DATA }, options);
  }
}

export class NoPendingIconError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 409, kind: ErrorKind.NO_PENDING_ICON }, options);
  }
}

export class IndexBusyError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 409, kind: ErrorKind.INDEX_BUSY }, options);
  }
}

export class PackageRegisteredError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 409, kind: ErrorKind.PACKAGE_REGISTERED }, options);
  }
}

export class UnsupportedAppBundleError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 415, kind: ErrorKind.UNSUPPORTED_APP_BUNDLE }, options);
  }
}

export class InvalidRequestError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 422, kind: ErrorKind.INVALID_REQUEST }, options);
  }
}

export class UploadMismatchError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: false, status: 422, kind: ErrorKind.UPLOAD_MISMATCH }, options);
  }
}

export class InternalError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: true, status: 500, kind: ErrorKind.INTERNAL }, options);
  }
}

export class UploadFailedError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: true, status: 502, kind: ErrorKind.UPLOAD_FAILED }, options);
  }
}

export class ConnectionError extends AppError {
  constructor(options?: ErrorOptions) {
    super({ fatal: true, status: 503, kind: ErrorKind.CONNECTION }, options);
  }
}

export function toAppError(code: number, options?: ErrorOptions): AppError {
  return (
    [
      UnauthorizedError,
      InvalidOriginError,
      TokenMethodNotAllowedError,
      NotFoundError,
      SigningNotRegisteredError,
      SigningMismatchError,
      VersionExistsError,
      ReleaseDeletedError,
      NoDataError,
      NoPendingIconError,
      IndexBusyError,
      PackageRegisteredError,
      UnsupportedAppBundleError,
      InvalidRequestError,
      UploadMismatchError,
      InternalError,
      UploadFailedError,
      ConnectionError,
    ]
      .map((Failure) => new Failure(options))
      .find((failure) => failure.code === code) ?? new InternalError(options)
  );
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
