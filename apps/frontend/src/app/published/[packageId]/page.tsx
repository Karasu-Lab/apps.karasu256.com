import { PublicAppDetail } from '@/components/public-app';
import { parseEnv } from '@/config/env';
import { PublicAppProvider } from '@/providers/resources';
import { loadPublicApp } from '@/server/actions';

export default async function PublicAppPage({ params }: { params: Promise<{ packageId: string }> }) {
  const { packageId } = await params;
  return (
    <PublicAppProvider key={packageId} load={loadPublicApp.bind(null, packageId)}>
      <PublicAppDetail apiUrl={parseEnv().API_URL} />
    </PublicAppProvider>
  );
}
