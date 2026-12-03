import {
  type AppDetail,
  AppError,
  type AppFile,
  type AppMetadata,
  type AppSummary,
  type deployRequestSchema,
  ErrorCode,
  releaseSchema,
} from 'contract';
import type { z } from 'zod';
import type { FdroidRepository } from '../fdroid/repository';
import { isLive } from '../lib/statuses';
import type { Storage } from '../lib/storage';
import type { AccountRepository, TokenGrant } from '../repositories/accounts';
import type { App, AppRepository, StoredRelease } from '../repositories/apps';

type DeployInput = z.output<typeof deployRequestSchema>;

const summarize = (app: App): AppSummary => ({
  id: app.id,
  packageName: app.packageName,
  statuses: app.statuses,
  metadata: app.metadata,
  hasIcon: app.icon !== null,
  updatedAt: app.updatedAt,
});

export class AppService {
  constructor(
    private readonly apps: AppRepository,
    private readonly accounts: AccountRepository,
    private readonly storage: Storage,
    private readonly fdroid: FdroidRepository
  ) {}

  private async owned(userId: string, appId: string): Promise<App> {
    const app = await this.apps.findOwned(userId, appId);
    if (!app) throw new AppError(ErrorCode.NOT_FOUND);
    return app;
  }

  async list(userId: string): Promise<AppSummary[]> {
    return (await this.apps.listOwned(userId)).map(summarize);
  }

  async detail(userId: string, appId: string): Promise<AppDetail> {
    const app = await this.owned(userId, appId);
    const releases = await this.apps.releases(app.id);
    return { ...summarize(app), releases: releases.map((release) => releaseSchema.parse(release)) };
  }

  async deploy(grant: TokenGrant, input: DeployInput) {
    let app = await this.apps.findByPackage(input.packageName);
    if (app && app.ownerId !== grant.userId) throw new AppError(ErrorCode.NOT_FOUND);

    const fingerprints = await this.accounts.listFingerprints(grant.userId, input.packageName);
    if (fingerprints.length === 0) throw new AppError(ErrorCode.SIGNING_NOT_REGISTERED);
    if (!fingerprints.some((f) => f.sha1 === input.signer.sha1 && f.sha256 === input.signer.sha256)) {
      throw new AppError(ErrorCode.SIGNING_MISMATCH);
    }

    app ??= await this.apps.create(grant.userId, input.packageName, {
      localized: input.name ? { 'en-US': { name: input.name } } : {},
    });

    const existing = (await this.apps.releases(app.id)).find((release) => release.versionCode === input.versionCode);
    if (existing) {
      if (existing.publishedAt !== null || existing.deletedAt !== null) throw new AppError(ErrorCode.VERSION_EXISTS);
      await this.discard(app, existing);
    }

    const id = crypto.randomUUID();
    const apkKey = `apps/${app.id}/${id}.apk`;
    const icon = input.icon ? { key: `apps/${app.id}/${id}.png`, ...input.icon } : null;
    await this.apps.insertRelease({
      id,
      appId: app.id,
      tokenId: grant.id,
      versionCode: input.versionCode,
      versionName: input.versionName,
      minSdkVersion: input.minSdkVersion,
      targetSdkVersion: input.targetSdkVersion,
      maxSdkVersion: input.maxSdkVersion ?? null,
      permissions: input.permissions,
      nativecode: input.nativecode,
      signerSha1: input.signer.sha1,
      signerSha256: input.signer.sha256,
      apkKey,
      size: input.apk.size,
      sha256: input.apk.sha256,
      icon,
      createdAt: Date.now(),
      uploadedAt: null,
      publishedAt: null,
      deletedAt: null,
    });

    return {
      deployId: id,
      appId: app.id,
      uploads: {
        apk: this.storage.presignUpload(apkKey, input.apk, 'application/vnd.android.package-archive'),
        ...(icon ? { icon: this.storage.presignUpload(icon.key, icon, 'image/png') } : {}),
      },
    };
  }

  async complete(grant: TokenGrant, releaseId: string) {
    const found = await this.apps.findOwnedRelease(grant.userId, releaseId);
    if (!found || found.release.tokenId !== grant.id) throw new AppError(ErrorCode.NOT_FOUND);
    const { app, release } = found;
    if (release.deletedAt !== null) throw new AppError(ErrorCode.RELEASE_DELETED);
    if (release.uploadedAt !== null) return { appId: app.id, statuses: app.statuses };

    if (!(await this.storage.matches(release.apkKey, release))) throw new AppError(ErrorCode.UPLOAD_MISMATCH, { cause: release.apkKey });
    if (release.icon && !(await this.storage.matches(release.icon.key, release.icon))) {
      throw new AppError(ErrorCode.UPLOAD_MISMATCH, { cause: release.icon.key });
    }

    await this.apps.markUploaded(release.id);
    const published = app.statuses.includes('PUBLISHED');
    if (release.icon && !published) await this.replaceIcon(app, release.icon);
    return { appId: app.id, statuses: await this.apps.refreshStatuses(app.id, published) };
  }

  async publish(userId: string, appId: string) {
    const app = await this.owned(userId, appId);
    const releases = (await this.apps.releases(app.id)).filter(isLive);
    if (releases.length === 0) throw new AppError(ErrorCode.NO_DATA);
    const icon = releases.find((release) => release.publishedAt === null && release.icon)?.icon;
    if (icon) await this.replaceIcon(app, icon);
    await this.apps.publishDrafts(app.id);
    const statuses = await this.apps.refreshStatuses(app.id, true);
    await this.fdroid.rebuild();
    return { statuses };
  }

