import { allowsMethod, InvalidOriginError, type Resource, TokenMethodNotAllowedError, UnauthorizedError } from 'contract';
import type { Actor, AppContext } from '../routes/types';

export interface IPermissionAction<TInput, TResult> {
  execute(actor: Actor, context: AppContext<TInput>): Promise<TResult>;
}

export interface IPermission<TInput, TResult> {
  readonly id: string;
  readonly action: IPermissionAction<TInput, TResult>;
  verify(request: Request, actor: Actor, context: AppContext<TInput>): void;
}

export abstract class SessionPermission<TInput, TResult> implements IPermission<TInput, TResult> {
  abstract readonly id: string;
  abstract readonly action: IPermissionAction<TInput, TResult>;
  readonly resource?: Resource;

  verify(request: Request, { userId, grant }: Actor, { services }: AppContext<TInput>): void {
    if (grant) {
      if (!this.resource) throw new UnauthorizedError();
      if (!allowsMethod(grant.permissions, this.resource, request.method)) throw new TokenMethodNotAllowedError();
      return;
    }
    if (!userId) throw new UnauthorizedError();
    const safe = request.method === 'GET' || request.method === 'HEAD';
    if (!safe && request.headers.get('origin') !== new URL(services.config.APP_URL).origin) throw new InvalidOriginError();
  }
}

export abstract class TokenPermission<TInput, TResult> implements IPermission<TInput, TResult> {
  abstract readonly id: string;
  abstract readonly action: IPermissionAction<TInput, TResult>;

  verify(request: Request, { grant }: Actor): void {
    if (!grant) throw new UnauthorizedError();
    if (!allowsMethod(grant.permissions, 'deploy', request.method)) throw new TokenMethodNotAllowedError();
  }
}
