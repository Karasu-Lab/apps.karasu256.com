import { AppError, ErrorCode } from 'contract';
import { headers } from 'next/headers';
import { apiBinding, parseEnv } from '@/config/env';
import type { Reply } from '@/lib/reply';

export async function callApi(path: string, { method = 'GET', body }: { method?: string; body?: unknown } = {}): Promise<Reply> {
  const incoming = await headers();
  try {
    const forwarded = new Headers(body === undefined ? {} : { 'content-type': 'application/json' });
    for (const name of ['cookie', 'origin', 'cf-ray']) {
      const value = incoming.get(name);
      if (value) forwarded.set(name, value);
    }
    const response = await apiBinding().fetch(
      new Request(new URL(path, parseEnv().API_URL), {
        method,
        headers: forwarded,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    );
    return { status: response.status, body: await response.json() };
  } catch (error) {
    const failure = new AppError(ErrorCode.INTERNAL, { cause: error });
    console.error(`${failure.message} ${method} ${path} at server/api.ts callApi`, failure);
    return { status: failure.status, body: { error: failure.code } };
  }
}
