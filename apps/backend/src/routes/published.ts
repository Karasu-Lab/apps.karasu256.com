import { Authentication, type HttpMethod } from 'access';
import { downloadSchema, publicAppSchema } from 'contract';
import { z } from 'zod';
import { execute } from '../permissions/execute';
import { DownloadPublicAppPermission, ReadPublicAppPermission } from '../permissions/published';
import { parse } from '../utils/parse';
import type { Actor, AppContext, IRouteHandler } from './types';

export class PublicAppHandler implements IRouteHandler {
  readonly authentication = Authentication.None;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ReadPublicAppPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return publicAppSchema.parse(result);
  }
}

export class PublicDownloadHandler implements IRouteHandler {
  readonly authentication = Authentication.None;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    const version = new URL(request.url).searchParams.get('version') ?? undefined;
    return execute(new DownloadPublicAppPermission(), request, actor, {
      ...context,
      data: parse(z.coerce.number().int().positive().optional(), version),
    });
  }

  validate(_method: HttpMethod, result: unknown) {
    return downloadSchema.parse(result);
  }
}
