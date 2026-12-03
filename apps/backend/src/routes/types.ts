import type { TokenGrant } from '../repositories/accounts';
import type { Services } from '../utils/create-services';

export type Authentication = 'session' | 'token' | 'none';

export type Actor = { userId: string; grant: TokenGrant | null };

export type AppContext<T> = { params: Record<string, string>; data: T; services: Services };

export type HttpMethod = 'GET' | 'PUT' | 'PATCH' | 'POST' | 'DELETE';

export type Handle = (request: Request, actor: Actor, context: AppContext<unknown>) => Promise<unknown>;

export interface IRouteHandler {
  readonly authentication: Authentication;
  GET?: Handle;
  PUT?: Handle;
  PATCH?: Handle;
  POST?: Handle;
  DELETE?: Handle;
  validate(method: HttpMethod, result: unknown): unknown;
}
