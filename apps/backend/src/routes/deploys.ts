import { Authentication, type HttpMethod, OwnedResource } from 'access';
import { appStatusesSchema, deployRequestSchema, UnsupportedAppBundleError } from 'contract';
import { z } from 'zod';
import { OwnerOnly } from '../annotations/owner-only';
import { CompleteDeployPermission, CreateDeployPermission } from '../permissions/deploys';
import { execute } from '../permissions/execute';
import { isAppBundle } from '../utils/is-app-bundle';
import { parse } from '../utils/parse';
import type { Actor, AppContext, IRouteHandler } from './types';

@OwnerOnly(OwnedResource.Package)
export class DeployHandler implements IRouteHandler {
  readonly authentication = Authentication.Token;

  async POST(request: Request, actor: Actor, context: AppContext<unknown>) {
    if (isAppBundle(context.data)) throw new UnsupportedAppBundleError();
    return execute(new CreateDeployPermission(), request, actor, { ...context, data: parse(deployRequestSchema, context.data) });
  }

  validate(_method: HttpMethod, result: unknown) {
    const upload = z.looseObject({ url: z.string(), headers: z.record(z.string(), z.string()) });
    return z.object({ deployId: z.string(), appId: z.string(), uploads: z.object({ apk: upload, icon: upload.optional() }) }).parse(result);
  }
}

@OwnerOnly(OwnedResource.Release)
export class DeployCompletionHandler implements IRouteHandler {
  readonly authentication = Authentication.Token;

  async POST(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new CompleteDeployPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return z.object({ appId: z.string(), statuses: appStatusesSchema }).parse(result);
  }
}
