'use client';

import { METHODS } from 'contract';
import { useT } from 'next-i18next/client';
import { ConfirmDelete } from '@/components/confirm-delete';
import { ExpirationPicker } from '@/components/expiration-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useTokenActions } from '@/hooks/use-settings';

export function TokenManager() {
  const { t, i18n } = useT('common');
  const { tokens, busy, secret, expiresOn, setExpiresOn, create, dismissSecret, revoke } = useTokenActions();

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t('settings.tokens')}</CardTitle>
          <CardDescription>{t('settings.methodsHint')}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form onSubmit={create}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="name">{t('settings.tokenName')}</FieldLabel>
                <Input id="name" name="name" required maxLength={100} disabled={busy} />
              </Field>
              <FieldSet disabled={busy}>
                <FieldLegend>{t('settings.methods')}</FieldLegend>
                <div className="flex flex-wrap gap-4">
                  {METHODS.map((method) => (
                    <Label key={method}>
                      <Checkbox name={method} defaultChecked={method === 'POST'} disabled={busy} />
                      {method}
                    </Label>
                  ))}
                </div>
              </FieldSet>
              <Field>
                <FieldLabel htmlFor="expiresAt">{t('settings.expiresAt')}</FieldLabel>
                <ExpirationPicker id="expiresAt" value={expiresOn} onChange={setExpiresOn} disabled={busy} />
              </Field>
              <Button type="submit" disabled={busy}>
                {t('actions.create')}
              </Button>
            </FieldGroup>
          </form>
          {!tokens && <Skeleton className="h-10 w-full" />}
          {tokens?.map((token) => (
            <div key={token.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>
                {token.name} <code>{token.prefix}…</code> {token.methods.join(', ')}
                <span className="block text-muted-foreground">
                  {t('settings.lastUsed')}: {token.lastUsedAt ? new Date(token.lastUsedAt).toLocaleString(i18n.language) : t('settings.never')}
                </span>
              </span>
              {token.revokedAt ? (
                <Badge variant="secondary">{t('settings.revoked')}</Badge>
              ) : (
                <ConfirmDelete label={t('actions.revoke')} disabled={busy} onConfirm={() => void revoke(token.id)} />
              )}
            </div>
          ))}
        </CardContent>
      </Card>
      <Dialog open={secret !== undefined} onOpenChange={(open) => !open && dismissSecret()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('settings.secretTitle')}</DialogTitle>
            <DialogDescription>{t('settings.secretDescription')}</DialogDescription>
          </DialogHeader>
          <code className="break-all select-all">{secret}</code>
        </DialogContent>
      </Dialog>
    </>
  );
}
