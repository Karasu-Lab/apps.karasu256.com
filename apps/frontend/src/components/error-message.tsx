'use client';

import { useT } from 'next-i18next/client';
import { describeError } from '@/lib/api';

export function ErrorMessage({ error }: { error: Error }) {
  const { t } = useT('common');
  return (
    <div role="alert" className="flex flex-col gap-1 text-sm text-destructive">
      <p className="font-medium">{t('errors.generic')}</p>
      <code className="break-all whitespace-pre-wrap">{describeError(error)}</code>
    </div>
  );
}
