'use client';

import type { ReactNode } from 'react';
import { ErrorMessage } from '@/components/error-message';
import { Shell } from '@/components/shell';
import { SignInCard } from '@/components/sign-in-card';
import { ProfileProvider } from '@/providers/resources';
import { loadProfile } from '@/server/actions';

export function AppRoot({ apiUrl, children }: { apiUrl: string; children: ReactNode }) {
  return (
    <ProfileProvider
      load={loadProfile}
      renderError={(reply) =>
        reply.status === 401 ? <SignInCard apiUrl={apiUrl} /> : <ErrorMessage message={`${reply.request}: ${JSON.stringify(reply.body)}`} />
      }
    >
      <Shell>{children}</Shell>
    </ProfileProvider>
  );
}
