import { AccountSettings } from '@/components/account-settings';
import { TokenManager } from '@/components/token-manager';
import { parseEnv } from '@/config/env';
import { TokensProvider } from '@/providers/resources';
import { loadTokens } from '@/server/actions';

export default function SettingsPage() {
  return (
    <>
      <TokensProvider load={loadTokens}>
        <TokenManager />
      </TokensProvider>
      <AccountSettings apiUrl={parseEnv().API_URL} />
    </>
  );
}
