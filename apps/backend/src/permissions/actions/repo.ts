import type { Actor, AppContext } from '../../routes/types';
import type { IPermissionAction } from '../types';

export class ReadRepoAction implements IPermissionAction<unknown, unknown> {
  async execute(_actor: Actor, { services }: AppContext<unknown>) {
    return services.fdroid.info();
  }
}
