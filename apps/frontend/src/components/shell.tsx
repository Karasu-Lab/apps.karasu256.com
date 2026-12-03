'use client';

import type { Profile } from 'contract';
import { usePathname, useRouter } from 'next/navigation';
import { useT } from 'next-i18next/client';
import type { ReactNode } from 'react';
import { HeaderAccount } from '@/components/header-account';
import { LanguageMenu } from '@/components/language-menu';
import { MenuDrawer } from '@/components/menu-drawer';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMobile } from '@/hooks/use-mobile';

type ShellProps = { profile: Profile; apiUrl: string; accountsUrl: string; children: ReactNode };

export function Shell({ profile, apiUrl, accountsUrl, children }: ShellProps) {
  const { t } = useT('common');
  const router = useRouter();
  const section = usePathname().split('/')[1];
  const mobile = useMobile();

  return (
    <div className="flex flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {mobile && (section === 'settings' || section === 'apps') && <MenuDrawer />}
          <h1 className="text-lg font-semibold">{t('title')}</h1>
        </div>
        <div className="flex items-center gap-2">
          <LanguageMenu />
          <HeaderAccount profile={profile} apiUrl={apiUrl} accountsUrl={accountsUrl} />
        </div>
      </header>
      <Tabs value={section} onValueChange={(value) => router.push(`/${value}`)}>
        <TabsList>
          {(['published', 'drafts', 'apps', 'settings'] as const).map((tab) => (
            <TabsTrigger key={tab} value={tab}>
              {t(`tabs.${tab}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <main className="flex flex-col gap-4">{children}</main>
    </div>
  );
}
