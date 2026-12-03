'use client';

import { AppStatus } from 'access';
import { useT } from 'next-i18next/client';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

export function StatusBadges({ statuses }: { statuses: AppStatus[] | undefined }) {
  const { t } = useT('common');
  if (!statuses) return <Skeleton className="h-5 w-16" />;
  return (
    <span className="flex gap-1">
      {statuses.map((status) => (
        <Badge key={status} variant={status === AppStatus.PUBLISHED ? 'default' : 'secondary'}>
          {t(`status.${status}`)}
        </Badge>
      ))}
    </span>
  );
}
