'use client';

import { AppError, ErrorCode } from 'contract';
import { useRouter } from 'next/navigation';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState, useTransition } from 'react';
import type { z } from 'zod';
import { useReportError } from '@/hooks/use-report-error';
import { readReply, type Reply } from '@/lib/reply';
import { useFatalError } from './error-dialog';

export function createResource<T extends z.ZodType>(schema: T) {
  function useController(load: () => Promise<Reply>) {
    const router = useRouter();
    const report = useReportError();
    const showFatal = useFatalError();
    const [data, setData] = useState<z.output<T>>();
    const loaded = useRef(false);
    const [failed, setFailed] = useState(false);
    const [pending, startTransition] = useTransition();

    const handle = useCallback(
      (error: unknown, notify: (code: number) => void) => {
        const failure = error instanceof AppError ? error : new AppError(ErrorCode.CONNECTION, { cause: error });
        if (failure.status === 401) return router.refresh();
        if (failure.loggable) console.error(failure);
        notify(failure.code);
      },
      [router]
    );

    const refresh = useCallback(async () => {
      try {
        const next = readReply(await load(), schema);
        loaded.current = true;
        setFailed(false);
        setData(() => next);
      } catch (error) {
        setFailed(!loaded.current);
        handle(error, loaded.current ? report : showFatal);
      }
    }, [handle, load, report, showFatal]);

    useEffect(() => {
      void refresh();
    }, [refresh]);

    const mutate = useCallback(
      (action: () => Promise<unknown>) =>
        new Promise<boolean>((resolve) => {
          startTransition(async () => {
            let succeeded = false;
            try {
              await action();
              succeeded = true;
            } catch (error) {
              handle(error, report);
            }
            await refresh();
            resolve(succeeded);
          });
        }),
      [handle, refresh, report]
    );

    return { data, failed, busy: data === undefined || pending, mutate };
  }

  const Context = createContext<ReturnType<typeof useController> | null>(null);

  function Provider({ load, children }: { load: () => Promise<Reply>; children: ReactNode }) {
    return <Context.Provider value={useController(load)}>{children}</Context.Provider>;
  }

  function useResource() {
    const resource = useContext(Context);
    if (!resource) throw new Error('The resource provider is missing');
    return resource;
  }

  return [Provider, useResource] as const;
}
