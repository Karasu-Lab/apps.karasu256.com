import { PublishedApps } from '@/components/published-apps';
import { RepositoryCard } from '@/components/repository-card';
import { RequireSession } from '@/components/require-session';
import { SigningPrompt } from '@/components/signing-prompt';
import { AppsProvider, FingerprintsProvider, RepoProvider } from '@/providers/resources';
import { loadApps, loadFingerprints, loadRepo } from '@/server/actions';

export default function PublishedPage() {
  return (
    <>
      <RequireSession fallback={null}>
        <FingerprintsProvider load={loadFingerprints}>
          <SigningPrompt />
        </FingerprintsProvider>
      </RequireSession>
      <RepoProvider load={loadRepo}>
        <RepositoryCard />
      </RepoProvider>
      <RequireSession>
        <AppsProvider load={loadApps}>
          <PublishedApps />
        </AppsProvider>
      </RequireSession>
    </>
  );
}
