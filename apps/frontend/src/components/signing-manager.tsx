'use client';

import { useT } from 'next-i18next/client';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useFingerprintActions } from '@/hooks/use-settings';

export function SigningManager() {
  const { t } = useT('common');
  const { fingerprints, busy, register, remove } = useFingerprintActions();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('signing.title')}</CardTitle>
        <CardDescription>{t('signing.description')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {fingerprints?.length === 0 && <p className="font-medium">{t('signing.required')}</p>}
        <form onSubmit={register}>
          <FieldGroup>
            {(
              [
                ['packageName', t('app.package')],
                ['sha1', t('signing.sha1')],
                ['sha256', t('signing.sha256')],
              ] as const
            ).map(([name, label]) => (
              <Field key={name}>
                <FieldLabel htmlFor={name}>{label}</FieldLabel>
                <Input id={name} name={name} required disabled={busy} />
              </Field>
            ))}
            <Button type="submit" disabled={busy}>
              {t('actions.register')}
            </Button>
          </FieldGroup>
        </form>
        {!fingerprints && <Skeleton className="h-16 w-full" />}
        {fingerprints?.map((fingerprint) => (
          <div key={fingerprint.id} className="flex items-start justify-between gap-2 text-sm">
            <span className="min-w-0">
              <span className="font-medium">{fingerprint.packageName}</span>
              <code className="block break-all">SHA-1: {fingerprint.sha1}</code>
              <code className="block break-all">SHA-256: {fingerprint.sha256}</code>
            </span>
            <ConfirmDelete disabled={busy} onConfirm={() => void remove(fingerprint.id)} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
