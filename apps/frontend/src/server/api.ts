import { headers } from 'next/headers';
import { apiBinding, parseEnv } from '@/config/env';
import { type Reply, thrownReply } from '@/lib/reply';

export async function callApi(path: string, { method = 'GET', body }: { method?: string; body?: unknown } = {}): Promise<Reply> {
  const request = `${method} ${path}`;
  try {
    const incoming = await headers();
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
    if (!response.ok) console.warn({ request, status: response.status, response: text });
    const json = response.headers.get('content-type')?.includes('application/json');
    return { request, status: response.status, body: json ? JSON.parse(text) : text };
  } catch (error) {
    return thrownReply(request, error);
  }
}
