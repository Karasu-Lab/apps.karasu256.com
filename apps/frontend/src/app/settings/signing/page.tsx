import { SigningManager } from '@/components/signing-manager';
import { FingerprintsProvider } from '@/providers/resources';
import { loadFingerprints } from '@/server/actions';

export default function SigningPage() {
  return (
    <FingerprintsProvider load={loadFingerprints}>
      <SigningManager />
    </FingerprintsProvider>
  );
}
