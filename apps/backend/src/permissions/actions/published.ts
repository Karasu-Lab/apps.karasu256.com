import { isLive } from 'access';
import { AccessDeniedError, NotFoundError } from 'contract';
import { apkFileName } from '../../fdroid/index-v2';
import type { Actor, AppContext } from '../../routes/types';
import type { Services } from '../../utils/create-services';
import type { IPermissionAction } from '../types';
import { summarize } from './shared';

async function latestPublished({ apps }: Services, packageName: string) {
  const app = await apps.findByPackage(packageName);
  if (!app?.state.isPublished) throw new NotFoundError();
  const release = (await apps.releases(app.id)).find((candidate) => isLive(candidate) && candidate.publishedAt !== null);
  if (!release) throw new NotFoundError();
  return { app, release };
}

export class ListPublicAppsAction implements IPermissionAction<unknown, unknown> {
  async execute(_actor: Actor, { services }: AppContext<unknown>) {
    return (await services.apps.listPublished()).map((app) => ({
      ...summarize(app),
      iconUrl: app.icon ? services.storage.presignDownload(app.icon.key) : undefined,
    }));
  }
}

export class ReadPublicAppAction implements IPermissionAction<unknown, unknown> {
  async execute(_actor: Actor, { params, services }: AppContext<unknown>) {
    const { app, release } = await latestPublished(services, params.packageName);
    return {
      packageName: app.packageName,
      metadata: app.metadata,
      versionCode: release.versionCode,
      versionName: release.versionName,
      size: release.size,
      sha256: release.sha256,
      iconUrl: app.icon ? services.storage.presignDownload(app.icon.key) : null,
    };
  }
}

async function publishedVersion({ apps }: Services, packageName: string, versionCode: number) {
  const app = await apps.findByPackage(packageName);
  if (!app) throw new NotFoundError();
  const release = (await apps.releases(app.id)).find((candidate) => candidate.versionCode === versionCode && isLive(candidate));
  if (!release) throw new NotFoundError();
  if (!app.state.isPublished || release.publishedAt === null) throw new AccessDeniedError();
  return { app, release };
}

export class DownloadPublicAppAction implements IPermissionAction<number | undefined, unknown> {
  async execute(_actor: Actor, { params, data, services }: AppContext<number | undefined>) {
    const { app, release } =
      data === undefined ? await latestPublished(services, params.packageName) : await publishedVersion(services, params.packageName, data);
    return { url: services.storage.presignDownload(release.apkKey, 'GET', 300, apkFileName(app.packageName, release.versionCode)) };
  }
}
