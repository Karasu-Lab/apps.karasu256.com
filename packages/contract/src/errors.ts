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
  readonly loggable: boolean = true;

  constructor(
    readonly code: number,
    options?: ErrorOptions
  ) {
    super(Object.entries(ErrorCode).find(([, value]) => value === code)?.[0], options);
    this.name = 'AppError';
  }

  get status(): number {
    return this.code >> 8;
  }
}

export class UnauthorizedError extends AppError {
  override readonly loggable = false;

  constructor(options?: ErrorOptions) {
    super(ErrorCode.UNAUTHORIZED, options);
  }
}

export function toAppError(code: number, options?: ErrorOptions): AppError {
  return code === ErrorCode.UNAUTHORIZED ? new UnauthorizedError(options) : new AppError(code, options);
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
