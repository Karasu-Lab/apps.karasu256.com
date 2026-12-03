'use client';

import { Resource, type TokenPermissions, TokenScopes } from 'access';
import type { DeployToken } from 'contract';
import { useT } from 'next-i18next/client';
import { type FormEvent, useState } from 'react';
import { ExpirationPicker } from '@/components/expiration-picker';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export type TokenInput = { name: string; permissions: TokenPermissions; expiresAt?: number };

type TokenFormProps = { token?: DeployToken; busy: boolean; onSubmit: (input: TokenInput) => void };

export function TokenForm({ token, busy, onSubmit }: TokenFormProps) {
  const { t } = useT('common');
  const [scopes, setScopes] = useState(() => new TokenScopes(token?.permissions));
  const [expiresOn, setExpiresOn] = useState<Date>();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name'));
    onSubmit({ name, permissions: scopes.toJSON(), expiresAt: expiresOn && new Date(expiresOn).setHours(23, 59, 59, 999) });
  }

  return (
    <form onSubmit={submit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">{t('settings.tokenName')}</FieldLabel>
          <Input id="name" name="name" required maxLength={100} defaultValue={token?.name} disabled={busy} />
        </Field>
        <FieldSet disabled={busy}>
          <FieldLegend>{t('settings.permissions')}</FieldLegend>
          {Object.values(Resource).map((resource) => (
            <div key={resource} className="flex flex-col gap-2">
              <Label>
                <Switch
                  disabled={busy}
                  checked={scopes.has(resource)}
                  onCheckedChange={(checked) => setScopes((current) => current.withResource(resource, checked))}
                />
                {t(`settings.resources.${resource}`)}
              </Label>
              {scopes.has(resource) && (
                <div className="flex flex-wrap gap-4 pl-10">
                  {TokenScopes.methodsOf(resource).map((method) => (
                    <Label key={method}>
                      <Checkbox
                        disabled={busy}
                        checked={scopes.allows(resource, method)}
                        onCheckedChange={(checked) => setScopes((current) => current.withMethod(resource, method, checked))}
                      />
                      {method}
                    </Label>
                  ))}
                </div>
              )}
            </div>
          ))}
        </FieldSet>
        {!token && (
          <Field>
            <FieldLabel htmlFor="expiresAt">{t('settings.expiresAt')}</FieldLabel>
            <ExpirationPicker id="expiresAt" value={expiresOn} onChange={setExpiresOn} disabled={busy} />
          </Field>
        )}
        <Button type="submit" disabled={busy || scopes.isEmpty}>
          {t(token ? 'actions.save' : 'actions.create')}
        </Button>
      </FieldGroup>
    </form>
  );
}
