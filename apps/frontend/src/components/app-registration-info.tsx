'use client';

import { useT } from 'next-i18next/client';
import { FingerprintMenu } from '@/components/fingerprint-menu';
import { RegisterFingerprintDialog } from '@/components/register-fingerprint-dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { Skeleton } from '@/components/ui/skeleton';
import { useMobile } from '@/hooks/use-mobile';
import { useAppFingerprintActions } from '@/hooks/use-settings';

export function AppRegistrationInfo() {
  const { t } = useT('common');
  const { signing, failed, busy, register, update, remove } = useAppFingerprintActions();
  const mobile = useMobile();

  if (failed) return null;
  if (!signing) return <Skeleton className="h-32 w-full" />;

  return (
    <>
      <div className="flex w-full justify-start">
        <RegisterFingerprintDialog packageName={signing.packageName} busy={busy} register={register} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{signing.packageName}</CardTitle>
          <CardDescription>
            {t('registeredApps.latestVersion')}:{' '}
            {signing.latestVersion ? `${signing.latestVersion.versionName} (${signing.latestVersion.versionCode})` : t('registeredApps.noVersion')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {signing.fingerprints.length === 0 && <p className="text-sm text-muted-foreground">{t('registeredApps.noFingerprints')}</p>}
          <ItemGroup>
            {signing.fingerprints.map((fingerprint) => (
              <Item key={fingerprint.sha256} variant="outline" role="listitem">
                <ItemContent className="min-w-0">
                  {(
                    [
                      [t('signing.sha256'), fingerprint.sha256],
                      [t('signing.sha1'), fingerprint.sha1],
                    ] as const
                  ).map(([label, value]) => (
                    <ItemDescription key={label} className={mobile ? 'line-clamp-1 break-all' : 'line-clamp-none'}>
                      {label}: {value}
                    </ItemDescription>
                  ))}
                </ItemContent>
                <ItemActions>
                  <FingerprintMenu
                    packageName={signing.packageName}
                    fingerprint={fingerprint}
                    busy={busy}
                    onUpdate={(event) => update(fingerprint.sha256, event)}
                    onDelete={() => void remove(fingerprint.sha256)}
                  />
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </CardContent>
      </Card>
    </>
  );
}
