import { REPO_PATH } from '../fdroid/repository';
import {
  IdentityHandler,
  ProfileHandler,
  SigningFingerprintHandler,
  SigningHandler,
  SigningListHandler,
  TokenHandler,
  TokensHandler,
} from './accounts';
import { AppHandler, AppsHandler, PublishHandler, UnpublishHandler, VariantsHandler } from './apps';
import { DeployCompletionHandler, DeployHandler } from './deploys';
import { ApkIconHandler, FileHandler, FilesHandler, IconCompletionHandler, IconHandler } from './files';
import { PublicAppHandler, PublicAppsHandler, PublicDownloadHandler } from './published';
import { RepoFileHandler, RepoHandler } from './repo';
import type { IRouteHandler } from './types';

export const routes: [string, IRouteHandler][] = [
  ['/api/me', new ProfileHandler()],
  ['/api/identity', new IdentityHandler()],
  ['/api/deploy', new DeployHandler()],
  ['/api/deploy/:id/complete', new DeployCompletionHandler()],
  ['/api/apps', new AppsHandler()],
  ['/api/apps/:id', new AppHandler()],
  ['/api/apps/:id/variants', new VariantsHandler()],
  ['/api/apps/:id/publish', new PublishHandler()],
  ['/api/apps/:id/unpublish', new UnpublishHandler()],
  ['/api/apps/:id/files', new FilesHandler()],
  ['/api/apps/:id/files/:fileId', new FileHandler()],
  ['/api/apps/:id/apk-icon', new ApkIconHandler()],
  ['/api/apps/:id/icon', new IconHandler()],
  ['/api/apps/:id/icon/complete', new IconCompletionHandler()],
  ['/api/tokens', new TokensHandler()],
  ['/api/tokens/:id', new TokenHandler()],
  ['/api/signing', new SigningListHandler()],
  ['/api/signing/:packageName', new SigningHandler()],
  ['/api/signing/:packageName/:sha256', new SigningFingerprintHandler()],
  ['/api/repo', new RepoHandler()],
  ['/api/published', new PublicAppsHandler()],
  ['/api/published/:packageName', new PublicAppHandler()],
  ['/api/published/:packageName/download', new PublicDownloadHandler()],
  [`${REPO_PATH}/*`, new RepoFileHandler()],
];
