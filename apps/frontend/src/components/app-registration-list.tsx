'use client';

import { useT } from 'next-i18next/client';
import { AppRegistrationMenu } from '@/components/app-registration-menu';
import { RegisterAppDialog } from '@/components/register-app-dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { Skeleton } from '@/components/ui/skeleton';
import { useMobile } from '@/hooks/use-mobile';
import { useFingerprintActions } from '@/hooks/use-settings';

export function AppRegistrationList() {
  const { t } = useT('common');
  const { fingerprints, busy, register, remove } = useFingerprintActions();
  const mobile = useMobile();

  return (
    <>
      <div className="flex w-full justify-start">
        <RegisterAppDialog busy={busy} register={register} />
      </div>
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
                  <AppRegistrationMenu packageName={fingerprint.packageName} busy={busy} onDelete={() => void remove(fingerprint.packageName)} />
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </CardContent>
      </Card>
    </>
  );
}
