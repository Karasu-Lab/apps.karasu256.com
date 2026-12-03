import { I18nProvider } from 'next-i18next/client';
import type { ReactNode } from 'react';
import { Shell } from '@/components/shell';
import { Toaster } from '@/components/ui/sonner';
import { parseEnv } from '@/config/env';
import { getResources, getT } from '@/i18n/server';
import { ApiProvider } from '@/lib/api';
import './globals.css';

export async function generateMetadata() {
  const { t } = await getT('common');
  return { title: t('title') };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { i18n, lng } = await getT('common');
  return (
    <html lang={lng}>
      <body>
        <I18nProvider language={lng} resources={getResources(i18n)}>
          <ApiProvider url={parseEnv().API_URL}>
            <Shell>{children}</Shell>
            <Toaster />
          </ApiProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