  async unpublish(userId: string, appId: string) {
    const app = await this.owned(userId, appId);
    if (!(await this.apps.releases(app.id)).some(isLive)) throw new AppError(ErrorCode.NO_DATA);
    const statuses = await this.apps.refreshStatuses(app.id, false);
    await this.fdroid.rebuild();
    return { statuses };
  }

  async updateMetadata(userId: string, appId: string, metadata: AppMetadata) {
    const app = await this.owned(userId, appId);
    await this.apps.setMetadata(app.id, metadata);
    if (app.statuses.includes('PUBLISHED')) await this.fdroid.rebuild();
    return this.detail(userId, appId);
  }

  async remove(userId: string, appId: string) {
    const app = await this.owned(userId, appId);
    const releases = await this.apps.releases(app.id);
    for (const release of releases) await this.apps.markDeleted(release.id);
    await this.apps.setIcon(app.id, null);
    await this.apps.setPendingIcon(app.id, null);
    const statuses = await this.apps.refreshStatuses(app.id, false);
    await this.fdroid.rebuild();
    await this.storage.remove([
      app.icon?.key ?? null,
      app.pendingIcon?.key ?? null,
      ...releases.flatMap((release) => [release.apkKey, release.icon?.key ?? null]),
    ]);
    return { statuses };
  }

  async files(userId: string, appId: string): Promise<AppFile[]> {
    const app = await this.owned(userId, appId);
    const releases = (await this.apps.releases(app.id)).filter(isLive);
    const apks: AppFile[] = releases.map((release) => ({
      id: release.id,
      type: 'apk',
      size: release.size,
      sha256: release.sha256,
      versionCode: release.versionCode,
    }));
    return app.icon ? [...apks, { id: 'icon', type: 'icon', size: app.icon.size, sha256: app.icon.sha256, versionCode: null }] : apks;
  }

  private async fileKey(app: App, fileId: string) {
    if (fileId === 'icon') {
      if (!app.icon) throw new AppError(ErrorCode.NOT_FOUND);
      return { key: app.icon.key, release: null };
    }
    const release = (await this.apps.releases(app.id)).find((candidate) => candidate.id === fileId && isLive(candidate));
    if (!release) throw new AppError(ErrorCode.NOT_FOUND);
    return { key: release.apkKey, release };
  }

  async fileUrl(userId: string, appId: string, fileId: string) {
    const app = await this.owned(userId, appId);
    return { url: this.storage.presignDownload((await this.fileKey(app, fileId)).key) };
  }

  async removeFile(userId: string, appId: string, fileId: string) {
    const app = await this.owned(userId, appId);
    const { key, release } = await this.fileKey(app, fileId);
    const published = app.statuses.includes('PUBLISHED');
    if (release) {
      await this.apps.markDeleted(release.id);
    } else {
      await this.apps.setIcon(app.id, null);
      await this.apps.clearReleaseIcons(app.id, key);
    }
    const statuses = await this.apps.refreshStatuses(app.id, published);
    if (published) await this.fdroid.rebuild();
    await this.storage.remove([key]);
    return { statuses };
  }

  async prepareIcon(userId: string, appId: string, file: { size: number; sha256: string }) {
    const app = await this.owned(userId, appId);
    if (app.statuses.includes('DELETED')) throw new AppError(ErrorCode.NO_DATA);
    const icon = { key: `apps/${app.id}/${crypto.randomUUID()}.png`, ...file };
    await this.storage.remove([app.pendingIcon?.key ?? null]);
    await this.apps.setPendingIcon(app.id, icon);
    return this.storage.presignUpload(icon.key, icon, 'image/png');
  }

  async completeIcon(userId: string, appId: string) {
    const app = await this.owned(userId, appId);
    if (!app.pendingIcon) throw new AppError(ErrorCode.NO_PENDING_ICON);
    if (!(await this.storage.matches(app.pendingIcon.key, app.pendingIcon))) {
      throw new AppError(ErrorCode.UPLOAD_MISMATCH, { cause: app.pendingIcon.key });
    }
    await this.replaceIcon(app, app.pendingIcon);
    await this.apps.setPendingIcon(app.id, null);
    if (app.statuses.includes('PUBLISHED')) await this.fdroid.rebuild();
    return this.detail(userId, appId);
  }

  async cleanup(now = Date.now(), staleAfter = 24 * 60 * 60 * 1000) {
    for (const release of await this.apps.staleReleases(now - staleAfter)) {
      if (release.deletedAt !== null) continue;
      await this.storage.remove([release.apkKey, release.icon?.key ?? null]);
      await this.apps.removeRelease(release.id);
    }
  }

  private async discard(app: App, release: StoredRelease) {
    await this.apps.removeRelease(release.id);
    const iconInUse = release.icon !== null && release.icon.key === app.icon?.key;
    await this.storage.remove([release.apkKey, iconInUse ? null : (release.icon?.key ?? null)]);
    await this.apps.refreshStatuses(app.id, app.statuses.includes('PUBLISHED'));
  }

  private async replaceIcon(app: App, icon: NonNullable<App['icon']>) {
    const previous = app.icon;
    await this.apps.setIcon(app.id, icon);
    if (!previous || previous.key === icon.key) return;
    const referenced = (await this.apps.releases(app.id)).some((release) => release.deletedAt === null && release.icon?.key === previous.key);
    if (!referenced) await this.storage.remove([previous.key]);
  }
}
