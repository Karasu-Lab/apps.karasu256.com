import { z } from 'zod';

export type ErrorDefinition = { fatal: boolean; status: number; kind: number };

export function encodeErrorCode({ fatal, status, kind }: ErrorDefinition): number {
  return (Number(fatal) << 18) ^ (status << 8) ^ kind;
}

export abstract class AppError extends Error {
  static readonly kind: number;
  static readonly status: number;
  static readonly fatal: boolean = false;
  static readonly loggable: boolean = true;

  readonly loggable: boolean;
  readonly code: number;

  constructor(options?: ErrorOptions) {
    super(new.target.name, options);
    this.name = 'AppError';
    const type = new.target as unknown as typeof AppError;
    this.loggable = type.loggable;
    this.code = encodeErrorCode(type);
  }

  get status(): number {
    return (this.code >> 8) & 0x3ff;
  }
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
