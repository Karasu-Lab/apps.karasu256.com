'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useT } from 'next-i18next/client';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function SectionTabs() {
  const { t } = useT('common');
  const router = useRouter();
  const section = usePathname().split('/')[1];

  return (
    <Tabs value={section} onValueChange={(value) => router.push(`/${value}`)}>
      <TabsList>
        {(['published', 'drafts', 'apps', 'settings'] as const).map((tab) => (
          <TabsTrigger key={tab} value={tab}>
            {t(`tabs.${tab}`)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
