'use client';

import { AppState, isLive } from 'access';
import { useRouter } from 'next/navigation';
import { useT } from 'next-i18next/client';
import { DraftTabs } from '@/components/draft-tabs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { useAppPreviewActions } from '@/hooks/use-apps';

export function AppPreview({ id }: { id: string }) {
  const { t, i18n } = useT('common');
  const router = useRouter();
  const { data: app, busy, publish } = useAppPreviewActions(id);
  const text = app?.metadata.localized[i18n.language === 'ja' ? 'ja' : 'en-US'] ?? app?.metadata.localized['en-US'];
  const releases = app?.releases.filter(isLive);

  return (
    <>
      {app ? <h2 className="shrink-0 truncate font-medium">{app.packageName}</h2> : <Skeleton className="h-5 w-48 shrink-0" />}
      <DraftTabs id={id} />
      <div className="flex items-center justify-end gap-2">
        <Button
          size="sm"
          disabled={busy || !app || !new AppState(app.statuses).isDraft}
          onClick={async () => {
            if (await publish()) router.push('/published');
          }}
        >
          {t('actions.publish')}
        </Button>
      </div>
      <Card className="shrink-0 md:max-h-1/3">
        <CardHeader>
          {app ? <CardTitle>{text?.name ?? app.packageName}</CardTitle> : <Skeleton className="h-5 w-40" />}
          {app ? <CardDescription>{text?.summary}</CardDescription> : <Skeleton className="h-4 w-64" />}
        </CardHeader>
        <CardContent className="whitespace-pre-wrap md:min-h-0 md:overflow-y-auto">
          {app ? text?.description : <Skeleton className="h-16 w-full" />}
        </CardContent>
      </Card>
      <div data-fill-screen className="flex flex-col gap-4 p-px md:min-h-0 md:flex-1 md:overflow-y-auto">
        {!releases && <Skeleton className="h-48 w-full shrink-0" />}
        {app &&
          releases?.map((release) => (
            <Card key={release.id} className="shrink-0">
              <CardHeader>
                <CardTitle>
                  {release.versionName} ({release.versionCode})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    {[
                      [t('app.package'), app.packageName],
                      [t('app.size'), `${release.size.toLocaleString('en-US')} B`],
                      [t('app.sdk'), `${release.minSdkVersion} / ${release.targetSdkVersion}`],
                      [t('app.nativecode'), release.nativecode.join(', ')],
                      [t('app.permissions'), release.permissions.join('\n')],
                      [`${t('app.signer')} SHA-256`, release.signerSha256],
                      ['SHA-256', release.sha256],
                    ].map(([label, value]) => (
                      <TableRow key={label}>
                        <TableCell className="font-medium">{label}</TableCell>
                        <TableCell className="break-all whitespace-pre-wrap">{value}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
      </div>
    </>
  );
}
