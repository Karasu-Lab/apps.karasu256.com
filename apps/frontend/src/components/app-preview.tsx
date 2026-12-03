'use client';

import { useRouter } from 'next/navigation';
import { useT } from 'next-i18next/client';
import { LinkButton } from '@/components/link-button';
import { StatusBadges } from '@/components/status-badges';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { useApp } from '@/providers/resources';
import { setVisibility } from '@/server/actions';

export function AppPreview({ id }: { id: string }) {
  const { t, i18n } = useT('common');
  const router = useRouter();
  const { data: app, busy, mutate } = useApp();
  const text = app?.metadata.localized[i18n.language === 'ja' ? 'ja' : 'en-US'] ?? app?.metadata.localized['en-US'];
  const releases = app?.releases.filter((release) => release.uploadedAt !== null && release.deletedAt === null);

  return (
    <>
      <div className="flex items-center justify-end gap-2">
        <LinkButton href={app && `/drafts/${id}/edit`}>{t('actions.edit')}</LinkButton>
        <Button
          size="sm"
          disabled={busy || !app?.statuses.includes('DRAFT')}
          onClick={async () => {
            if ((await mutate(() => setVisibility(id, true))).success) router.push('/published');
          }}
        >
          {t('actions.publish')}
        </Button>
      </div>
      <Card>
        <CardHeader>
          {app ? <CardTitle>{text?.name ?? app.packageName}</CardTitle> : <Skeleton className="h-5 w-40" />}
          {app ? <CardDescription>{text?.summary}</CardDescription> : <Skeleton className="h-4 w-64" />}
          <StatusBadges statuses={app?.statuses} />
        </CardHeader>
        <CardContent className="whitespace-pre-wrap">{app ? text?.description : <Skeleton className="h-16 w-full" />}</CardContent>
      </Card>
      <p className="text-sm text-muted-foreground">{t('app.declared')}</p>
      {!releases && <Skeleton className="h-48 w-full" />}
      {app &&
        releases?.map((release) => (
          <Card key={release.id}>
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
    </>
  );
}
