import { ReadRepoAction } from './actions/repo';
import { SessionPermission } from './types';

export class ReadRepoPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'repo.read';
  readonly action = new ReadRepoAction();
}
