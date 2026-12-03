'use client';

import { downloadSchema } from 'contract';
import { useT } from 'next-i18next/client';
import { BsAndroid2 } from 'react-icons/bs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { readReply } from '@/lib/reply';
import { usePublicApp } from '@/providers/resources';

export function PublicAppDetail({ apiUrl }: { apiUrl: string }) {
  const { t, i18n } = useT('common');
  const { data: app, failed, busy, mutate } = usePublicApp();

  if (failed) return null;
  if (!app) return <Skeleton className="h-48 w-full" />;

  const text = app.metadata.localized[i18n.language === 'ja' ? 'ja' : 'en-US'] ?? app.metadata.localized['en-US'];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          {app.iconUrl ? (
            <img className="size-16 shrink-0 rounded-lg object-cover" src={app.iconUrl} alt="" />
          ) : (
            <BsAndroid2 className="size-16 shrink-0 text-muted-foreground" />
          )}
          <div className="min-w-0">
            <CardTitle>{text?.name ?? app.packageName}</CardTitle>
            <CardDescription className="break-all">{app.packageName}</CardDescription>
            <CardDescription>
              {t('app.version')} {app.versionName} ({app.versionCode}) · {(app.size / 1024 / 1024).toFixed(1)} MB
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Button
          disabled={busy}
          onClick={() =>
            void mutate(async () => {
              const response = await fetch(`${apiUrl}/api/published/${encodeURIComponent(app.packageName)}/download`);
              window.location.assign(readReply({ status: response.status, body: await response.json() }, downloadSchema).url);
            })
          }
        >
          {t('actions.download')}
        </Button>
        {text?.summary && <p className="font-medium">{text.summary}</p>}
        {text?.description && <p className="whitespace-pre-wrap">{text.description}</p>}
        <code className="break-all text-xs text-muted-foreground">SHA-256: {app.sha256}</code>
      </CardContent>
    </Card>
  );
}
