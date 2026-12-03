'use client';

import { useT } from 'next-i18next/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';

export function SignInCard({ apiUrl }: { apiUrl: string }) {
  const { t } = useT('common');
  const { signIn, pending } = useAuth(apiUrl);
  return (
    <main className="mx-auto flex min-h-screen max-w-sm items-center px-4">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>{t('signIn.title')}</CardTitle>
          <CardDescription>{t('signIn.description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full" disabled={pending} onClick={signIn}>
            {t('signIn.action')}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
