'use client';

import { createAuthClient } from 'better-auth/react';
import { useMemo, useTransition } from 'react';
import { describeError } from '@/lib/reply';
import { useReportError } from './use-report-error';

export function useAuth(apiUrl: string) {
  const client = useMemo(() => createAuthClient({ baseURL: apiUrl }), [apiUrl]);
  const report = useReportError();
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<{ error: unknown }>, onSuccess?: () => void) =>
    startTransition(async () => {
      try {
        const { error } = await action();
        if (error) report(JSON.stringify(error));
        else onSuccess?.();
      } catch (error) {
        report(describeError(error));
      }
    });

  return {
    pending,
    signIn: () => {
      const { origin, pathname, search } = window.location;
      const callbackURL = new URL('/', origin);
      callbackURL.searchParams.set('next', `${pathname}${search}`);
      run(() => client.signIn.social({ provider: 'oidc', callbackURL: callbackURL.toString() }));
    },
    signOut: () =>
      run(
        () => client.signOut(),
        () => window.location.reload()
      ),
  };
}
