import { isLive } from 'access';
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
  if (!referenced && !(await apps.isApkIconKey(previous.key))) await storage.remove([previous.key]);
}

export async function apkIcon({ apkIcons, apps, storage }: Services, release: StoredRelease): Promise<App['icon']> {
  const stored = await apps.findApkIcon(release.sha256);
  if (stored) return stored;
  const png = await apkIcons.extract(release.size, (offset, length) => storage.readRange(release.apkKey, offset, length));
  if (!png) return null;

  const sha256 = Buffer.from(await crypto.subtle.digest('SHA-256', new Uint8Array(png))).toString('hex');
  const icon = { key: `apps/${release.appId}/icons/${release.variant}/${sha256}.png`, size: png.byteLength, sha256 };
  await storage.bucket.put(icon.key, png, { httpMetadata: { contentType: 'image/png' } });
  await apps.insertApkIcon(release, icon);
  return icon;
}

export async function syncApkIcon(services: Services, userId: string, appId: string): Promise<void> {
  const app = await ownedApp(services, userId, appId);
  const releases = (await services.apps.releases(app.id)).filter(isLive);
  const variants = [app.metadata.iconVariant, ...(await services.apps.variants(app.id))];
  const latest = variants.map((variant) => releases.find((release) => release.variant === variant)).find((release) => release !== undefined);
  if (!latest) return;
  const icon = await apkIcon(services, latest).catch((error) => {
    console.error(error);
    return null;
  });
  if (icon && app.icon?.key !== icon.key) await replaceIcon(services, app, icon);
}

export async function discard({ apps, storage }: Services, app: App, release: StoredRelease): Promise<void> {
  await apps.removeRelease(release.id);
  const iconInUse = release.icon !== null && release.icon.key === app.icon?.key;
  await storage.remove([release.apkKey, iconInUse ? null : (release.icon?.key ?? null)]);
  await apps.refreshStatuses(app.id, app.state.isPublished);
}
