import { AppError, InternalError, type Profile, profileSchema, UnauthorizedError } from 'contract';
import { I18nProvider } from 'next-i18next/client';
import type { ReactNode } from 'react';
import { FatalFailure } from '@/components/fatal-failure';
import { Shell } from '@/components/shell';
import { SignInCard } from '@/components/sign-in-card';
import { Toaster } from '@/components/ui/sonner';
import { parseEnv } from '@/config/env';
import { getResources, getT } from '@/i18n/server';
import { readReply } from '@/lib/reply';
import { ErrorDialogProvider } from '@/providers/error-dialog';
import { MenuDrawerProvider } from '@/providers/menu-drawer';
import { loadProfile } from '@/server/actions';
import './globals.css';

export async function generateMetadata() {
  const { t } = await getT('common');
  return { title: t('title') };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { i18n, lng } = await getT('common');
  let profile: Profile | undefined;
  let failure: AppError | undefined;
  const reply = await loadProfile();
  try {
    profile = readReply(reply, profileSchema);
  } catch (error) {
    failure = error instanceof AppError ? error : new InternalError({ cause: error });
    if (reply.status < 300 && failure.loggable) console.error(failure);
  }

  return (
    <html lang={lng}>
      <body>
        <I18nProvider language={lng} resources={getResources(i18n)}>
          <ErrorDialogProvider>
            {profile ? (
              <MenuDrawerProvider>
                <Shell profile={profile} apiUrl={parseEnv().API_URL} accountsUrl={parseEnv().ACCOUNTS_URL}>
                  {children}
                </Shell>
              </MenuDrawerProvider>
            ) : failure instanceof UnauthorizedError ? (
              <SignInCard apiUrl={parseEnv().API_URL} />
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
