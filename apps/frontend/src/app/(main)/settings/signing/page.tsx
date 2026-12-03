import { SigningManager } from '@/components/signing-manager';
import { getT } from '@/i18n/server';
import { FingerprintsProvider } from '@/providers/resources';
import { loadFingerprints } from '@/server/actions';
import { appRegistrationMeta } from './meta';

export async function generateMetadata() {
  const { t } = await getT('common');
  return { title: t(appRegistrationMeta.titleKey) };
}

export default function SigningPage() {
  return (
    <FingerprintsProvider load={loadFingerprints}>
      <SigningManager />
    </FingerprintsProvider>
  );
}
