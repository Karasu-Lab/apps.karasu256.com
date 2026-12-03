'use client';

import { createAuthClient } from 'better-auth/react';
import { useT } from 'next-i18next/client';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { z } from 'zod';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = 'ApiError';
  }
}

export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return JSON.stringify(error);
  const cause = error.cause === undefined ? '' : ` (${describeError(error.cause)})`;
  return `${error.name}: ${error.message}${cause}`;
}

const ApiUrlContext = createContext('');

export function ApiProvider({ url, children }: { url: string; children: ReactNode }) {
  return <ApiUrlContext.Provider value={url}>{children}</ApiUrlContext.Provider>;
}

export function useApi() {
  const baseUrl = useContext(ApiUrlContext);
  return useCallback(
    async <T = unknown,>(path: string, { method = 'GET', body }: { method?: string; body?: unknown } = {}): Promise<T> => {
      const request = `${method} ${path}`;
      let response: Response;
      try {
        response = await fetch(`${baseUrl}${path}`, {
          method,
          credentials: 'include',
          headers: body === undefined ? {} : { 'content-type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
      } catch (cause) {
        throw new ApiError(0, 'network_error', `${request} could not be sent`, { cause });
      }
      const text = await response.text();
      let result: any;
      try {
        result = JSON.parse(text);
      } catch (cause) {
        throw new ApiError(response.status, 'invalid_response', `${request} returned ${response.status}: ${text}`, { cause });
      }
      if (!response.ok) {
        const details = [result.error ?? result.code, result.message, result.details && JSON.stringify(result.details)].filter(Boolean).join(' ');
        const requestId = result.requestId ? ` [${result.requestId}]` : '';
        throw new ApiError(response.status, result.error ?? result.code, `${request} returned ${response.status}: ${details}${requestId}`);
      }
      return result as T;
    },
    [baseUrl]
  );
}

export function useAuthClient() {
  const baseURL = useContext(ApiUrlContext);
  return useMemo(() => createAuthClient({ baseURL }), [baseURL]);
}

export function useReportError() {
  const { t } = useT('common');
  return useCallback(
    (error: unknown) => {
      console.error(error);
      toast.error(t('errors.generic'), { description: describeError(error) });
    },
    [t]
  );
}

export function useQuery<T extends z.ZodType>(path: string, schema: T) {
  const api = useApi();
  const report = useReportError();
  const [data, setData] = useState<z.output<T>>();
  const [error, setError] = useState<Error>();

  const reload = useCallback(async () => {
    try {
      setData(schema.parse(await api(path)));
      setError(undefined);
    } catch (cause) {
      const failure = cause instanceof Error ? cause : new Error(describeError(cause));
      setError(failure);
      if (!(failure instanceof ApiError && failure.status === 401)) report(failure);
    }
  }, [api, path, report, schema]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, reload };
}

export function useAction() {
  const report = useReportError();
  return useCallback(
    async (action: () => Promise<unknown>): Promise<boolean> => {
      try {
        await action();
        return true;
      } catch (cause) {
        report(cause);
        return false;
      }
    },
    [report]
  );
}
