'use client';

import { useT } from 'next-i18next/client';
import { useCallback } from 'react';
import { toast } from 'sonner';

export function useReportError() {
  const { t } = useT('common');
  return useCallback(
    (message: string) => {
      console.error(message);
      toast.error(t('errors.generic'), { description: message });
    },
    [t]
  );
}
