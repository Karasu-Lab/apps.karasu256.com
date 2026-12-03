'use client';

import Link from 'next/link';
import { useT } from 'next-i18next/client';
import { Button, buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';

export function AccountSettings({ apiUrl }: { apiUrl: string }) {
  const { t } = useT('common');
  const { signOut, pending } = useAuth(apiUrl);

  return (
    <>
      <Link className={buttonVariants({ variant: 'outline' })} href="/settings/signing">
        {t('settings.signing')}
      </Link>
      <Button variant="ghost" disabled={pending} onClick={signOut}>
        {t('actions.signOut')}
      </Button>
    </>
  );
}
