import { Authentication, HttpMethod, OwnedResource } from 'access';
import { appDetailSchema, appMetadataSchema, appStatusesSchema, appSummarySchema, buildVariantSchema, createAppSchema } from 'contract';
import { z } from 'zod';
import { OwnerOnly } from '../annotations/owner-only';
import {
  CreateAppPermission,
  DeleteAppPermission,
  ListAppsPermission,
  ListVariantsPermission,
  PublishAppPermission,
  ReadAppPermission,
  UnpublishAppPermission,
  UpdateAppPermission,
} from '../permissions/apps';
import { execute } from '../permissions/execute';
import { parse } from '../utils/parse';
import type { Actor, AppContext, IRouteHandler } from './types';

export class AppsHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ListAppsPermission(), request, actor, context);
  }

  async POST(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new CreateAppPermission(), request, actor, { ...context, data: parse(createAppSchema, context.data) });
  }

  validate(method: HttpMethod, result: unknown) {
    return method === HttpMethod.POST ? appSummarySchema.parse(result) : z.array(appSummarySchema).parse(result);
  }
}

@OwnerOnly(OwnedResource.App)
export class AppHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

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
    return method === HttpMethod.DELETE ? z.object({ statuses: appStatusesSchema }).parse(result) : appDetailSchema.parse(result);
  }
}

@OwnerOnly(OwnedResource.App)
export class VariantsHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ListVariantsPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return z.array(buildVariantSchema).parse(result);
  }
}

@OwnerOnly(OwnedResource.App)
export class PublishHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async POST(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new PublishAppPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return z.object({ statuses: appStatusesSchema }).parse(result);
  }
}

@OwnerOnly(OwnedResource.App)
export class UnpublishHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async POST(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new UnpublishAppPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return z.object({ statuses: appStatusesSchema }).parse(result);
  }
}
