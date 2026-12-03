'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useT } from 'next-i18next/client';
import type { ReactNode } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function Shell({ userName, children }: { userName: string; children: ReactNode }) {
  const { t } = useT('common');
  const router = useRouter();
  const section = usePathname().split('/')[1];

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-lg font-semibold">{t('title')}</h1>
        <span className="truncate text-sm text-muted-foreground">{userName}</span>
      </header>
      <Tabs value={section} onValueChange={(value) => router.push(`/${value}`)}>
        <TabsList>
          {(['published', 'drafts', 'settings'] as const).map((tab) => (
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
