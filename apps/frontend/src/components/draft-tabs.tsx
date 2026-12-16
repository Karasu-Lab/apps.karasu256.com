'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useT } from 'next-i18next/client';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function DraftTabs({ id }: { id: string }) {
  const { t } = useT('common');
  const router = useRouter();
  const pathname = usePathname();

  return (
    <Tabs value={pathname} onValueChange={(href) => router.replace(href)}>
      <TabsList className="w-full">
        {(['edit', 'preview'] as const).map((page) => (
          <TabsTrigger key={page} value={`/drafts/${id}/${page}`}>
            {t(`actions.${page}`)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
