import { PublishedApps } from '@/components/published-apps';
import { RepositoryCard } from '@/components/repository-card';
import { SigningPrompt } from '@/components/signing-prompt';
import { AppsProvider, FingerprintsProvider, RepoProvider } from '@/providers/resources';
import { loadApps, loadFingerprints, loadRepo } from '@/server/actions';

export default function PublishedPage() {
  return (
    <>
      <FingerprintsProvider load={loadFingerprints}>
        <SigningPrompt />
      </FingerprintsProvider>
      <RepoProvider load={loadRepo}>
        <RepositoryCard />
      </RepoProvider>
      <AppsProvider load={loadApps}>
        <PublishedApps />
      </AppsProvider>
    </>
  );
}
