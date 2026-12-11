import { Authentication, HttpMethod, OwnedResource } from 'access';
import {
  appSigningSchema,
  createFingerprintSchema,
  createTokenSchema,
  deployTokenSchema,
  identityConflictSchema,
  mergeIdentitySchema,
  profileSchema,
  updateFingerprintSchema,
  updateTokenSchema,
} from 'contract';
import { z } from 'zod';
import { APIKeyUnaccessable } from '../annotations/api-key-unaccessable';
import { OwnerOnly } from '../annotations/owner-only';
import {
  CreateSigningPermission,
  CreateTokenPermission,
  DeleteFingerprintPermission,
  DeleteSigningPermission,
  ListIdentityConflictsPermission,
  ListSigningPermission,
  ListTokensPermission,
  MergeIdentityPermission,
  ReadProfilePermission,
  ReadSigningPermission,
  RevokeTokenPermission,
  UpdateFingerprintPermission,
  UpdateTokenPermission,
} from '../permissions/accounts';
import { execute } from '../permissions/execute';
import { parse } from '../utils/parse';
import type { Actor, AppContext, IRouteHandler } from './types';

export class ProfileHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ReadProfilePermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return profileSchema.parse(result);
  }
}

@APIKeyUnaccessable()
export class IdentityHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ListIdentityConflictsPermission(), request, actor, context);
  }

  async POST(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new MergeIdentityPermission(), request, actor, { ...context, data: parse(mergeIdentitySchema, context.data) });
  }

  validate(method: HttpMethod, result: unknown) {
    return method === HttpMethod.POST ? z.object({ ok: z.literal(true) }).parse(result) : z.array(identityConflictSchema).parse(result);
  }
}

@APIKeyUnaccessable()
export class TokensHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ListTokensPermission(), request, actor, context);
  }

  async POST(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new CreateTokenPermission(), request, actor, { ...context, data: parse(createTokenSchema, context.data) });
  }

  validate(method: HttpMethod, result: unknown) {
    return method === HttpMethod.POST
      ? z.object({ token: deployTokenSchema, secret: z.string() }).parse(result)
      : z.array(deployTokenSchema).parse(result);
  }
}

@APIKeyUnaccessable()
@OwnerOnly(OwnedResource.Token)
export class TokenHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async PUT(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new UpdateTokenPermission(), request, actor, { ...context, data: parse(updateTokenSchema, context.data) });
  }

  async DELETE(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new RevokeTokenPermission(), request, actor, context);
  }

  validate(method: HttpMethod, result: unknown) {
    return method === HttpMethod.PUT ? deployTokenSchema.parse(result) : z.object({ ok: z.literal(true) }).parse(result);
  }
}

export class SigningListHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ListSigningPermission(), request, actor, context);
  }

  async POST(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new CreateSigningPermission(), request, actor, { ...context, data: parse(createFingerprintSchema, context.data) });
  }

  validate(method: HttpMethod, result: unknown) {
    return method === HttpMethod.POST ? appSigningSchema.parse(result) : z.array(appSigningSchema).parse(result);
  }
}

@OwnerOnly(OwnedResource.Signing)
export class SigningFingerprintHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async PUT(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new UpdateFingerprintPermission(), request, actor, { ...context, data: parse(updateFingerprintSchema, context.data) });
  }

  async DELETE(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new DeleteFingerprintPermission(), request, actor, context);
  }

  validate(_method: HttpMethod, result: unknown) {
    return appSigningSchema.parse(result);
  }
}

@OwnerOnly(OwnedResource.Signing)
export class SigningHandler implements IRouteHandler {
  readonly authentication = Authentication.Session;

  async GET(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new ReadSigningPermission(), request, actor, context);
  }

  async DELETE(request: Request, actor: Actor, context: AppContext<unknown>) {
    return execute(new DeleteSigningPermission(), request, actor, context);
  }

  validate(method: HttpMethod, result: unknown) {
    return method === HttpMethod.DELETE ? z.object({ ok: z.literal(true) }).parse(result) : appSigningSchema.parse(result);
  }
}
