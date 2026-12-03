import { Authentication, type HttpMethod } from 'access';
import { repoInfoSchema } from 'contract';
import { serveRepoFile } from '../fdroid/serve';
import { execute } from '../permissions/execute';
import { ReadRepoPermission } from '../permissions/repo';
import type { Actor, AppContext, IRouteHandler } from './types';

export class RepoHandler implements IRouteHandler {
  readonly authentication = Authentication.None;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ReadRepoPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return repoInfoSchema.parse(result);
  }
}

export class RepoFileHandler implements IRouteHandler {
  readonly authentication = Authentication.None;

  async GET(request: Request, _actor: Actor, { params, services }: AppContext<unknown>) {
    return serveRepoFile(services.fdroid, services.storage, services.fetch, request, params['*']);
  }

  validate(_method: HttpMethod, result: unknown) {
    return result;
  }
}
