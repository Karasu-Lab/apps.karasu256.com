import { AppRegistrationList } from '@/components/app-registration-list';
import { getT } from '@/i18n/server';
import { FingerprintsProvider } from '@/providers/resources';
import { loadFingerprints } from '@/server/actions';

export async function generateMetadata() {
  const { t } = await getT('common');
  return { title: t('registeredApps.title') };
}

export default function AppsPage() {
  return (
    <FingerprintsProvider load={loadFingerprints}>
      <AppRegistrationList />
    </FingerprintsProvider>
  );
}
