import { AppError } from './errors';

export class UnauthorizedError extends AppError {
  static override readonly kind = 0;
  static override readonly status = 401;
  static override readonly loggable = false;
}

export class InvalidOriginError extends AppError {
  static override readonly kind = 1;
  static override readonly status = 403;
}

export class TokenMethodNotAllowedError extends AppError {
  static override readonly kind = 2;
  static override readonly status = 403;
}

export class NotFoundError extends AppError {
  static override readonly kind = 3;
  static override readonly status = 404;
}

export class SigningNotRegisteredError extends AppError {
  static override readonly kind = 4;
  static override readonly status = 409;
}

export class SigningMismatchError extends AppError {
  static override readonly kind = 5;
  static override readonly status = 409;
}

export class VersionExistsError extends AppError {
  static override readonly kind = 6;
  static override readonly status = 409;
}

export class ReleaseDeletedError extends AppError {
  static override readonly kind = 7;
  static override readonly status = 409;
}

export class NoDataError extends AppError {
  static override readonly kind = 8;
  static override readonly status = 409;
}

export class NoPendingIconError extends AppError {
  static override readonly kind = 9;
  static override readonly status = 409;
}

export class IndexBusyError extends AppError {
  static override readonly kind = 10;
  static override readonly status = 409;
}

export class UnsupportedAppBundleError extends AppError {
  static override readonly kind = 11;
  static override readonly status = 415;
}

export class InvalidRequestError extends AppError {
  static override readonly kind = 12;
  static override readonly status = 422;
}

export class UploadMismatchError extends AppError {
  static override readonly kind = 13;
  static override readonly status = 422;
}

export class InternalError extends AppError {
  static override readonly kind = 14;
  static override readonly status = 500;
  static override readonly fatal = true;
}

export class UploadFailedError extends AppError {
  static override readonly kind = 15;
  static override readonly status = 502;
  static override readonly fatal = true;
}

export class ConnectionError extends AppError {
  static override readonly kind = 16;
  static override readonly status = 503;
  static override readonly fatal = true;
}

export class PackageRegisteredError extends AppError {
  static override readonly kind = 17;
  static override readonly status = 409;
}

export class AccessDeniedError extends AppError {
  static override readonly kind = 18;
  static override readonly status = 403;
}

export class VersionRecordedError extends AppError {
  static override readonly kind = 19;
  static override readonly status = 409;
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
      UnsupportedAppBundleError,
      InvalidRequestError,
      UploadMismatchError,
      InternalError,
      UploadFailedError,
      ConnectionError,
      PackageRegisteredError,
      AccessDeniedError,
      VersionRecordedError,
    ]
      .map((Failure) => new Failure(options))
      .find((failure) => failure.code === code) ?? new InternalError(options)
  );
}
