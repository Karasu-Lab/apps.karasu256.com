import { headers } from 'next/headers';
import { apiBinding, parseEnv } from '@/config/env';
import { failureOf, type Reply, thrownReply } from '@/lib/reply';

export async function callApi(path: string, { method = 'GET', body }: { method?: string; body?: unknown } = {}): Promise<Reply> {
  const request = `${method} ${path}`;
  const incoming = await headers();
  const rayId = incoming.get('cf-ray') ?? undefined;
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
    const text = await response.text();
    const json = response.headers.get('content-type')?.includes('application/json');
    const reply = { request, status: response.status, body: json ? JSON.parse(text) : text };
    if (response.status >= 500) {
      console.error({ request, status: response.status, response: text });
      return { ...reply, body: { error: 'internal_error', requestId: failureOf(reply).requestId ?? rayId } };
    }
    if (!response.ok) console.warn({ request, status: response.status, response: text });
    return reply;
  } catch (error) {
    return thrownReply(request, error, 'internal_error', rayId);
  }
}
