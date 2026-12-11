import { Resource } from 'access';
import type { createFingerprintSchema, createTokenSchema, Fingerprint, mergeIdentitySchema, updateTokenSchema } from 'contract';
import type { z } from 'zod';
import {
  CreateSigningAction,
  CreateTokenAction,
  DeleteFingerprintAction,
  DeleteSigningAction,
  ListIdentityConflictsAction,
  ListSigningAction,
  ListTokensAction,
  MergeIdentityAction,
  ReadProfileAction,
  ReadSigningAction,
  RevokeTokenAction,
  UpdateFingerprintAction,
  UpdateTokenAction,
} from './actions/accounts';
import { SessionPermission } from './types';

export class ListIdentityConflictsPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'identity.list';
  readonly action = new ListIdentityConflictsAction();
}

export class MergeIdentityPermission extends SessionPermission<z.output<typeof mergeIdentitySchema>, unknown> {
  readonly id = 'identity.merge';
  readonly action = new MergeIdentityAction();
}

export class ReadProfilePermission extends SessionPermission<unknown, unknown> {
  readonly id = 'profile.read';
  readonly resource = Resource.Profile;
  readonly action = new ReadProfileAction();
}

export class ListTokensPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'token.list';
  readonly action = new ListTokensAction();
}

export class CreateTokenPermission extends SessionPermission<z.output<typeof createTokenSchema>, unknown> {
  readonly id = 'token.create';
  readonly action = new CreateTokenAction();
}

export class UpdateTokenPermission extends SessionPermission<z.output<typeof updateTokenSchema>, unknown> {
  readonly id = 'token.update';
  readonly action = new UpdateTokenAction();
}

export class RevokeTokenPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'token.revoke';
  readonly action = new RevokeTokenAction();
}

export class ListSigningPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'signing.list';
  readonly resource = Resource.Signing;
  readonly action = new ListSigningAction();
}

export class CreateSigningPermission extends SessionPermission<z.output<typeof createFingerprintSchema>, unknown> {
  readonly id = 'signing.create';
  readonly resource = Resource.Signing;
  readonly action = new CreateSigningAction();
}

export class ReadSigningPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'signing.read';
  readonly resource = Resource.Signing;
  readonly action = new ReadSigningAction();
}

export class UpdateFingerprintPermission extends SessionPermission<Fingerprint, unknown> {
  readonly id = 'signing.update';
  readonly resource = Resource.Signing;
  readonly action = new UpdateFingerprintAction();
}

export class DeleteFingerprintPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'signing.fingerprint.delete';
  readonly resource = Resource.Signing;
  readonly action = new DeleteFingerprintAction();
}

export class DeleteSigningPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'signing.delete';
  readonly resource = Resource.Signing;
  readonly action = new DeleteSigningAction();
}
