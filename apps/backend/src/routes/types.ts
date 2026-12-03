import type { Authentication, HttpMethod } from 'access';
import type { TokenGrant } from '../repositories/accounts';
import type { Services } from '../utils/create-services';

export type Actor = { userId: string; grant: TokenGrant | null };

export type AppContext<T> = { params: Record<string, string>; data: T; services: Services };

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
