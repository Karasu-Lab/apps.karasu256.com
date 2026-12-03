'use client';

import Link from 'next/link';
import { useT } from 'next-i18next/client';
import { buttonVariants } from '@/components/ui/button';

export function AccountSettings() {
  const { t } = useT('common');

  return (
    <Link className={buttonVariants({ variant: 'outline' })} href="/settings/signing">
      {t('settings.signing')}
    </Link>
  );
}
