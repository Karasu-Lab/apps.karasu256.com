import { TokenManager } from '@/components/token-manager';
import { getT } from '@/i18n/server';
import { TokensProvider } from '@/providers/resources';
import { loadTokens } from '@/server/actions';
import { apiSettingsMeta } from './meta';

export async function generateMetadata() {
  const { t } = await getT('common');
  return { title: t(apiSettingsMeta.titleKey) };
}

export default function SettingsPage() {
  return (
    <TokensProvider load={loadTokens}>
      <TokenManager />
    </TokensProvider>
  );
}
