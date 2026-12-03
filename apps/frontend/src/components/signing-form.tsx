'use client';

import { useT } from 'next-i18next/client';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

export function SigningForm({ busy, onSubmit }: { busy: boolean; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const { t } = useT('common');

  return (
    <form onSubmit={onSubmit}>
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
  );
}
