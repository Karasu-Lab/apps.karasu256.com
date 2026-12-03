import { RepositoryCard } from '@/components/repository-card';
import { getT } from '@/i18n/server';
import { RepoProvider } from '@/providers/resources';
import { loadRepo } from '@/server/actions';

export async function generateMetadata() {
  const { t } = await getT('common');
  return { title: t('published.repository') };
}

export default function RepositoryPage() {
  return (
    <RepoProvider load={loadRepo}>
      <RepositoryCard />
    </RepoProvider>
  );
}
