import { PublishedApps } from '@/components/published-apps';
import { getT } from '@/i18n/server';
import { publishedMeta } from './meta';
import { RepositoryCard } from '@/components/repository-card';
import { SigningPrompt } from '@/components/signing-prompt';
import { AppsProvider, FingerprintsProvider, RepoProvider } from '@/providers/resources';
import { loadApps, loadFingerprints, loadPublicApps, loadRepo } from '@/server/actions';
import { loadSession } from '@/server/session';

export async function generateMetadata() {
  const { t } = await getT('common');
  return { title: t(publishedMeta.titleKey) };
}

export default async function PublishedPage() {
  const { profile } = await loadSession();
  return (
    <>
      {profile && (
        <FingerprintsProvider load={loadFingerprints}>
          <SigningPrompt />
        </FingerprintsProvider>
      )}
      <RepoProvider load={loadRepo}>
        <RepositoryCard />
      </RepoProvider>
      <AppsProvider load={profile ? loadApps : loadPublicApps}>
        <PublishedApps readOnly={!profile} />
      </AppsProvider>
    </>
  );
}
