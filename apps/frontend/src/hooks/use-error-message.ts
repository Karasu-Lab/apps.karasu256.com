'use client';

import { useT } from 'next-i18next/client';
import { useCallback } from 'react';
import { failureOf, type Reply } from '@/lib/reply';

export function useErrorMessage() {
  const { t } = useT('common');
  return useCallback(
    (reply: Reply) => {
      const { error, requestId } = failureOf(reply);
      return {
        message: t(`errors.codes.${error}`, { defaultValue: t('errors.generic') }),
        reference: requestId ? `${t('errors.reference')}: ${requestId}` : undefined,
      };
    },
    [t]
  );
}
