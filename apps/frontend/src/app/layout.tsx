import { InternalError, UnauthorizedError } from 'contract';
import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { I18nProvider } from 'next-i18next/client';
import type { ReactNode } from 'react';
import { FatalFailure } from '@/components/fatal-failure';
import { Toaster } from '@/components/ui/sonner';
import { getResources, getT } from '@/i18n/server';
import { ErrorDialogProvider } from '@/providers/error-dialog';
import { MenuDrawerProvider } from '@/providers/menu-drawer';
import { loadSession } from '@/server/session';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT('common');
  const incoming = await headers();
  return {
    metadataBase: new URL(`${incoming.get('x-forwarded-proto') ?? 'https'}://${incoming.get('host')}`),
    title: t('title'),
    description: t('description'),
    openGraph: { siteName: t('title'), type: 'website' },
    twitter: { card: 'summary' },
  };
}

export const viewport: Viewport = { themeColor: '#5C5CAE' };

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
                <div className="flex flex-col gap-6 px-4 py-6">{children}</div>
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
