import { Elysia } from 'elysia';
import { createAuth } from './lib/auth';
import { routes } from './routes';
import { createAuthenticator } from './utils/authenticate';
import { preflight, withCors } from './utils/cors';
import { createServices, type Dependencies } from './utils/create-services';
import { logAuthFailure, respondWithError } from './utils/errors';
import { registerRoutes } from './utils/register-routes';

export function createApp(dependencies: Dependencies) {
  const { config, db } = dependencies;
  const services = createServices(dependencies);
  const auth = createAuth(config, db, services.accounts);
  const appOrigin = new URL(config.APP_URL).origin;
  const elysia = new Elysia({ aot: false }).onError(({ request, error, code }) => respondWithError(request, error, code));
  registerRoutes(elysia, routes, createAuthenticator(auth, services), services);

  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') return withCors(appOrigin, request, preflight());
    const isAuth = new URL(request.url).pathname.startsWith('/api/auth/');
    try {
      const response = await (isAuth ? auth.handler(request) : elysia.handle(request));
      if (isAuth) await logAuthFailure(request, response);
      return withCors(appOrigin, request, response);
    } catch (error) {
      return withCors(appOrigin, request, respondWithError(request, error));
    }
  };
}
