export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

export type Method = (typeof METHODS)[number];

export const RESOURCE_METHODS = {
  profile: ['GET'],
  apps: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  signing: ['GET', 'POST', 'PUT', 'DELETE'],
  deploy: ['POST'],
} as const satisfies Record<string, readonly Method[]>;

export type Resource = keyof typeof RESOURCE_METHODS;

export const RESOURCES = Object.keys(RESOURCE_METHODS) as Resource[];

export type TokenPermissions = Partial<Record<Resource, Method[]>>;

export function allowsMethod(permissions: TokenPermissions, resource: Resource, method: string): boolean {
  return permissions[resource]?.includes((method === 'HEAD' ? 'GET' : method) as Method) ?? false;
}
