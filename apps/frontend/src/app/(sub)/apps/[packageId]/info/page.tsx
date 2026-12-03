import { AppRegistrationInfo } from '@/components/app-registration-info';
import { FingerprintProvider } from '@/providers/resources';
import { loadFingerprint } from '@/server/actions';

export default async function AppInfoPage({ params }: { params: Promise<{ packageId: string }> }) {
  const { packageId } = await params;
  return (
    <FingerprintProvider key={packageId} load={loadFingerprint.bind(null, packageId)}>
      <AppRegistrationInfo />
    </FingerprintProvider>
  );
}
