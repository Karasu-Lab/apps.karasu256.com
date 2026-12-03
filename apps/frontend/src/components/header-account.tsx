'use client';

import { AccountMenu, PopUpMenuProvider, SessionProvider } from '@karasu-lab/ui';
import type { Profile } from 'contract';
import { useT } from 'next-i18next/client';

export function HeaderAccount({ profile, apiUrl, accountsUrl }: { profile: Profile; apiUrl: string; accountsUrl: string }) {
  const { t } = useT('common');

  return (
    <SessionProvider baseURL={apiUrl} initialUser={{ uid: profile.id, displayName: profile.name, email: profile.email, iconUrl: profile.image }}>
      <PopUpMenuProvider>
        <AccountMenu
          signInHref="/"
          settingsHref={`${accountsUrl}/settings`}
          onSignOut={() => window.location.assign('/sign-out')}
          labels={{ signIn: t('signIn.action'), settings: t('tabs.settings'), signOut: t('actions.signOut') }}
          triggerAriaLabel={t('accountMenu')}
        />
      </PopUpMenuProvider>
    </SessionProvider>
  );
}
