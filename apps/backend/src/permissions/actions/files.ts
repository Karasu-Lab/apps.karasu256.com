import { type ApkIconQuery, type AppFile, NoDataError, NoPendingIconError, NotFoundError, UploadMismatchError } from 'contract';
import { isLive } from 'access';
import type { App } from '../../repositories/apps';
import type { Actor, AppContext } from '../../routes/types';
import type { Services } from '../../utils/create-services';
import type { IPermissionAction } from '../types';
import { apkIcon, detail, ownedApp, replaceIcon, syncApkIcon } from './shared';

async function fileKey({ apps }: Services, app: App, fileId: string) {
  if (fileId === 'icon') {
    if (!app.icon) throw new NotFoundError();
    return { key: app.icon.key, release: null };
  }
  const release = (await apps.releases(app.id)).find((candidate) => candidate.id === fileId && isLive(candidate));
  if (!release) throw new NotFoundError();
  return { key: release.apkKey, release };
}

export class ListFilesAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>): Promise<AppFile[]> {
    const app = await ownedApp(services, userId, params.id);
    const releases = (await services.apps.releases(app.id)).filter(isLive);
    const apks: AppFile[] = releases.map((release) => ({
      id: release.id,
      type: 'apk',
      size: release.size,
      sha256: release.sha256,
      versionCode: release.versionCode,
    }));
    return app.icon ? [...apks, { id: 'icon', type: 'icon', size: app.icon.size, sha256: app.icon.sha256, versionCode: null }] : apks;
  }
}

export class ReadFileAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    const app = await ownedApp(services, userId, params.id);
    return { url: services.storage.presignDownload((await fileKey(services, app, params.fileId)).key) };
  }
}

export class DeleteFileAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    const { apps, fdroid, storage } = services;
    const app = await ownedApp(services, userId, params.id);
    const { key, release } = await fileKey(services, app, params.fileId);
    const published = app.state.isPublished;
    if (release) {
      await apps.markDeleted(release.id);
      await syncApkIcon(services, userId, app.id);
    } else {
      await apps.setIcon(app.id, null);
      await apps.clearReleaseIcons(app.id, key);
    }
    const statuses = await apps.refreshStatuses(app.id, published);
    if (published) await fdroid.rebuild();
    if (!(await apps.isApkIconKey(key))) await storage.remove([key]);
    return { statuses };
  }
}

export class ReadApkIconAction implements IPermissionAction<ApkIconQuery, Response> {
  async execute({ userId }: Actor, { params, data, services }: AppContext<ApkIconQuery>) {
    const app = await ownedApp(services, userId, params.id);
    const release = (await services.apps.releases(app.id)).find(
      (candidate) => isLive(candidate) && candidate.variant === data.variant && (data.version === undefined || candidate.versionCode === data.version)
    );
    if (!release) throw new NotFoundError();
    const icon = await apkIcon(services, release);
    if (!icon) throw new NotFoundError();
    return new Response(await services.storage.read(icon.key), {
      headers: { 'content-type': 'image/png', 'cache-control': 'private, no-cache' },
    });
  }
}

export class PrepareIconAction implements IPermissionAction<{ size: number; sha256: string }, unknown> {
  async execute({ userId }: Actor, { params, data, services }: AppContext<{ size: number; sha256: string }>) {
    const app = await ownedApp(services, userId, params.id);
    if (app.state.isDeleted) throw new NoDataError();
    const icon = { key: `apps/${app.id}/${crypto.randomUUID()}.png`, ...data };
    await services.storage.remove([app.pendingIcon?.key ?? null]);
    await services.apps.setPendingIcon(app.id, icon);
    return services.storage.presignUpload(icon.key, icon, 'image/png');
  }
}

export class CompleteIconAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    const app = await ownedApp(services, userId, params.id);
    if (!app.pendingIcon) throw new NoPendingIconError();
    if (!(await services.storage.matches(app.pendingIcon.key, app.pendingIcon))) {
      throw new UploadMismatchError({ cause: app.pendingIcon.key });
    }
    await replaceIcon(services, app, app.pendingIcon);
    await services.apps.setPendingIcon(app.id, null);
    if (app.state.isPublished) await services.fdroid.rebuild();
    return detail(services, userId, params.id);
  }
}
