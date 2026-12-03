import { Authentication } from 'access';
import { UnauthorizedError } from 'contract';
import type { createAuth } from '../lib/auth';
import type { Actor } from '../routes/types';
import type { Services } from './create-services';

export function createAuthenticator(auth: ReturnType<typeof createAuth>, { accounts }: Services) {
  return async (authentication: Authentication, request: Request): Promise<Actor> => {
    if (authentication === Authentication.None) return { userId: '', grant: null };
    const secret = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    if (authentication === Authentication.Session && !secret) {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) throw new UnauthorizedError();
      return { userId: session.user.id, grant: null };
    }
    const grant = secret ? await accounts.verifyToken(secret) : null;
    if (!grant) throw new UnauthorizedError();
    return { userId: grant.userId, grant };
  };
}
