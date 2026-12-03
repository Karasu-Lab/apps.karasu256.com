'use client';

import { deployTokenSchema, METHODS } from 'contract';
import Link from 'next/link';
import { useChangeLanguage, useT } from 'next-i18next/client';
import { type FormEvent, useState } from 'react';
import { z } from 'zod';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction, useApi, useAuthClient, useQuery } from '@/lib/api';

export default function SettingsPage() {
  const { t, i18n } = useT('common');
  const changeLanguage = useChangeLanguage();
  const api = useApi();
  const auth = useAuthClient();
  const run = useAction();
  const tokens = useQuery('/api/tokens', z.array(deployTokenSchema));
  const [secret, setSecret] = useState<string>();

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const days = Number(form.get('expiresInDays'));
    const body = { name: form.get('name'), methods: METHODS.filter((method) => form.get(method) !== null), expiresInDays: days || undefined };
    await run(async () => {
      const created = await api<{ secret: string }>('/api/tokens', { method: 'POST', body });
      setSecret(created.secret);
      element.reset();
    });
    await tokens.reload();
  }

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
                <Input id="name" name="name" required maxLength={100} />
              </Field>
              <FieldSet>
                <FieldLegend>{t('settings.methods')}</FieldLegend>
                <div className="flex flex-wrap gap-4">
                  {METHODS.map((method) => (
                    <Label key={method}>
                      <Checkbox name={method} defaultChecked={method === 'POST'} />
                      {method}
                    </Label>
                  ))}
                </div>
              </FieldSet>
              <Field>
                <FieldLabel htmlFor="expiresInDays">{t('settings.expiresInDays')}</FieldLabel>
                <Input id="expiresInDays" name="expiresInDays" type="number" min={1} max={365} />
              </Field>
              <Button type="submit">{t('actions.create')}</Button>
            </FieldGroup>
          </form>
          {tokens.data?.map((token) => (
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
                <ConfirmDelete
                  label={t('actions.revoke')}
                  onConfirm={async () => {
                    await run(() => api(`/api/tokens/${token.id}`, { method: 'DELETE' }));
                    await tokens.reload();
                  }}
                />
              )}
            </div>
          ))}
        </CardContent>
      </Card>
      <Link className={buttonVariants({ variant: 'outline' })} href="/settings/signing">
        {t('settings.signing')}
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>{t('settings.language')}</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-2">
          {[
            ['en', 'English'],
            ['ja', '日本語'],
          ].map(([language, label]) => (
            <Button key={language} variant={i18n.language === language ? 'default' : 'outline'} onClick={() => changeLanguage(language)}>
              {label}
            </Button>
          ))}
        </CardContent>
      </Card>
      <Button
        variant="ghost"
        onClick={async () => {
          await run(async () => {
            const result = await auth.signOut();
            if (result.error) throw new Error(JSON.stringify(result.error));
            window.location.reload();
          });
        }}
      >
        {t('actions.signOut')}
      </Button>
      <Dialog open={secret !== undefined} onOpenChange={(open) => !open && setSecret(undefined)}>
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
