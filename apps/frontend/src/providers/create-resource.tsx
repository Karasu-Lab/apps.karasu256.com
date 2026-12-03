'use client';

import { createContext, type ReactNode, useCallback, useContext, useEffect, useState, useTransition } from 'react';
import { z } from 'zod';
import { ErrorMessage } from '@/components/error-message';
import { useReportError } from '@/hooks/use-report-error';
import { describeReply, type Parsed, parseReply, type Reply, thrownReply } from '@/lib/reply';

type ProviderProps = {
  load: () => Promise<Reply>;
  renderError?: (reply: Reply) => ReactNode;
  children: ReactNode;
};

export function createResource<T extends z.ZodType>(schema: T) {
  function useController(load: () => Promise<Reply>) {
    const report = useReportError();
    const [reply, setReply] = useState<Reply>();
    const [pending, startTransition] = useTransition();

    const refresh = useCallback(async () => {
      setReply(await load().catch((error) => thrownReply('load', error)));
    }, [load]);

    useEffect(() => {
      void refresh();
    }, [refresh]);

    const mutate = useCallback(
      <R extends z.ZodType = z.ZodUnknown>(action: () => Promise<Reply>, body?: R) =>
        new Promise<Parsed<R>>((resolve) => {
          startTransition(async () => {
            const outcome = await action().catch((error) => thrownReply('action', error));
            const parsed = parseReply(outcome, (body ?? z.unknown()) as R);
            if (!parsed.success) report(describeReply(outcome, parsed.error));
            await refresh();
            resolve(parsed);
          });
        }),
      [refresh, report]
    );

    const parsed = reply && parseReply(reply, schema);
    const data: z.output<T> | undefined = parsed?.success ? parsed.data.body : undefined;
    return { reply, parsed, data, busy: data === undefined || pending, mutate };
  }

  const Context = createContext<ReturnType<typeof useController> | null>(null);

  function Provider({ load, renderError, children }: ProviderProps) {
    const controller = useController(load);
    const { reply, parsed } = controller;
    if (reply && parsed && !parsed.success) return renderError?.(reply) ?? <ErrorMessage message={describeReply(reply, parsed.error)} />;
    return <Context.Provider value={controller}>{children}</Context.Provider>;
  }

  function useResource() {
    const resource = useContext(Context);
    if (!resource) throw new Error('The resource provider is missing');
    return resource;
  }

  return [Provider, useResource] as const;
}
