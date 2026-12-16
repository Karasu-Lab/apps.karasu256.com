import { InternalError, UnauthorizedError } from 'contract';
import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { I18nProvider } from 'next-i18next/client';
import { OrganizationJsonLd } from 'next-seo';
import type { ReactNode } from 'react';
import { FatalFailure } from '@/components/fatal-failure';
import { IdentityConflictDialog } from '@/components/identity-conflict-dialog';
import { Toaster } from '@/components/ui/sonner';
import { getResources, getT } from '@/i18n/server';
import { ErrorDialogProvider } from '@/providers/error-dialog';
import { MenuDrawerProvider } from '@/providers/menu-drawer';
import { IdentityConflictsProvider } from '@/providers/resources';
import { ThemeProvider } from '@/providers/theme';
import { loadIdentityConflicts } from '@/server/actions';
import { loadSession } from '@/server/session';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT('common');
  return {
    metadataBase: await siteUrl(),
    title: t('title'),
    description: t('description'),
    icons: { icon: '/icon.png', apple: '/icon.png' },
    openGraph: { siteName: t('title'), type: 'website', images: [{ url: '/icon.png', width: 256, height: 256 }] },
    twitter: { card: 'summary' },
  };
}

async function siteUrl() {
  const incoming = await headers();
  return new URL(`${incoming.get('x-forwarded-proto') ?? 'https'}://${incoming.get('host')}`);
}

export const viewport: Viewport = { themeColor: '#5C5CAE' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { i18n, lng, t } = await getT('common');
  const { profile, failure } = await loadSession();
  const url = await siteUrl();

  return (
    <html lang={lng} suppressHydrationWarning>
      <body>
        <OrganizationJsonLd name={t('title')} url={url.origin} logo={new URL('/icon.png', url).href} />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <I18nProvider language={lng} resources={getResources(i18n)}>
            <ErrorDialogProvider>
              {profile || failure instanceof UnauthorizedError ? (
                <MenuDrawerProvider>
                  <div className="flex flex-col gap-6 px-4 py-6 md:has-data-fill-screen:h-dvh">{children}</div>
                  {profile && (
                    <IdentityConflictsProvider load={loadIdentityConflicts}>
                      <IdentityConflictDialog />
                    </IdentityConflictsProvider>
                  )}
                </MenuDrawerProvider>
              ) : (
                <FatalFailure code={failure?.code ?? new InternalError().code} />
              )}
            </ErrorDialogProvider>
            <Toaster />
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
