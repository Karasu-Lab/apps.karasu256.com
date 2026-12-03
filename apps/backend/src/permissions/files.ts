import { CompleteIconAction, DeleteFileAction, ListFilesAction, PrepareIconAction, ReadFileAction } from './actions/files';
import { SessionPermission } from './types';

export class ListFilesPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'file.list';
  readonly resource = 'apps';
  readonly action = new ListFilesAction();
}

export class ReadFilePermission extends SessionPermission<unknown, unknown> {
  readonly id = 'file.read';
  readonly resource = 'apps';
  readonly action = new ReadFileAction();
}

export class DeleteFilePermission extends SessionPermission<unknown, unknown> {
  readonly id = 'file.delete';
  readonly resource = 'apps';
  readonly action = new DeleteFileAction();
}

export class PrepareIconPermission extends SessionPermission<{ size: number; sha256: string }, unknown> {
  readonly id = 'icon.prepare';
  readonly resource = 'apps';
  readonly action = new PrepareIconAction();
}

export class CompleteIconPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'icon.complete';
  readonly resource = 'apps';
  readonly action = new CompleteIconAction();
}
