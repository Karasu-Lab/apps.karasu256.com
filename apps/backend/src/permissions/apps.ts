import { DeleteAppAction, ListAppsAction, PublishAppAction, ReadAppAction, UnpublishAppAction, UpdateAppAction } from './actions/apps';
import { SessionPermission } from './types';
import type { AppMetadata } from 'contract';

export class ListAppsPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.list';
  readonly action = new ListAppsAction();
}

export class ReadAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.read';
  readonly action = new ReadAppAction();
}

export class UpdateAppPermission extends SessionPermission<AppMetadata, unknown> {
  readonly id = 'app.update';
  readonly action = new UpdateAppAction();
}

export class DeleteAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.delete';
  readonly action = new DeleteAppAction();
}

export class PublishAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.publish';
  readonly action = new PublishAppAction();
}

export class UnpublishAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.unpublish';
  readonly action = new UnpublishAppAction();
}
