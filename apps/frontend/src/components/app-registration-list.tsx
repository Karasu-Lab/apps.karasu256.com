'use client';

import Link from 'next/link';
import { useT } from 'next-i18next/client';
import { AppRegistrationMenu } from '@/components/app-registration-menu';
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
            <Item key={fingerprint.packageName} variant="outline" role="listitem" className="relative hover:bg-muted">
              <ItemContent className="min-w-0">
                <ItemTitle>
                  <Link className="after:absolute after:inset-0" href={`/apps/${fingerprint.packageName}/info`}>
                    {fingerprint.packageName}
                  </Link>
                </ItemTitle>
                <ItemDescription>
                  {t('registeredApps.latestVersion')}:{' '}
                  {fingerprint.latestVersion
                    ? `${fingerprint.latestVersion.versionName} (${fingerprint.latestVersion.versionCode})`
                    : t('registeredApps.noVersion')}
                </ItemDescription>
                <ItemDescription className={mobile ? 'line-clamp-1 break-all' : 'line-clamp-none'}>
                  SHA-256: {fingerprint.fingerprints[0]?.sha256}
                </ItemDescription>
              </ItemContent>
              <ItemActions className="relative">
                <AppRegistrationMenu packageName={fingerprint.packageName} busy={busy} onDelete={() => void remove(fingerprint.packageName)} />
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  );
}
