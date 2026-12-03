import { type createFingerprintSchema, type createTokenSchema, encodeMethods, NotFoundError, PackageRegisteredError } from 'contract';
import type { z } from 'zod';
import type { Actor, AppContext } from '../../routes/types';
import type { IPermissionAction } from '../types';

type TokenInput = z.output<typeof createTokenSchema>;
type SigningInput = z.output<typeof createFingerprintSchema>;

export class ReadProfileAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { services }: AppContext<unknown>) {
    const profile = await services.accounts.findProfile(userId);
    if (!profile) throw new NotFoundError();
    return profile;
  }
}

export class ListTokensAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { services }: AppContext<unknown>) {
    return services.accounts.listTokens(userId);
  }
}

export class CreateTokenAction implements IPermissionAction<TokenInput, unknown> {
  async execute({ userId }: Actor, { data, services }: AppContext<TokenInput>) {
    return services.accounts.createToken(userId, data.name, encodeMethods(data.methods), data.expiresAt ?? null);
  }
}

export class RevokeTokenAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    await services.accounts.revokeToken(userId, params.id);
    return { ok: true };
  }
}

export class ListSigningAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { services }: AppContext<unknown>) {
    return services.accounts.listFingerprints(userId);
  }
}

export class CreateSigningAction implements IPermissionAction<SigningInput, unknown> {
  async execute({ userId }: Actor, { data, services }: AppContext<SigningInput>) {
    const app = await services.apps.findByPackage(data.packageName);
    if ((app && app.ownerId !== userId) || !(await services.accounts.saveFingerprint(userId, data))) throw new PackageRegisteredError();
    return data;
  }
}

export class ReadSigningAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    return services.accounts.findFingerprint(userId, params.packageName);
  }
}

export class DeleteSigningAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    await services.accounts.removeFingerprint(userId, params.packageName);
    return { ok: true };
  }
}
