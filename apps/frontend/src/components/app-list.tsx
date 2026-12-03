'use client';

import type { AppSummary } from 'contract';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { StatusBadges } from '@/components/status-badges';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';

type AppCardProps = Omit<ComponentProps<typeof Card>, 'children'> & {
  app: AppSummary | undefined;
  href?: string;
  actions: ReactNode;
};

export function AppCard({ app, href, actions, ...props }: AppCardProps) {
  const name = app && (app.metadata.localized['en-US']?.name ?? app.packageName);

  return (
    <Card {...props}>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          {app ? (
            <>
              {href ? (
                <Link className="font-medium after:absolute after:inset-0" href={href}>
                  {name}
                </Link>
              ) : (
                <span className="font-medium">{name}</span>
              )}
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
        <div className="relative flex items-center gap-2">{actions}</div>
      </CardContent>
    </Card>
  );
}

type AppListProps = {
  apps: AppSummary[] | undefined;
  emptyLabel: string;
  renderItem: (app: AppSummary | undefined, key: string) => ReactNode;
};

export function AppList({ apps, emptyLabel, renderItem }: AppListProps) {
  if (apps?.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{emptyLabel}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  }
  return (apps ?? [undefined]).map((app) => renderItem(app, app?.id ?? 'loading'));
}
