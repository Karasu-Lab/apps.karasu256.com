import { InternalError, UnauthorizedError } from 'contract';
import { I18nProvider } from 'next-i18next/client';
import type { ReactNode } from 'react';
import { FatalFailure } from '@/components/fatal-failure';
import { Shell } from '@/components/shell';
import { Toaster } from '@/components/ui/sonner';
import { parseEnv } from '@/config/env';
import { getResources, getT } from '@/i18n/server';
import { ErrorDialogProvider } from '@/providers/error-dialog';
import { MenuDrawerProvider } from '@/providers/menu-drawer';
import { loadSession } from '@/server/session';
import './globals.css';

export async function generateMetadata() {
  const { t } = await getT('common');
  return { title: t('title') };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { i18n, lng } = await getT('common');
  const { profile, failure } = await loadSession();

  return (
    <html lang={lng}>
      <body>
        <I18nProvider language={lng} resources={getResources(i18n)}>
          <ErrorDialogProvider>
            {profile || failure instanceof UnauthorizedError ? (
              <MenuDrawerProvider>
                <Shell profile={profile} apiUrl={parseEnv().API_URL} accountsUrl={parseEnv().ACCOUNTS_URL}>
                  {children}
                </Shell>
              </MenuDrawerProvider>
            ) : (
              <FatalFailure code={failure?.code ?? new InternalError().code} />
            )}
          </ErrorDialogProvider>
          <Toaster />
        </I18nProvider>
      </body>
    </html>
  );
}
