import { apiBinding, parseEnv } from '@/config/env';

async function proxy(request: Request): Promise<Response> {
  const { pathname, search } = new URL(request.url);
  return apiBinding().fetch(new Request(new URL(`${pathname}${search}`, parseEnv().API_URL), request));
}

export const GET = proxy;
export const HEAD = proxy;
