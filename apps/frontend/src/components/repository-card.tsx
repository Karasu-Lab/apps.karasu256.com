'use client';

import { useT } from 'next-i18next/client';
import { QRCodeSVG } from 'qrcode.react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useRepo } from '@/providers/resources';

export function RepositoryCard() {
  const { t } = useT('common');
  const { data: repo } = useRepo();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('published.repository')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-4">
        {repo ? <QRCodeSVG value={repo.addUrl} size={128} marginSize={2} /> : <Skeleton className="size-32" />}
        <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
          {repo ? (
            <a className="break-all underline" href={repo.addUrl}>
              {repo.address}
            </a>
          ) : (
            <Skeleton className="h-4 w-full" />
          )}
          <span className="text-muted-foreground">{t('published.fingerprint')}</span>
          {repo ? <code className="break-all">{repo.fingerprint}</code> : <Skeleton className="h-4 w-full" />}
        </div>
      </CardContent>
    </Card>
  );
}
