import { profileSchema } from 'contract';
import { I18nProvider } from 'next-i18next/client';
import type { ReactNode } from 'react';
import { FatalFailure } from '@/components/fatal-failure';
import { Shell } from '@/components/shell';
import { SignInCard } from '@/components/sign-in-card';
import { Toaster } from '@/components/ui/sonner';
import { parseEnv } from '@/config/env';
import { getResources, getT } from '@/i18n/server';
import { parseReply } from '@/lib/reply';
import { ErrorDialogProvider } from '@/providers/error-dialog';
import { loadProfile } from '@/server/actions';
import './globals.css';

export async function generateMetadata() {
  const { t } = await getT('common');
  return { title: t('title') };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { i18n, lng } = await getT('common');
  const reply = await loadProfile();
  const profile = parseReply(reply, profileSchema);
  if (!profile.success && reply.status !== 401) console.error(reply.request, reply.status, profile.error);

  return (
    <html lang={lng}>
      <body>
        <I18nProvider language={lng} resources={getResources(i18n)}>
          <ErrorDialogProvider>
            {profile.success ? (
              <Shell userName={profile.data.body.name}>{children}</Shell>
            ) : reply.status === 401 ? (
              <SignInCard apiUrl={parseEnv().API_URL} />
            ) : (
              <FatalFailure reply={reply} />
            )}
          </ErrorDialogProvider>
          <Toaster />
        </I18nProvider>
      </body>
    </html>
  );
}
