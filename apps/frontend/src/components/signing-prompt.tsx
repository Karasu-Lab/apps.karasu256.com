'use client';

import Link from 'next/link';
import { useT } from 'next-i18next/client';
import { Card, CardContent } from '@/components/ui/card';
import { useFingerprints } from '@/providers/resources';

export function SigningPrompt() {
  const { t } = useT('common');
  const { data } = useFingerprints();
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
