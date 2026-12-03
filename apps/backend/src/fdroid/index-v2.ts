import type { App, StoredRelease } from '../repositories/apps';

export type PublishedApp = { app: App; releases: StoredRelease[] };

export const apkFileName = (packageName: string, versionCode: number) => `${packageName}_${versionCode}.apk`;
export const iconFileName = (packageName: string, sha256: string) => `icons/${packageName}_${sha256.slice(0, 16)}.png`;

function localized(app: App, field: 'name' | 'summary' | 'description'): Record<string, string> | undefined {
  const entries = Object.entries(app.metadata.localized).flatMap(([locale, text]) => (text[field] ? [[locale, text[field]]] : []));
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

export function buildIndex(repo: { name: string; address: string; timestamp: number }, apps: PublishedApp[]) {
  const packages: Record<string, unknown> = {};
  for (const { app, releases } of apps) {
    if (releases.length === 0) continue;
    const sorted = [...releases].sort((a, b) => b.versionCode - a.versionCode);
    packages[app.packageName] = {
      metadata: {
        added: app.createdAt,
        lastUpdated: Math.max(...sorted.map((release) => release.publishedAt as number)),
        name: localized(app, 'name') ?? { 'en-US': app.packageName },
        summary: localized(app, 'summary'),
        description: localized(app, 'description'),
        license: app.metadata.license,
        webSite: app.metadata.webSite,
        sourceCode: app.metadata.sourceCode,
        icon: app.icon
          ? { 'en-US': { name: `/${iconFileName(app.packageName, app.icon.sha256)}`, sha256: app.icon.sha256, size: app.icon.size } }
          : undefined,
        preferredSigner: sorted[0].signerSha256.replaceAll(':', '').toLowerCase(),
      },
      versions: Object.fromEntries(
        sorted.map((release) => [
          release.sha256,
          {
            added: release.publishedAt,
            file: { name: `/${apkFileName(app.packageName, release.versionCode)}`, sha256: release.sha256, size: release.size },
            manifest: {
              nativecode: release.nativecode.length > 0 ? release.nativecode : undefined,
              versionName: release.versionName,
              maxSdkVersion: release.maxSdkVersion ?? undefined,
              versionCode: release.versionCode,
              usesSdk: { minSdkVersion: release.minSdkVersion, targetSdkVersion: release.targetSdkVersion },
              signer: { sha256: [release.signerSha256.replaceAll(':', '').toLowerCase()] },
              usesPermission: release.permissions.map((name) => ({ name })),
            },
          },
        ])
      ),
    };
  }
  return {
    repo: { name: { 'en-US': repo.name }, description: { 'en-US': repo.name }, address: repo.address, timestamp: repo.timestamp },
    packages,
  };
}

export function buildEntry(timestamp: number, index: { sha256: string; size: number; numPackages: number }, version = 30000) {
  return { timestamp, version, index: { name: '/index-v2.json', ...index }, diffs: {} };
}
