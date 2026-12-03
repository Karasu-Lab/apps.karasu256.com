'use client';

import { useT } from 'next-i18next/client';
import { ConfirmDelete } from '@/components/confirm-delete';
import { TokenDialog } from '@/components/token-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { Skeleton } from '@/components/ui/skeleton';
import { useTokenActions } from '@/hooks/use-settings';

export function ApiKeyList() {
  const { t, i18n } = useT('common');
  const { tokens, busy, update, revoke } = useTokenActions();
  const format = (timestamp: number | null) => (timestamp ? new Date(timestamp).toLocaleString(i18n.language) : undefined);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('settings.apiKeys')}</CardTitle>
      </CardHeader>
      <CardContent>
        {!tokens && <Skeleton className="h-16 w-full" />}
        {tokens?.length === 0 && <p className="text-sm text-muted-foreground">{t('settings.noApiKeys')}</p>}
        <ItemGroup>
          {tokens?.map((token) => (
            <Item key={token.id} variant="outline" role="listitem">
              <ItemContent>
                <ItemTitle>
                  {token.name} <code>{token.prefix}…</code>
                </ItemTitle>
                <ItemDescription>
                  {Object.entries(token.permissions)
                    .map(([resource, methods]) => `${t(`settings.resources.${resource}`)}: ${methods.join(', ')}`)
                    .join(' / ')}{' '}
                  · {t('settings.expiresAt')}: {format(token.expiresAt) ?? t('settings.expiresNever')} · {t('settings.lastUsed')}:{' '}
                  {format(token.lastUsedAt) ?? t('settings.never')}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                {token.revokedAt ? (
                  <Badge variant="secondary">{t('settings.revoked')}</Badge>
                ) : (
                  <>
                    <TokenDialog
                      trigger={
                        <Button variant="outline" size="sm" disabled={busy}>
                          {t('actions.edit')}
                        </Button>
                      }
                      title={t('actions.edit')}
                      token={token}
                      busy={busy}
                      onSubmit={({ name, permissions }) => update(token.id, { name, permissions })}
                    />
                    <ConfirmDelete label={t('actions.revoke')} disabled={busy} onConfirm={() => void revoke(token.id)} />
                  </>
                )}
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  );
}
