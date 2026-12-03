import { publicAppSchema } from 'contract';
import type { Metadata, ResolvingMetadata, Viewport } from 'next';
import { PublicAppDetail } from '@/components/public-app';
import { parseEnv } from '@/config/env';
import { getT } from '@/i18n/server';
import { PublicAppProvider } from '@/providers/resources';
import { loadPublicApp } from '@/server/actions';

type PageProps = { params: Promise<{ packageId: string }> };

export async function generateMetadata({ params }: PageProps, parent: ResolvingMetadata): Promise<Metadata> {
  const reply = await loadPublicApp((await params).packageId);
  const app = publicAppSchema.safeParse(reply.body).data;
  if (!app) return {};
  const { i18n } = await getT('common');
  const text = app.metadata.localized[i18n.language === 'ja' ? 'ja' : 'en-US'] ?? app.metadata.localized['en-US'];
  return {
    title: text?.name ?? app.packageName,
    description: text?.summary || `${app.packageName} ${app.versionName}`,
    openGraph: { siteName: (await parent).openGraph?.siteName, type: 'website' },
    twitter: { card: 'summary_large_image' },
  };
}

export async function generateViewport({ params }: PageProps): Promise<Viewport> {
  const reply = await loadPublicApp((await params).packageId);
  return { themeColor: publicAppSchema.safeParse(reply.body).data?.metadata.themeColor ?? '#5C5CAE' };
}

export default async function PublicAppPage({ params }: PageProps) {
  const { packageId } = await params;
  return (
    <PublicAppProvider key={packageId} load={loadPublicApp.bind(null, packageId)}>
      <PublicAppDetail apiUrl={parseEnv().API_URL} />
    </PublicAppProvider>
  );
}
