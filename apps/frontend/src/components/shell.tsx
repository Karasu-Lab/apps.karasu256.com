'use client';

import { profileSchema } from 'contract';
import { usePathname, useRouter } from 'next/navigation';
import { useT } from 'next-i18next/client';
import type { ReactNode } from 'react';
import { ErrorMessage } from '@/components/error-message';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ApiError, useAction, useAuthClient, useQuery } from '@/lib/api';

export function Shell({ children }: { children: ReactNode }) {
  const { t } = useT('common');
  const router = useRouter();
  const section = usePathname().split('/')[1];
  const auth = useAuthClient();
  const run = useAction();
  const { data: profile, error } = useQuery('/api/me', profileSchema);

  if (error instanceof ApiError && error.status === 401) {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm items-center px-4">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>{t('signIn.title')}</CardTitle>
            <CardDescription>{t('signIn.description')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              className="w-full"
              onClick={() => {
                const { origin, pathname, search } = window.location;
                const callbackURL = new URL('/', origin);
                callbackURL.searchParams.set('next', `${pathname}${search}`);
                void run(async () => {
                  const result = await auth.signIn.social({ provider: 'oidc', callbackURL: callbackURL.toString() });
                  if (result.error) throw new Error(JSON.stringify(result.error));
                });
              }}
            >
              {t('signIn.action')}
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (!profile) {
    return <main className="flex min-h-screen items-center justify-center">{error ? <ErrorMessage error={error} /> : <Spinner />}</main>;
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-lg font-semibold">{t('title')}</h1>
        <span className="truncate text-sm text-muted-foreground">{profile.name}</span>
      </header>
      <Tabs value={section} onValueChange={(value) => router.push(`/${value}`)}>
        <TabsList>
          {(['published', 'drafts', 'settings'] as const).map((tab) => (
            <TabsTrigger key={tab} value={tab}>
              {t(`tabs.${tab}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <main className="flex flex-col gap-4">{children}</main>
    </div>
  );
}
