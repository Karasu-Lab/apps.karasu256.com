import { apiBinding, parseEnv } from '@/config/env';

export async function forwardToApi(request: Request): Promise<Response> {
  const { pathname, search } = new URL(request.url);
  const target = new URL(`${pathname}${search}`, parseEnv().API_URL);
  return apiBinding().fetch(new Request(target, { method: request.method, headers: new Headers(request.headers), redirect: 'manual' }));
}
