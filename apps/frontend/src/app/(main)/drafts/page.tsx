import { DraftApps } from '@/components/draft-apps';
import { SigningPrompt } from '@/components/signing-prompt';
import { AppsProvider, FingerprintsProvider } from '@/providers/resources';
import { loadApps, loadFingerprints } from '@/server/actions';

export default function DraftsPage() {
  return (
    <>
      <FingerprintsProvider load={loadFingerprints}>
        <SigningPrompt />
      </FingerprintsProvider>
      <AppsProvider load={loadApps}>
        <DraftApps />
      </AppsProvider>
    </>
  );
}
