import { appDetailSchema, appMetadataSchema, appStatusesSchema, appSummarySchema } from 'contract';
import { z } from 'zod';
import { OwnerOnly } from '../annotations/owner-only';
import {
  DeleteAppPermission,
  ListAppsPermission,
  PublishAppPermission,
  ReadAppPermission,
  UnpublishAppPermission,
  UpdateAppPermission,
} from '../permissions/apps';
import { execute } from '../permissions/execute';
import { parse } from '../utils/parse';
import type { Actor, AppContext, HttpMethod, IRouteHandler } from './types';

export class AppsHandler implements IRouteHandler {
  readonly authentication = 'session';

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ListAppsPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return z.array(appSummarySchema).parse(result);
  }
}

@OwnerOnly('app')
export class AppHandler implements IRouteHandler {
  readonly authentication = 'session';

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ReadAppPermission(), request, actor, context);
  }

  async PATCH(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new UpdateAppPermission(), request, actor, { ...context, data: parse(appMetadataSchema, context.data) });
  }

  async DELETE(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new DeleteAppPermission(), request, actor, context);
  }

  validate(method: HttpMethod, result: unknown) {
    return method === 'DELETE' ? z.object({ statuses: appStatusesSchema }).parse(result) : appDetailSchema.parse(result);
  }
}

@OwnerOnly('app')
export class PublishHandler implements IRouteHandler {
  readonly authentication = 'session';

  async POST(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new PublishAppPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return z.object({ statuses: appStatusesSchema }).parse(result);
  }
}

@OwnerOnly('app')
export class UnpublishHandler implements IRouteHandler {
  readonly authentication = 'session';

  async POST(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new UnpublishAppPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return z.object({ statuses: appStatusesSchema }).parse(result);
  }
}
