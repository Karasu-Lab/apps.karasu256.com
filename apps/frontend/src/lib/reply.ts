import { z } from 'zod';

export type Reply = { request: string; status: number; body: unknown };

export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return JSON.stringify(error);
  const cause = error.cause === undefined ? '' : ` (${describeError(error.cause)})`;
  return `${error.name}: ${error.message}${cause}`;
}

export function thrownReply(request: string, error: unknown): Reply {
  console.error(request, error);
  return { request, status: 0, body: describeError(error) };
}

export type Parsed<T extends z.ZodType> = z.ZodSafeParseResult<{ status: number; body: z.output<T> }>;

export function parseReply<T extends z.ZodType>(reply: Reply, body: T) {
  return z.object({ status: z.int().min(200).max(299), body }).safeParse(reply) as Parsed<T>;
}

export function describeReply(reply: Reply, error: z.ZodError): string {
  return `${reply.request} returned ${reply.status}: ${JSON.stringify(reply.body)}\n${z.prettifyError(error)}`;
}
