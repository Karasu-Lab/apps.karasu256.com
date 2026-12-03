import { DownloadPublicAppAction, ListPublicAppsAction, ReadPublicAppAction } from './actions/published';
import type { IPermission } from './types';

export class ListPublicAppsPermission implements IPermission<unknown, unknown> {
  readonly id = 'published.list';
  readonly action = new ListPublicAppsAction();

  verify(): void {}
}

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
