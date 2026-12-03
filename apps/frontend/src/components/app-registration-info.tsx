'use client';

import { useT } from 'next-i18next/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useFingerprint } from '@/providers/resources';

export function AppRegistrationInfo() {
  const { t } = useT('common');
  const { data, failed } = useFingerprint();

  if (failed) return null;
  if (!data) return <Skeleton className="h-32 w-full" />;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{data.packageName}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="flex flex-col gap-2 text-sm">
          {(
            [
              [t('signing.sha1'), data.sha1],
              [t('signing.sha256'), data.sha256],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="font-medium">{label}</dt>
              <dd>
                <code className="break-all">{value}</code>
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
