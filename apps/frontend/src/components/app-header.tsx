import { HeaderAccount } from '@/components/header-account';
import { HeaderBack } from '@/components/header-back';
import { HeaderMenu } from '@/components/header-menu';
import { LanguageMenu } from '@/components/language-menu';
import { SignInButton } from '@/components/sign-in-button';
import { ThemeToggle } from '@/components/theme-toggle';
import { parseEnv } from '@/config/env';
import { getT } from '@/i18n/server';
import { loadSession } from '@/server/session';

export async function AppHeader() {
  const { t } = await getT('common');
  const { profile } = await loadSession();
  const { API_URL, ACCOUNTS_URL } = parseEnv();

  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <HeaderBack />
        {profile && <HeaderMenu />}
        <h1 className="text-lg font-semibold">{t('title')}</h1>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <LanguageMenu />
        {profile ? <HeaderAccount profile={profile} apiUrl={API_URL} accountsUrl={ACCOUNTS_URL} /> : <SignInButton apiUrl={API_URL} />}
      </div>
    </header>
  );
}
