import { z } from 'zod';

export type Reply = { request: string; status: number; body: unknown };

export function thrownReply(request: string, error: unknown, code = 'request_failed', requestId?: string): Reply {
  console.error({ request, code, requestId }, error);
  return { request, status: 0, body: { error: code, requestId } };
}

export type Parsed<T extends z.ZodType> = z.ZodSafeParseResult<{ status: number; body: z.output<T> }>;

export function parseReply<T extends z.ZodType>(reply: Reply, body: T) {
  return z.object({ status: z.int().min(200).max(299), body }).safeParse(reply) as Parsed<T>;
}

export function failureOf(reply: Reply) {
  const parsed = z.object({ error: z.string().optional(), requestId: z.string().optional() }).safeParse(reply.body);
  return parsed.success ? parsed.data : {};
}
