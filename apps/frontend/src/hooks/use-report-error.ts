'use client';

import { useCallback } from 'react';
import { toast } from 'sonner';
import { useErrorMessage } from './use-error-message';

export function useReportError() {
  const describe = useErrorMessage();
  return useCallback((code: number) => void toast.error(describe(code)), [describe]);
}
