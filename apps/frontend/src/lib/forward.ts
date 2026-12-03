import { apiBinding, parseEnv } from '@/config/env';

export async function forwardToApi(request: Request): Promise<Response> {
  const { pathname, search } = new URL(request.url);
  return apiBinding().fetch(new Request(new URL(`${pathname}${search}`, parseEnv().API_URL), new Request(request, { redirect: 'manual' })));
}
