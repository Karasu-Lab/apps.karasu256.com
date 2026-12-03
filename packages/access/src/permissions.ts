export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  PATCH = 'PATCH',
  DELETE = 'DELETE',
}

export enum Resource {
  Profile = 'profile',
  Apps = 'apps',
  Signing = 'signing',
  Deploy = 'deploy',
}

export enum OwnedResource {
  App = 'app',
  Package = 'package',
  Release = 'release',
  Token = 'token',
  Signing = 'signing',
}

export enum Authentication {
  Session = 'session',
  Token = 'token',
  None = 'none',
}

export type TokenPermissions = Partial<Record<Resource, HttpMethod[]>>;

export const isSafeMethod = (method: string) => method === HttpMethod.GET || method === 'HEAD';

export class TokenScopes {
  constructor(private readonly permissions: TokenPermissions = {}) {}

  static methodsOf(resource: Resource): HttpMethod[] {
    switch (resource) {
      case Resource.Profile:
        return [HttpMethod.GET];
      case Resource.Apps:
        return Object.values(HttpMethod);
      case Resource.Signing:
        return [HttpMethod.GET, HttpMethod.POST, HttpMethod.PUT, HttpMethod.DELETE];
      case Resource.Deploy:
        return [HttpMethod.POST];
    }
  }

  get isEmpty(): boolean {
    return !Object.values(this.permissions).some((methods) => methods.length > 0);
  }

  get isValid(): boolean {
    return this.entries().every(([resource, methods]) => methods.every((method) => TokenScopes.methodsOf(resource).includes(method)));
  }

  entries(): [Resource, HttpMethod[]][] {
    return Object.entries(this.permissions) as [Resource, HttpMethod[]][];
  }

  has(resource: Resource): boolean {
    return this.permissions[resource] !== undefined;
  }

  allows(resource: Resource, method: string): boolean {
    const requested = method === 'HEAD' ? HttpMethod.GET : method;
    return this.permissions[resource]?.some((allowed) => allowed === requested) ?? false;
  }

  withResource(resource: Resource, enabled: boolean): TokenScopes {
    const { [resource]: _, ...rest } = this.permissions;
    return new TokenScopes(enabled ? { ...rest, [resource]: TokenScopes.methodsOf(resource) } : rest);
  }

  withMethod(resource: Resource, method: HttpMethod, enabled: boolean): TokenScopes {
    const others = (this.permissions[resource] ?? []).filter((value) => value !== method);
    return new TokenScopes({ ...this.permissions, [resource]: enabled ? [...others, method] : others });
  }

  toJSON(): TokenPermissions {
    return this.permissions;
  }
}
