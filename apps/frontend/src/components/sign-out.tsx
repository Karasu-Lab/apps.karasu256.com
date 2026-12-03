'use client';

import { useT } from 'next-i18next/client';
import { useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/use-auth';

export function SignOut({ apiUrl }: { apiUrl: string }) {
  const { t } = useT('common');
  const { signOut } = useAuth(apiUrl);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    signOut();
  }, [signOut]);

  return <p className="text-sm text-muted-foreground">{t('signingOut')}</p>;
}
