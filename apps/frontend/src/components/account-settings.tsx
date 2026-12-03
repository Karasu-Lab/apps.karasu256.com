'use client';

import Link from 'next/link';
import { useChangeLanguage, useT } from 'next-i18next/client';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';

export function AccountSettings({ apiUrl }: { apiUrl: string }) {
  const { t, i18n } = useT('common');
  const changeLanguage = useChangeLanguage();
  const { signOut, pending } = useAuth(apiUrl);

  return (
    <>
      <Link className={buttonVariants({ variant: 'outline' })} href="/settings/signing">
        {t('settings.signing')}
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>{t('settings.language')}</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-2">
          {[
            ['en', 'English'],
            ['ja', '日本語'],
          ].map(([language, label]) => (
            <Button key={language} variant={i18n.language === language ? 'default' : 'outline'} onClick={() => changeLanguage(language)}>
              {label}
            </Button>
          ))}
        </CardContent>
      </Card>
      <Button variant="ghost" disabled={pending} onClick={signOut}>
        {t('actions.signOut')}
      </Button>
    </>
  );
}
