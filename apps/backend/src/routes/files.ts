import { Authentication, HttpMethod, OwnedResource } from 'access';
import { apkIconQuerySchema, appDetailSchema, appFileSchema, appStatusesSchema, iconUploadSchema } from 'contract';
import { z } from 'zod';
import { OwnerOnly } from '../annotations/owner-only';
import { execute } from '../permissions/execute';
import {
  CompleteIconPermission,
  DeleteFilePermission,
  ListFilesPermission,
  PrepareIconPermission,
  ReadApkIconPermission,
  ReadFilePermission,
} from '../permissions/files';
import { parse } from '../utils/parse';
import type { Actor, AppContext, IRouteHandler } from './types';

@OwnerOnly(OwnedResource.App)
export class FilesHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ListFilesPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return z.array(appFileSchema).parse(result);
  }
}

@OwnerOnly(OwnedResource.App)
export class FileHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ReadFilePermission(), request, actor, context);
  }

  async DELETE(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new DeleteFilePermission(), request, actor, context);
  }

  validate(method: HttpMethod, result: unknown) {
    return method === HttpMethod.DELETE ? z.object({ statuses: appStatusesSchema }).parse(result) : z.object({ url: z.string() }).parse(result);
  }
}

@OwnerOnly(OwnedResource.App)
export class ApkIconHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    const query = Object.fromEntries(new URL(request.url).searchParams);
    return execute(new ReadApkIconPermission(), request, actor, { ...context, data: parse(apkIconQuerySchema, query) });
  }

  validate(_method: HttpMethod, result: unknown) {
    return z.instanceof(Response).parse(result);
  }
}

@OwnerOnly(OwnedResource.App)
export class IconHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async PUT(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new PrepareIconPermission(), request, actor, { ...context, data: parse(iconUploadSchema, context.data) });
  }

  validate(_method: HttpMethod, result: unknown) {
    return z.looseObject({ url: z.string(), headers: z.record(z.string(), z.string()) }).parse(result);
  }
}

@OwnerOnly(OwnedResource.App)
export class IconCompletionHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async POST(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new CompleteIconPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return appDetailSchema.parse(result);
  }
}
