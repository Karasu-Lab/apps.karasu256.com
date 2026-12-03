import type { AppMetadata } from 'contract';
import { DeleteAppAction, ListAppsAction, PublishAppAction, ReadAppAction, UnpublishAppAction, UpdateAppAction } from './actions/apps';
import { SessionPermission } from './types';

export class ListAppsPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.list';
  readonly resource = 'apps';
  readonly action = new ListAppsAction();
}

export class ReadAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.read';
  readonly resource = 'apps';
  readonly action = new ReadAppAction();
}

export class UpdateAppPermission extends SessionPermission<AppMetadata, unknown> {
  readonly id = 'app.update';
  readonly resource = 'apps';
  readonly action = new UpdateAppAction();
}

export class DeleteAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.delete';
  readonly resource = 'apps';
  readonly action = new DeleteAppAction();
}

export class PublishAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.publish';
  readonly resource = 'apps';
  readonly action = new PublishAppAction();
}

export class UnpublishAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.unpublish';
  readonly resource = 'apps';
  readonly action = new UnpublishAppAction();
}
