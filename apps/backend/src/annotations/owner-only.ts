import { NotFoundError } from 'contract';
import type { Actor, AppContext, Handle } from '../routes/types';

type Resource = 'app' | 'package' | 'release' | 'token' | 'signing';

async function owns(resource: Resource, { userId, grant }: Actor, { params, data, services }: AppContext<unknown>): Promise<boolean> {
  switch (resource) {
    case 'app':
      return (await services.apps.findOwned(userId, params.id)) !== null;
    case 'package': {
      const packageName = (data as { packageName?: unknown } | null)?.packageName;
      if (typeof packageName !== 'string') return true;
      const app = await services.apps.findByPackage(packageName);
      return !app || app.ownerId === userId;
    }
    case 'release':
      return (await services.apps.findOwnedRelease(userId, params.id))?.release.tokenId === grant?.id;
    case 'token':
      return (await services.accounts.listTokens(userId)).some((token) => token.id === params.id);
    case 'signing':
      return (await services.accounts.findFingerprint(userId, params.packageName)) !== null;
  }
}

function guard(resource: Resource, handle: Handle): Handle {
  return async function (this: unknown, request, actor, context) {
    if (!(await owns(resource, actor, context))) throw new NotFoundError();
    return handle.call(this, request, actor, context);
  };
}

export function OwnerOnly(resource: Resource) {
  return (target: object, _key?: string, descriptor?: TypedPropertyDescriptor<Handle>) => {
    if (descriptor) {
      descriptor.value = guard(resource, descriptor.value!);
      return;
    }
    const { prototype } = target as { prototype: object };
    for (const method of ['GET', 'PUT', 'PATCH', 'POST', 'DELETE']) {
      const handle: Handle | undefined = Reflect.get(prototype, method);
      if (handle) Reflect.set(prototype, method, guard(resource, handle));
    }
  };
}
