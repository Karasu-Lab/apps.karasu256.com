'use client';

import { useT } from 'next-i18next/client';
import { useCallback } from 'react';

export function useErrorMessage() {
  const { t } = useT('common');
  return useCallback((code: number) => t(`errors.codes.${code.toString(16)}`, { defaultValue: t('errors.generic') }), [t]);
}
