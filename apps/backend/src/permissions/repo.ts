import { ReadRepoAction } from './actions/repo';
import type { IPermission } from './types';

export class ReadRepoPermission implements IPermission<unknown, unknown> {
  readonly id = 'repo.read';
  readonly action = new ReadRepoAction();

  verify(): void {}
}
