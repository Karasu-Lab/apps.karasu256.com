import { errorBodySchema, InternalError, toAppError } from 'contract';
import { z } from 'zod';

export type Reply = { status: number; body: unknown };

export function readReply<T extends z.ZodType>(reply: Reply, body: T): z.output<T> {
  const parsed = z.object({ status: z.int().min(200).max(299), body }).safeParse(reply);
  if (parsed.success) return (parsed.data as { body: z.output<T> }).body;
  throw toAppError(errorBodySchema.safeParse(reply.body).data?.error ?? new InternalError().code, { cause: parsed.error });
}
