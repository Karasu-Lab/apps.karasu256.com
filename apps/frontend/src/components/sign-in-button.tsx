'use client';

import { useT } from 'next-i18next/client';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';

export function SignInButton({ apiUrl }: { apiUrl: string }) {
  const { t } = useT('common');
  const { signIn, pending } = useAuth(apiUrl);
  return (
    <Button size="sm" disabled={pending} onClick={signIn}>
      {t('signIn.action')}
    </Button>
  );
}
