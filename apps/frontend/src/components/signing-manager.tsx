'use client';

import { useT } from 'next-i18next/client';
import { SigningForm } from '@/components/signing-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFingerprintActions } from '@/hooks/use-settings';

export function SigningManager() {
  const { t } = useT('common');
  const { fingerprints, busy, register } = useFingerprintActions();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('signing.title')}</CardTitle>
        <CardDescription>{t('signing.description')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {fingerprints?.length === 0 && <p className="font-medium">{t('signing.required')}</p>}
        <SigningForm busy={busy} onSubmit={register} />
      </CardContent>
    </Card>
  );
}
