import { ApiKeyList } from '@/components/api-key-list';
import { getT } from '@/i18n/server';
import { TokensProvider } from '@/providers/resources';
import { loadTokens } from '@/server/actions';
import { apiKeysMeta } from './meta';

export async function generateMetadata() {
  const { t } = await getT('common');
  return { title: t(apiKeysMeta.titleKey) };
}

export default function ApiKeysPage() {
  return (
    <TokensProvider load={loadTokens}>
      <ApiKeyList />
    </TokensProvider>
  );
}
