import {
  type createFingerprintSchema,
  type createTokenSchema,
  type Fingerprint,
  type mergeIdentitySchema,
  NotFoundError,
  PackageRegisteredError,
  type updateTokenSchema,
} from 'contract';
import type { z } from 'zod';
import { OIDC_PROVIDER_ID } from '../../lib/auth';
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

export class ListIdentityConflictsAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { services }: AppContext<unknown>) {
    return services.accounts.findIdentityConflicts(userId, OIDC_PROVIDER_ID);
  }
}

export class MergeIdentityAction implements IPermissionAction<z.output<typeof mergeIdentitySchema>, unknown> {
  async execute({ userId }: Actor, { data, services }: AppContext<z.output<typeof mergeIdentitySchema>>) {
    if (!(await services.accounts.mergeIdentity(userId, data.sourceId, OIDC_PROVIDER_ID))) throw new NotFoundError();
    return { ok: true };
  }
}

export class ListTokensAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { services }: AppContext<unknown>) {
    return services.accounts.listTokens(userId);
  }
}

export class CreateTokenAction implements IPermissionAction<TokenInput, unknown> {
  async execute({ userId }: Actor, { data, services }: AppContext<TokenInput>) {
    return services.accounts.createToken(userId, data.name, data.permissions, data.expiresAt ?? null);
  }
}

export class UpdateTokenAction implements IPermissionAction<z.output<typeof updateTokenSchema>, unknown> {
  async execute({ userId }: Actor, { params, data, services }: AppContext<z.output<typeof updateTokenSchema>>) {
    const token = await services.accounts.updateToken(userId, params.id, data.name, data.permissions);
    if (!token) throw new NotFoundError();
    return token;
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
    return services.accounts.listSigning(userId);
  }
}

export class CreateSigningAction implements IPermissionAction<SigningInput, unknown> {
  async execute({ userId }: Actor, { data: { packageName, ...fingerprint }, services }: AppContext<SigningInput>) {
    const app = await services.apps.findByPackage(packageName);
    const current = await services.accounts.findSigning(userId, packageName);
    const others = current?.fingerprints.filter(({ sha256 }) => sha256 !== fingerprint.sha256) ?? [];
    const signing = { packageName, latestVersion: current?.latestVersion ?? null, fingerprints: [...others, fingerprint] };
    if ((app && app.ownerId !== userId) || !(await services.accounts.saveSigning(userId, signing))) throw new PackageRegisteredError();
    return signing;
  }
}

export class UpdateFingerprintAction implements IPermissionAction<Fingerprint, unknown> {
  async execute({ userId }: Actor, { params, data, services }: AppContext<Fingerprint>) {
    const current = (await services.accounts.findSigning(userId, params.packageName))!;
    const { fingerprints } = current;
    const target = decodeURIComponent(params.sha256);
    if (!fingerprints.some(({ sha256 }) => sha256 === target)) throw new NotFoundError();
    const signing = {
      ...current,
      fingerprints: fingerprints
        .filter(({ sha256 }) => sha256 === target || sha256 !== data.sha256)
        .map((fingerprint) => (fingerprint.sha256 === target ? data : fingerprint)),
    };
    await services.accounts.saveSigning(userId, signing);
    return signing;
  }
}

export class DeleteFingerprintAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    const current = (await services.accounts.findSigning(userId, params.packageName))!;
    const target = decodeURIComponent(params.sha256);
    if (!current.fingerprints.some(({ sha256 }) => sha256 === target)) throw new NotFoundError();
    const signing = { ...current, fingerprints: current.fingerprints.filter(({ sha256 }) => sha256 !== target) };
    await services.accounts.saveSigning(userId, signing);
    return signing;
  }
}

export class ReadSigningAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    return services.accounts.findSigning(userId, params.packageName);
  }
}

export class DeleteSigningAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    await services.accounts.removeSigning(userId, params.packageName);
    return { ok: true };
  }
}
