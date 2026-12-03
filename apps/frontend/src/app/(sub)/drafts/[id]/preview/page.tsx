import { AppPreview } from '@/components/app-preview';
import { AppProvider } from '@/providers/resources';
import { loadApp } from '@/server/actions';

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AppProvider key={id} load={loadApp.bind(null, id)}>
      <AppPreview id={id} />
    </AppProvider>
  );
}
