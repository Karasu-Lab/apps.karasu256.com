import type { AppDetail, AppSummary } from 'contract';
import { releaseSchema } from 'contract';
import type { App, StoredRelease } from '../../repositories/apps';
import type { Services } from '../../utils/create-services';

export async function ownedApp({ apps }: Services, userId: string, appId: string): Promise<App> {
  return (await apps.findOwned(userId, appId)) as App;
}

export const summarize = (app: App): AppSummary => ({
  id: app.id,
  packageName: app.packageName,
  statuses: app.statuses,
  metadata: app.metadata,
  hasIcon: app.icon !== null,
  updatedAt: app.updatedAt,
});

export async function detail(services: Services, userId: string, appId: string): Promise<AppDetail> {
  const app = await ownedApp(services, userId, appId);
  const releases = await services.apps.releases(app.id);
  return { ...summarize(app), releases: releases.map((release) => releaseSchema.parse(release)) };
}

export async function replaceIcon({ apps, storage }: Services, app: App, icon: NonNullable<App['icon']>): Promise<void> {
  const previous = app.icon;
  await apps.setIcon(app.id, icon);
  if (!previous || previous.key === icon.key) return;
  const referenced = (await apps.releases(app.id)).some((release) => release.deletedAt === null && release.icon?.key === previous.key);
  if (!referenced) await storage.remove([previous.key]);
}

export async function discard({ apps, storage }: Services, app: App, release: StoredRelease): Promise<void> {
  await apps.removeRelease(release.id);
  const iconInUse = release.icon !== null && release.icon.key === app.icon?.key;
  await storage.remove([release.apkKey, iconInUse ? null : (release.icon?.key ?? null)]);
  await apps.refreshStatuses(app.id, app.statuses.includes('PUBLISHED'));
}
