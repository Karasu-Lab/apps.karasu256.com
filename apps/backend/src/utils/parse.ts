import { InvalidRequestError } from 'contract';
import type { z } from 'zod';

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new InvalidRequestError({ cause: result.error });
}
