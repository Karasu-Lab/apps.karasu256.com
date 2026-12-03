'use client';

import { type AppSummary, appSummarySchema, fingerprintSchema } from 'contract';
import Link from 'next/link';
import { useT } from 'next-i18next/client';
import type { ReactNode } from 'react';
import { z } from 'zod';
import { ErrorMessage } from '@/components/error-message';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery } from '@/lib/api';

export function SigningPrompt() {
  const { t } = useT('common');
  const { data } = useQuery('/api/signing', z.array(fingerprintSchema));
  if (data?.length !== 0) return null;
  return (
    <Card>
      <CardContent>
        <Link className="underline" href="/settings/signing">
          {t('signing.required')}
        </Link>
      </CardContent>
    </Card>
  );
}

export function StatusBadges({ statuses }: { statuses: AppSummary['statuses'] }) {
  const { t } = useT('common');
  return (
    <span className="flex gap-1">
      {statuses.map((status) => (
        <Badge key={status} variant={status === 'PUBLISHED' ? 'default' : 'secondary'}>
          {t(`status.${status}`)}
        </Badge>
      ))}
    </span>
  );
}

export function AppList({
  filter,
  emptyLabel,
  actions,
}: {
  filter: (app: AppSummary) => boolean;
  emptyLabel: string;
  actions: (app: AppSummary, reload: () => Promise<void>) => ReactNode;
}) {
  const { data, error, reload } = useQuery('/api/apps', z.array(appSummarySchema));
  if (error) return <ErrorMessage error={error} />;
  if (!data) return <Skeleton className="h-20 w-full" />;
  const apps = data.filter(filter);
  if (apps.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{emptyLabel}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  }
  return apps.map((app) => (
    <Card key={app.id}>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-medium">{app.metadata.localized['en-US']?.name ?? app.packageName}</span>
          <span className="truncate text-sm text-muted-foreground">{app.packageName}</span>
          <StatusBadges statuses={app.statuses} />
        </div>
        <div className="flex items-center gap-2">{actions(app, reload)}</div>
      </CardContent>
    </Card>
  ));
}
