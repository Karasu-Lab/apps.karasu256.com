import { DownloadPublicAppAction, ReadPublicAppAction } from './actions/published';
import type { IPermission } from './types';

export class ReadPublicAppPermission implements IPermission<unknown, unknown> {
  readonly id = 'published.read';
  readonly action = new ReadPublicAppAction();

  verify(): void {}
}

export class DownloadPublicAppPermission implements IPermission<number | undefined, unknown> {
  readonly id = 'published.download';
  readonly action = new DownloadPublicAppAction();

  verify(): void {}
}
