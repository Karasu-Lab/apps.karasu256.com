'use client';

import { fingerprintSchema } from 'contract';
import { useT } from 'next-i18next/client';
import type { FormEvent } from 'react';
import { z } from 'zod';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useAction, useApi, useQuery } from '@/lib/api';

export default function SigningPage() {
  const { t } = useT('common');
  const api = useApi();
  const run = useAction();
  const fingerprints = useQuery('/api/signing', z.array(fingerprintSchema));

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const body = Object.fromEntries(new FormData(element));
    if (await run(() => api('/api/signing', { method: 'POST', body }))) element.reset();
    await fingerprints.reload();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('signing.title')}</CardTitle>
        <CardDescription>{t('signing.description')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {fingerprints.data?.length === 0 && <p className="font-medium">{t('signing.required')}</p>}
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
                <Input id={name} name={name} required />
              </Field>
            ))}
            <Button type="submit">{t('actions.register')}</Button>
          </FieldGroup>
        </form>
        {fingerprints.data?.map((fingerprint) => (
          <div key={fingerprint.id} className="flex items-start justify-between gap-2 text-sm">
            <span className="min-w-0">
              <span className="font-medium">{fingerprint.packageName}</span>
              <code className="block break-all">SHA-1: {fingerprint.sha1}</code>
              <code className="block break-all">SHA-256: {fingerprint.sha256}</code>
            </span>
            <ConfirmDelete
              onConfirm={async () => {
                await run(() => api(`/api/signing/${fingerprint.id}`, { method: 'DELETE' }));
                await fingerprints.reload();
              }}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
