'use client';

import { type DeployToken, RESOURCE_METHODS, RESOURCES, type TokenPermissions } from 'contract';
import { useT } from 'next-i18next/client';
import { type FormEvent, type ReactElement, useState } from 'react';
import { ExpirationPicker } from '@/components/expiration-picker';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

type TokenDialogProps = {
  trigger: ReactElement;
  title: string;
  token?: DeployToken;
  busy: boolean;
  onSubmit: (input: { name: string; permissions: TokenPermissions; expiresAt?: number }) => Promise<boolean>;
};

export function TokenDialog({ trigger, title, token, busy, onSubmit }: TokenDialogProps) {
  const { t } = useT('common');
  const [open, setOpen] = useState(false);
  const [permissions, setPermissions] = useState<TokenPermissions>({});
  const [expiresOn, setExpiresOn] = useState<Date>();

  function changeOpen(next: boolean) {
    if (next) {
      setPermissions(token?.permissions ?? {});
      setExpiresOn(undefined);
    }
    setOpen(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get('name'));
    const expiresAt = expiresOn && new Date(expiresOn).setHours(23, 59, 59, 999);
    if (await onSubmit({ name, permissions, expiresAt })) setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">{t('settings.tokenName')}</FieldLabel>
              <Input id="name" name="name" required maxLength={100} defaultValue={token?.name} disabled={busy} />
            </Field>
            <FieldSet disabled={busy}>
              <FieldLegend>{t('settings.permissions')}</FieldLegend>
              {RESOURCES.map((resource) => (
                <div key={resource} className="flex flex-col gap-2">
                  <Label>
                    <Switch
                      disabled={busy}
                      checked={permissions[resource] !== undefined}
                      onCheckedChange={(checked) =>
                        setPermissions(({ [resource]: _, ...rest }) => (checked ? { ...rest, [resource]: [...RESOURCE_METHODS[resource]] } : rest))
                      }
                    />
                    {t(`settings.resources.${resource}`)}
                  </Label>
                  {permissions[resource] && (
                    <div className="flex flex-wrap gap-4 pl-10">
                      {RESOURCE_METHODS[resource].map((method) => (
                        <Label key={method}>
                          <Checkbox
                            disabled={busy}
                            checked={permissions[resource]?.includes(method) ?? false}
                            onCheckedChange={(checked) =>
                              setPermissions((current) => ({
                                ...current,
                                [resource]: checked ? [...(current[resource] ?? []), method] : current[resource]?.filter((value) => value !== method),
                              }))
                            }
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
            <Button type="submit" disabled={busy || !Object.values(permissions).some((methods) => methods.length > 0)}>
              {t(token ? 'actions.save' : 'actions.create')}
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
