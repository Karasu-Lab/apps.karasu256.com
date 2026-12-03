import type { Elysia } from 'elysia';
import type { IRouteHandler } from '../routes/types';
import type { createAuthenticator } from './authenticate';
import type { Services } from './create-services';

export function registerRoutes(
  elysia: Elysia<any, any, any, any, any, any, any>,
  routes: [string, IRouteHandler][],
  authenticate: ReturnType<typeof createAuthenticator>,
  services: Services
) {
  for (const [path, handler] of routes) {
    const handle =
      (method: 'GET' | 'PUT' | 'PATCH' | 'POST' | 'DELETE') =>
      async ({ request, params, body }: { request: Request; params: Record<string, string>; body: unknown }) => {
        const actor = await authenticate(handler.authentication, request);
        return handler.validate(method, await handler[method]!(request, actor, { params, data: body, services }));
      };

    if (handler.authentication === 'none') {
      elysia.all(path, handle('GET') as any, { parse: 'none' });
      continue;
    }
    for (const method of ['GET', 'PUT', 'PATCH', 'POST', 'DELETE'] as const) {
      if (handler[method]) elysia.route(method, path, handle(method) as any);
    }
  }
}
