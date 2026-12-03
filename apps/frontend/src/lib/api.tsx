'use client';

import { createAuthClient } from 'better-auth/react';
import { useT } from 'next-i18next/client';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { z } from 'zod';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string
  ) {
    super(code);
  }
}

const ApiUrlContext = createContext('');

export function ApiProvider({ url, children }: { url: string; children: ReactNode }) {
  return <ApiUrlContext.Provider value={url}>{children}</ApiUrlContext.Provider>;
}

export function useApi() {
  const baseUrl = useContext(ApiUrlContext);
  return useCallback(
    async <T = unknown,>(path: string, { method = 'GET', body }: { method?: string; body?: unknown } = {}): Promise<T> => {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        credentials: 'include',
        headers: body === undefined ? {} : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new ApiError(response.status, result?.error ?? String(response.status));
      return result as T;
    },
    [baseUrl]
  );
}

export function useAuthClient() {
  const baseURL = useContext(ApiUrlContext);
  return useMemo(() => createAuthClient({ baseURL }), [baseURL]);
}

export function useQuery<T extends z.ZodType>(path: string, schema: T) {
  const api = useApi();
  const [data, setData] = useState<z.output<T>>();
  const [error, setError] = useState<ApiError>();

  const reload = useCallback(async () => {
    try {
      setData(schema.parse(await api(path)));
      setError(undefined);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause : new ApiError(0, 'unexpected'));
    }
  }, [api, path, schema]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, reload };
}

export function useAction() {
  const { t } = useT('common');
  return useCallback(
    async (action: () => Promise<unknown>): Promise<boolean> => {
      try {
        await action();
        return true;
      } catch (cause) {
        toast.error(t('errors.generic', { code: cause instanceof ApiError ? cause.code : 'unexpected' }));
        return false;
      }
    },
    [t]
  );
}
