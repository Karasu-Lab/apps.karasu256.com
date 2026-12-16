import { Resource } from 'access';
import type { ApkIconQuery } from 'contract';
import { CompleteIconAction, DeleteFileAction, ListFilesAction, PrepareIconAction, ReadApkIconAction, ReadFileAction } from './actions/files';
import { SessionPermission } from './types';

export class ReadApkIconPermission extends SessionPermission<ApkIconQuery, Response> {
  readonly id = 'icon.read';
  readonly resource = Resource.Apps;
  readonly action = new ReadApkIconAction();
}

export class ListFilesPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'file.list';
  readonly resource = Resource.Apps;
  readonly action = new ListFilesAction();
}

export class ReadFilePermission extends SessionPermission<unknown, unknown> {
  readonly id = 'file.read';
  readonly resource = Resource.Apps;
  readonly action = new ReadFileAction();
}

export class DeleteFilePermission extends SessionPermission<unknown, unknown> {
  readonly id = 'file.delete';
  readonly resource = Resource.Apps;
  readonly action = new DeleteFileAction();
}

export class PrepareIconPermission extends SessionPermission<{ size: number; sha256: string }, unknown> {
  readonly id = 'icon.prepare';
  readonly resource = Resource.Apps;
  readonly action = new PrepareIconAction();
}

export class CompleteIconPermission extends SessionPermission<unknown, unknown> {
  readonly id = 'icon.complete';
  readonly resource = Resource.Apps;
  readonly action = new CompleteIconAction();
}
