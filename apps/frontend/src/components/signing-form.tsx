'use client';

import type { Fingerprint } from 'contract';
import { useT } from 'next-i18next/client';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

type SigningFormProps = {
  busy: boolean;
  packageName?: string;
  fingerprint?: Fingerprint;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function SigningForm({ busy, packageName, fingerprint, onSubmit }: SigningFormProps) {
  const { t } = useT('common');

  return (
    <form onSubmit={onSubmit}>
      <FieldGroup>
        {(
          [
            ['packageName', t('app.package'), packageName],
            ['sha1', t('signing.sha1'), fingerprint?.sha1],
            ['sha256', t('signing.sha256'), fingerprint?.sha256],
          ] as const
        ).map(([name, label, value]) => (
          <Field key={name}>
            <FieldLabel htmlFor={name}>{label}</FieldLabel>
            <Input
              id={name}
              name={name}
              required
              disabled={busy}
              defaultValue={value}
              readOnly={name === 'packageName' && packageName !== undefined}
            />
          </Field>
        ))}
        <Button type="submit" disabled={busy}>
          {t(fingerprint ? 'actions.save' : 'actions.register')}
        </Button>
      </FieldGroup>
    </form>
  );
}
