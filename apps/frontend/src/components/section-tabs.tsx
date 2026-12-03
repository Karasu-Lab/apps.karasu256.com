'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useT } from 'next-i18next/client';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { tabPages } from '@/lib/tab-pages';

export function SectionTabs() {
  const { t } = useT('common');
  const router = useRouter();
  const section = `/${usePathname().split('/')[1]}`;

  return (
    <Tabs value={section} onValueChange={(href) => router.push(href)}>
      <TabsList className="group-data-horizontal/tabs:h-11">
        {tabPages.map((page) => (
          <TabsTrigger key={page.href} value={page.href} className="px-3">
            {page.icon}
            {t(page.titleKey)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
