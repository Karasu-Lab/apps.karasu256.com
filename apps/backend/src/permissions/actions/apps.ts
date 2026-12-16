import { type AppMetadata, NoDataError, PackageRegisteredError, SigningNotRegisteredError } from 'contract';
import { isLive } from 'access';
import type { Actor, AppContext } from '../../routes/types';
import type { IPermissionAction } from '../types';
import { detail, ownedApp, replaceIcon, summarize, syncApkIcon } from './shared';

export class ListAppsAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { services }: AppContext<unknown>) {
    return (await services.apps.listOwned(userId)).map(summarize);
  }
}

export class CreateAppAction implements IPermissionAction<{ packageName: string }, unknown> {
  async execute({ userId }: Actor, { data, services }: AppContext<{ packageName: string }>) {
    const existing = await services.apps.findByPackage(data.packageName);
    if (existing && existing.ownerId !== userId) throw new PackageRegisteredError();
    if (existing) return summarize(existing);
    if (!(await services.accounts.findSigning(userId, data.packageName))) throw new SigningNotRegisteredError();
    return summarize(await services.apps.create(userId, data.packageName, { localized: {} }));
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
    if (data.iconVariant !== app.metadata.iconVariant) await syncApkIcon(services, userId, app.id);
    if (app.state.isPublished) await services.fdroid.rebuild();
    return detail(services, userId, params.id);
  }
}

export class ListVariantsAction implements IPermissionAction<unknown, string[]> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    const app = await ownedApp(services, userId, params.id);
    return services.apps.variants(app.id);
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
    await apps.removeVariants(app.id);
    await storage.remove([
      ...(await apps.removeApkIcons(app.id)),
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
    await syncApkIcon(services, userId, app.id);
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
