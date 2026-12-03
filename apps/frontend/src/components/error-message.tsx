'use client';

import { useT } from 'next-i18next/client';

export function ErrorMessage({ message }: { message: string }) {
  const { t } = useT('common');
  return (
    <div role="alert" className="flex flex-col gap-1 text-sm text-destructive">
      <p className="font-medium">{t('errors.generic')}</p>
      <code className="break-all whitespace-pre-wrap">{message}</code>
    </div>
  );
}
