import { type AppMetadata, NoDataError } from 'contract';
import { isLive } from '../../lib/statuses';
import type { Actor, AppContext } from '../../routes/types';
import type { IPermissionAction } from '../types';
import { detail, ownedApp, replaceIcon, summarize } from './shared';

export class ListAppsAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { services }: AppContext<unknown>) {
    return (await services.apps.listOwned(userId)).map(summarize);
  }
}

export class ReadAppAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    return detail(services, userId, params.id);
  }
}

export class UpdateAppAction implements IPermissionAction<AppMetadata, unknown> {
  async execute({ userId }: Actor, { params, data, services }: AppContext<AppMetadata>) {
    const app = await ownedApp(services, userId, params.id);
    await services.apps.setMetadata(app.id, data);
    if (app.statuses.includes('PUBLISHED')) await services.fdroid.rebuild();
    return detail(services, userId, params.id);
  }
}

export class DeleteAppAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    const { apps, fdroid, storage } = services;
    const app = await ownedApp(services, userId, params.id);
    const releases = await apps.releases(app.id);
    for (const release of releases) await apps.markDeleted(release.id);
    await apps.setIcon(app.id, null);
    await apps.setPendingIcon(app.id, null);
    const statuses = await apps.refreshStatuses(app.id, false);
    await fdroid.rebuild();
    await storage.remove([
      app.icon?.key ?? null,
      app.pendingIcon?.key ?? null,
      ...releases.flatMap((release) => [release.apkKey, release.icon?.key ?? null]),
    ]);
    return { statuses };
  }
}

export class PublishAppAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    const app = await ownedApp(services, userId, params.id);
    const releases = (await services.apps.releases(app.id)).filter(isLive);
    if (releases.length === 0) throw new NoDataError();
    const icon = releases.find((release) => release.publishedAt === null && release.icon)?.icon;
    if (icon) await replaceIcon(services, app, icon);
    await services.apps.publishDrafts(app.id);
    const statuses = await services.apps.refreshStatuses(app.id, true);
    await services.fdroid.rebuild();
    return { statuses };
  }
}

export class UnpublishAppAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    const app = await ownedApp(services, userId, params.id);
    if (!(await services.apps.releases(app.id)).some(isLive)) throw new NoDataError();
    const statuses = await services.apps.refreshStatuses(app.id, false);
    await services.fdroid.rebuild();
    return { statuses };
  }
}
