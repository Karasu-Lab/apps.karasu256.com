'use client';

import type { AppSummary } from 'contract';
import type { ReactNode } from 'react';
import { StatusBadges } from '@/components/status-badges';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';

type AppListProps = {
  apps: AppSummary[] | undefined;
  emptyLabel: string;
  actions: (app: AppSummary | undefined) => ReactNode;
};

export function AppList({ apps, emptyLabel, actions }: AppListProps) {
  if (apps?.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{emptyLabel}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  }
  return (apps ?? [undefined]).map((app) => (
    <Card key={app?.id ?? 'loading'}>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          {app ? (
            <>
              <span className="font-medium">{app.metadata.localized['en-US']?.name ?? app.packageName}</span>
              <span className="truncate text-sm text-muted-foreground">{app.packageName}</span>
            </>
          ) : (
            <>
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-48" />
            </>
          )}
          <StatusBadges statuses={app?.statuses} />
        </div>
        <div className="flex items-center gap-2">{actions(app)}</div>
      </CardContent>
    </Card>
  ));
}
