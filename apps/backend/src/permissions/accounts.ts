import type { createFingerprintSchema, createTokenSchema, Fingerprint } from 'contract';
import type { z } from 'zod';
import {
  CreateSigningAction,
  CreateTokenAction,
  DeleteFingerprintAction,
  DeleteSigningAction,
  UpdateFingerprintAction,
  ListSigningAction,
  ListTokensAction,
  ReadProfileAction,
  ReadSigningAction,
  RevokeTokenAction,
} from './actions/accounts';
import { SessionPermission } from './types';

export class ReadProfilePermission extends SessionPermission<unknown, unknown> {
  readonly id = 'profile.read';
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

export class RevokeTokenPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'token.revoke';
  readonly action = new RevokeTokenAction();
}

export class ListSigningPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'signing.list';
  readonly action = new ListSigningAction();
}

export class CreateSigningPermission extends SessionPermission<z.output<typeof createFingerprintSchema>, unknown> {
  readonly id = 'signing.create';
  readonly action = new CreateSigningAction();
}

export class ReadSigningPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'signing.read';
  readonly action = new ReadSigningAction();
}

export class UpdateFingerprintPermission extends SessionPermission<Fingerprint, unknown> {
  readonly id = 'signing.update';
  readonly action = new UpdateFingerprintAction();
}

export class DeleteFingerprintPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'signing.fingerprint.delete';
  readonly action = new DeleteFingerprintAction();
}

export class DeleteSigningPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'signing.delete';
  readonly action = new DeleteSigningAction();
}
