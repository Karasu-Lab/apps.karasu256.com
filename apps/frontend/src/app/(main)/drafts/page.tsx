import { DraftApps } from '@/components/draft-apps';
import { SigningPrompt } from '@/components/signing-prompt';
import { getT } from '@/i18n/server';
import { draftsMeta } from './meta';
import { AppsProvider, FingerprintsProvider } from '@/providers/resources';
import { loadApps, loadFingerprints } from '@/server/actions';

export async function generateMetadata() {
  const { t } = await getT('common');
  return { title: t(draftsMeta.titleKey) };
}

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
