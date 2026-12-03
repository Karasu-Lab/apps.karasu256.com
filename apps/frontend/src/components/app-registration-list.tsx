'use client';

import { useT } from 'next-i18next/client';
import { ConfirmDelete } from '@/components/confirm-delete';
import { LinkButton } from '@/components/link-button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { Skeleton } from '@/components/ui/skeleton';
import { useMobile } from '@/hooks/use-mobile';
import { useFingerprintActions } from '@/hooks/use-settings';

export function AppRegistrationList() {
  const { t } = useT('common');
  const { fingerprints, busy, remove } = useFingerprintActions();
  const mobile = useMobile();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('registeredApps.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        {!fingerprints && <Skeleton className="h-16 w-full" />}
        {fingerprints?.length === 0 && <p className="text-sm text-muted-foreground">{t('registeredApps.empty')}</p>}
        <ItemGroup>
          {fingerprints?.map((fingerprint) => (
            <Item key={fingerprint.packageName} variant="outline" role="listitem">
              <ItemContent className="min-w-0">
                <ItemTitle>{fingerprint.packageName}</ItemTitle>
                <ItemDescription className={mobile ? 'line-clamp-1 break-all' : 'line-clamp-none'}>SHA-256: {fingerprint.sha256}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <LinkButton href={`/apps/${fingerprint.packageName}/info`}>{t('actions.info')}</LinkButton>
                <ConfirmDelete disabled={busy} onConfirm={() => void remove(fingerprint.packageName)} />
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  );
}
