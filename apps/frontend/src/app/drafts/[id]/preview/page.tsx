'use client';

import { appDetailSchema } from 'contract';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useT } from 'next-i18next/client';
import { StatusBadges } from '@/components/app-list';
import { ErrorMessage } from '@/components/error-message';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { useAction, useApi, useQuery } from '@/lib/api';

export default function PreviewPage() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useT('common');
  const router = useRouter();
  const api = useApi();
  const run = useAction();
  const { data: app, error } = useQuery(`/api/apps/${id}`, appDetailSchema);

  if (error) return <ErrorMessage error={error} />;
  if (!app) return <Skeleton className="h-40 w-full" />;

  const text = app.metadata.localized[i18n.language === 'ja' ? 'ja' : 'en-US'] ?? app.metadata.localized['en-US'];
  const releases = app.releases.filter((release) => release.uploadedAt !== null && release.deletedAt === null);

  return (
    <>
      <div className="flex items-center justify-end gap-2">
        <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} href={`/drafts/${id}/edit`}>
          {t('actions.edit')}
        </Link>
        <Button
          size="sm"
          disabled={!app.statuses.includes('DRAFT')}
          onClick={async () => {
            if (await run(() => api(`/api/apps/${id}/publish`, { method: 'POST' }))) router.push('/published');
          }}
        >
          {t('actions.publish')}
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{text?.name ?? app.packageName}</CardTitle>
          <CardDescription>{text?.summary}</CardDescription>
          <StatusBadges statuses={app.statuses} />
        </CardHeader>
        <CardContent className="whitespace-pre-wrap">{text?.description}</CardContent>
      </Card>
      <p className="text-sm text-muted-foreground">{t('app.declared')}</p>
      {releases.map((release) => (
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
                  [t('app.size'), `${release.size.toLocaleString()} B`],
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
