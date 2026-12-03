import { type AppStatus, appStatusesSchema } from 'contract';

export type ReleaseState = { uploadedAt: number | null; publishedAt: number | null; deletedAt: number | null };

export const isLive = (release: ReleaseState) => release.uploadedAt !== null && release.deletedAt === null;

export function deriveStatuses(releases: ReleaseState[], wantsPublic: boolean): AppStatus[] {
  const live = releases.filter(isLive);
  if (live.length === 0) {
    const deleted = releases.some((release) => release.deletedAt !== null);
    return appStatusesSchema.parse(['PRIVATE', deleted ? 'DELETED' : 'NODATA']);
  }
  const published = wantsPublic && live.some((release) => release.publishedAt !== null);
  const draft = live.some((release) => release.publishedAt === null);
  return appStatusesSchema.parse([published ? 'PUBLISHED' : 'PRIVATE', ...(draft ? ['DRAFT'] : [])]);
}
