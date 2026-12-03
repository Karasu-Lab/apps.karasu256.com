import { Resource } from 'access';
import type { AppMetadata } from 'contract';
import {
  CreateAppAction,
  DeleteAppAction,
  ListAppsAction,
  PublishAppAction,
  ReadAppAction,
  UnpublishAppAction,
  UpdateAppAction,
} from './actions/apps';
import { SessionPermission } from './types';

export class ListAppsPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.list';
  readonly resource = Resource.Apps;
  readonly action = new ListAppsAction();
}

export class CreateAppPermission extends SessionPermission<{ packageName: string }, unknown> {
  readonly id = 'app.create';
  readonly resource = Resource.Apps;
  readonly action = new CreateAppAction();
}

export class ReadAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.read';
  readonly resource = Resource.Apps;
  readonly action = new ReadAppAction();
}

export class UpdateAppPermission extends SessionPermission<AppMetadata, unknown> {
  readonly id = 'app.update';
  readonly resource = Resource.Apps;
  readonly action = new UpdateAppAction();
}

export class DeleteAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.delete';
  readonly resource = Resource.Apps;
  readonly action = new DeleteAppAction();
}

export class PublishAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.publish';
  readonly resource = Resource.Apps;
  readonly action = new PublishAppAction();
}

export class UnpublishAppPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'app.unpublish';
  readonly resource = Resource.Apps;
  readonly action = new UnpublishAppAction();
}
