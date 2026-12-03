'use client';

import { useCallback } from 'react';
import { toast } from 'sonner';
import type { Reply } from '@/lib/reply';
import { useErrorMessage } from './use-error-message';

export function useReportError() {
  const describe = useErrorMessage();
  return useCallback(
    (reply: Reply) => {
      const { message, reference } = describe(reply);
      toast.error(message, { description: reference });
    },
    [describe]
  );
}
