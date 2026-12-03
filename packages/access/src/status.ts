export enum AppStatus {
  PUBLISHED = 'PUBLISHED',
  DRAFT = 'DRAFT',
  NODATA = 'NODATA',
  DELETED = 'DELETED',
  PRIVATE = 'PRIVATE',
}

export type ReleaseState = { uploadedAt: number | null; publishedAt: number | null; deletedAt: number | null };

export const isLive = (release: ReleaseState) => release.uploadedAt !== null && release.deletedAt === null;

export class AppState {
  constructor(readonly statuses: AppStatus[]) {}

  static derive(releases: ReleaseState[], wantsPublic: boolean): AppState {
    const live = releases.filter(isLive);
    if (live.length === 0) {
      const deleted = releases.some((release) => release.deletedAt !== null);
      return new AppState([AppStatus.PRIVATE, deleted ? AppStatus.DELETED : AppStatus.NODATA]);
    }
    const published = wantsPublic && live.some((release) => release.publishedAt !== null);
    const draft = live.some((release) => release.publishedAt === null);
    return new AppState([published ? AppStatus.PUBLISHED : AppStatus.PRIVATE, ...(draft ? [AppStatus.DRAFT] : [])]);
  }

  get isPublished(): boolean {
    return this.statuses.includes(AppStatus.PUBLISHED);
  }

  get isDraft(): boolean {
    return this.statuses.includes(AppStatus.DRAFT);
  }

  get hasNoData(): boolean {
    return this.statuses.includes(AppStatus.NODATA);
  }

  get isDeleted(): boolean {
    return this.statuses.includes(AppStatus.DELETED);
  }

  get isListedAsPublished(): boolean {
    return this.isPublished || (this.statuses.length === 1 && this.statuses[0] === AppStatus.PRIVATE);
  }

  get isListedAsDraft(): boolean {
    return this.isDraft || this.hasNoData;
  }
}
