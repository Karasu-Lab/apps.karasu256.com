'use client';

import { createAuthClient } from 'better-auth/react';
import { AppError, ErrorCode } from 'contract';
import { useMemo, useTransition } from 'react';
import { useReportError } from './use-report-error';

export function useAuth(apiUrl: string) {
  const client = useMemo(() => createAuthClient({ baseURL: apiUrl }), [apiUrl]);
  const report = useReportError();
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<{ error: unknown }>, onSuccess?: () => void) =>
    startTransition(async () => {
      try {
        const { error } = await action();
        if (error) throw new AppError(ErrorCode.INTERNAL, { cause: error });
        onSuccess?.();
      } catch (error) {
        const failure = error instanceof AppError ? error : new AppError(ErrorCode.CONNECTION, { cause: error });
        if (failure.loggable) console.error(failure);
        report(failure.code);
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
        () => window.location.replace('/')
      ),
  };
}
