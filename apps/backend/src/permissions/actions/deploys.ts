import {
  type deployRequestSchema,
  ReleaseDeletedError,
  SigningMismatchError,
  SigningNotRegisteredError,
  UploadMismatchError,
  VersionExistsError,
  VersionRecordedError,
} from 'contract';
import type { z } from 'zod';
import type { Actor, AppContext } from '../../routes/types';
import type { Services } from '../../utils/create-services';
import type { IPermissionAction } from '../types';
import { discard, replaceIcon, syncApkIcon } from './shared';

type DeployInput = z.output<typeof deployRequestSchema>;

export class CreateDeployAction implements IPermissionAction<DeployInput, unknown> {
  async execute({ userId, grant }: Actor, { data, services }: AppContext<DeployInput>) {
    const { accounts, apps, storage } = services;
    const fingerprints = (await accounts.findSigning(userId, data.packageName))?.fingerprints ?? [];
    if (fingerprints.length === 0) throw new SigningNotRegisteredError();
    if (!fingerprints.some(({ sha1, sha256 }) => sha1 === data.signer.sha1 && sha256 === data.signer.sha256)) throw new SigningMismatchError();
    if (await accounts.hasVersion(userId, data.packageName, data.versionCode)) throw new VersionRecordedError();

    const app =
      (await apps.findByPackage(data.packageName)) ??
      (await apps.create(userId, data.packageName, { localized: data.name ? { 'en-US': { name: data.name } } : {} }));

    if (data.name && Object.keys(app.metadata.localized).length === 0) {
      await apps.setMetadata(app.id, { ...app.metadata, localized: { 'en-US': { name: data.name } } });
    }

    const existing = (await apps.releases(app.id)).find((release) => release.versionCode === data.versionCode);
    if (existing) {
      if (existing.publishedAt !== null || existing.deletedAt !== null) throw new VersionExistsError();
      await discard(services, app, existing);
    }

    const id = crypto.randomUUID();
    const apkKey = `apps/${app.id}/${id}.apk`;
    const icon = data.icon ? { key: `apps/${app.id}/${id}.png`, ...data.icon } : null;
    await apps.insertRelease({
      id,
      appId: app.id,
      tokenId: grant!.id,
      variant: data.variant,
      versionCode: data.versionCode,
      versionName: data.versionName,
      minSdkVersion: data.minSdkVersion,
      targetSdkVersion: data.targetSdkVersion,
      maxSdkVersion: data.maxSdkVersion ?? null,
      permissions: data.permissions,
      nativecode: data.nativecode,
      signerSha1: data.signer.sha1,
      signerSha256: data.signer.sha256,
      apkKey,
      size: data.apk.size,
      sha256: data.apk.sha256,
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
        apk: storage.presignUpload(apkKey, data.apk, 'application/vnd.android.package-archive'),
        ...(icon ? { icon: storage.presignUpload(icon.key, icon, 'image/png') } : {}),
      },
    };
  }
}

export class CompleteDeployAction implements IPermissionAction<unknown, unknown> {
  async execute({ userId }: Actor, { params, services }: AppContext<unknown>) {
    const { apps, storage } = services;
    const { app, release } = (await apps.findOwnedRelease(userId, params.id))!;
    if (release.deletedAt !== null) throw new ReleaseDeletedError();
    if (release.uploadedAt !== null) return { appId: app.id, statuses: app.statuses };

    if (!(await storage.matches(release.apkKey, release))) throw new UploadMismatchError({ cause: release.apkKey });
    if (release.icon && !(await storage.matches(release.icon.key, release.icon))) {
      throw new UploadMismatchError({ cause: release.icon.key });
    }

    await apps.markUploaded(release.id);
    await apps.addVariant(app.id, release.variant);
    await services.accounts.recordVersion(userId, app.packageName, release);
    const published = app.state.isPublished;
    if (release.icon) await replaceIcon(services, app, release.icon);
    await syncApkIcon(services, userId, app.id);
    const statuses = await apps.refreshStatuses(app.id, published);
    if (published) await services.fdroid.rebuild();
    return { appId: app.id, statuses };
  }
}

export async function cleanupStaleReleases({ apps, storage }: Services, now = Date.now(), staleAfter = 24 * 60 * 60 * 1000) {
  for (const release of await apps.staleReleases(now - staleAfter)) {
    if (release.deletedAt !== null) continue;
    await storage.remove([release.apkKey, release.icon?.key ?? null]);
    await apps.removeRelease(release.id);
  }
}
