import type { Profile } from 'contract';
import type { ReactNode } from 'react';
import { HeaderAccount } from '@/components/header-account';
import { HeaderMenu } from '@/components/header-menu';
import { LanguageMenu } from '@/components/language-menu';
import { SectionTabs } from '@/components/section-tabs';
import { SignInButton } from '@/components/sign-in-button';
import { SignInCard } from '@/components/sign-in-card';
import { getT } from '@/i18n/server';

type ShellProps = { profile: Profile | undefined; apiUrl: string; accountsUrl: string; children: ReactNode };

export async function Shell({ profile, apiUrl, accountsUrl, children }: ShellProps) {
  const { t } = await getT('common');

  return (
    <div className="flex flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {profile && <HeaderMenu />}
          <h1 className="text-lg font-semibold">{t('title')}</h1>
        </div>
        <div className="flex items-center gap-2">
          <LanguageMenu />
          {profile ? <HeaderAccount profile={profile} apiUrl={apiUrl} accountsUrl={accountsUrl} /> : <SignInButton apiUrl={apiUrl} />}
        </div>
      </header>
      {profile && <SectionTabs />}
      <main className="flex flex-col gap-4">{profile ? children : <SignInCard apiUrl={apiUrl} />}</main>
    </div>
  );
}
