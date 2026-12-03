'use client';

import { useRouter } from 'next/navigation';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useId, useRef, useState, useTransition } from 'react';
import { z } from 'zod';
import { useReportError } from '@/hooks/use-report-error';
import { type Parsed, parseReply, type Reply, thrownReply } from '@/lib/reply';
import { useFatalError } from './error-dialog';

export function createResource<T extends z.ZodType>(schema: T) {
  function useController(load: () => Promise<Reply>) {
    const id = useId();
    const router = useRouter();
    const report = useReportError();
    const showFatal = useFatalError();
    const [data, setData] = useState<z.output<T>>();
    const loaded = useRef(false);
    const [pending, startTransition] = useTransition();

    const fail = useCallback(
      (reply: Reply, error: z.ZodError, retry?: () => void) => {
        if (reply.status === 401) return router.refresh();
        console.error(reply.request, reply.status, error);
        if (retry) showFatal({ id, reply, retry });
        else report(reply);
      },
      [id, report, router, showFatal]
    );

    const refresh = useCallback(
      async function reload(): Promise<void> {
        const reply = await load().catch((error) => thrownReply('load', error));
        const parsed = parseReply(reply, schema);
        if (!parsed.success) return fail(reply, parsed.error, loaded.current ? undefined : () => void reload());
        loaded.current = true;
        setData(() => parsed.data.body);
      },
      [fail, load]
    );

    useEffect(() => {
      void refresh();
    }, [refresh]);

    const mutate = useCallback(
      <R extends z.ZodType = z.ZodUnknown>(action: () => Promise<Reply>, body?: R) =>
        new Promise<Parsed<R>>((resolve) => {
          startTransition(async () => {
            const outcome = await action().catch((error) => thrownReply('action', error));
            const parsed = parseReply(outcome, (body ?? z.unknown()) as R);
            if (!parsed.success) fail(outcome, parsed.error);
            await refresh();
            resolve(parsed);
          });
        }),
      [fail, refresh]
    );

    return { data, busy: data === undefined || pending, mutate };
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
