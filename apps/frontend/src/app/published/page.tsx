'use client';

import { repoInfoSchema } from 'contract';
import Link from 'next/link';
import { useT } from 'next-i18next/client';
import { QRCodeSVG } from 'qrcode.react';
import { AppList, SigningPrompt } from '@/components/app-list';
import { ConfirmDelete } from '@/components/confirm-delete';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useAction, useApi, useQuery } from '@/lib/api';

export default function PublishedPage() {
  const { t } = useT('common');
  const api = useApi();
  const run = useAction();
  const { data: repo } = useQuery('/api/repo', repoInfoSchema);

  return (
    <>
      <SigningPrompt />
      {repo && (
        <Card>
          <CardHeader>
            <CardTitle>{t('published.repository')}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-4">
            <QRCodeSVG value={repo.addUrl} size={128} marginSize={2} />
            <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
              <a className="break-all underline" href={repo.addUrl}>
                {repo.address}
              </a>
              <span className="text-muted-foreground">{t('published.fingerprint')}</span>
              <code className="break-all">{repo.fingerprint}</code>
            </div>
          </CardContent>
        </Card>
      )}
      <AppList
        emptyLabel={t('published.empty')}
        filter={(app) => app.statuses.includes('PUBLISHED') || app.statuses.join() === 'PRIVATE'}
        actions={(app, reload) => (
          <>
            <Label>
              <Switch
                checked={app.statuses.includes('PUBLISHED')}
                onCheckedChange={async (checked) => {
                  await run(() => api(`/api/apps/${app.id}/${checked ? 'publish' : 'unpublish'}`, { method: 'POST' }));
                  await reload();
                }}
              />
              {t('app.visibility')}
            </Label>
            <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} href={`/drafts/${app.id}/edit`}>
              {t('actions.edit')}
            </Link>
            <ConfirmDelete
              onConfirm={async () => {
                await run(() => api(`/api/apps/${app.id}`, { method: 'DELETE' }));
                await reload();
              }}
            />
          </>
        )}
      />
    </>
  );
}
