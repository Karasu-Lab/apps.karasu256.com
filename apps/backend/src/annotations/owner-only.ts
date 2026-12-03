import { OwnedResource } from 'access';
import { NotFoundError } from 'contract';
import type { Actor, AppContext } from '../routes/types';
import { decorate } from './decorate';

async function owns(resource: OwnedResource, { userId, grant }: Actor, { params, data, services }: AppContext<unknown>): Promise<boolean> {
  switch (resource) {
    case OwnedResource.App:
      return (await services.apps.findOwned(userId, params.id)) !== null;
    case OwnedResource.Package: {
      const packageName = (data as { packageName?: unknown } | null)?.packageName;
      if (typeof packageName !== 'string') return true;
      const app = await services.apps.findByPackage(packageName);
      return !app || app.ownerId === userId;
    }
    case OwnedResource.Release:
      return (await services.apps.findOwnedRelease(userId, params.id))?.release.tokenId === grant?.id;
    case OwnedResource.Token:
      return (await services.accounts.listTokens(userId)).some((token) => token.id === params.id);
    case OwnedResource.Signing:
      return (await services.accounts.findSigning(userId, params.packageName)) !== null;
  }
}

export function OwnerOnly(resource: OwnedResource) {
  return decorate(
    (handle) =>
      async function (this: unknown, request, actor, context) {
        if (!(await owns(resource, actor, context))) throw new NotFoundError();
        return handle.call(this, request, actor, context);
      }
  );
}
