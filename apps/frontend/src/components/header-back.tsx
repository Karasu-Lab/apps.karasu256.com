'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useT } from 'next-i18next/client';
import { BsArrowLeft } from 'react-icons/bs';
import { Button } from '@/components/ui/button';
import { settingsPages } from '@/lib/settings-pages';

export function HeaderBack() {
  const { t } = useT('common');
  const router = useRouter();
  const pathname = usePathname();
  if (['/published', '/drafts', ...settingsPages.map((page) => page.href)].includes(pathname)) return null;

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t('actions.back')}
      onClick={() => (window.history.length > 1 ? router.back() : router.push('/published'))}
    >
      <BsArrowLeft />
    </Button>
  );
}
