'use client';

import { useT } from 'next-i18next/client';
import { useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { readReply } from '@/lib/reply';
import { useIdentityConflicts } from '@/providers/resources';
import { mergeIdentity } from '@/server/actions';

export function IdentityConflictDialog() {
  const { t } = useT('common');
  const { data, busy, mutate } = useIdentityConflicts();
  const [dismissed, setDismissed] = useState(false);
  const conflict = data?.[0];

  const confirm = async () => {
    if (!conflict) return;
    const merged = await mutate(async () => readReply(await mergeIdentity(conflict.id), z.unknown()));
    if (merged) toast.success(t(`identity.${conflict.kind}.done`));
  };

  return (
    <AlertDialog open={conflict !== undefined && !dismissed} onOpenChange={(open) => !busy && setDismissed(!open)}>
      {conflict && (
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t(`identity.${conflict.kind}.title`)}</AlertDialogTitle>
            <AlertDialogDescription>{t(`identity.${conflict.kind}.description`, { email: conflict.email })}</AlertDialogDescription>
          </AlertDialogHeader>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">{t('identity.name')}</dt>
            <dd className="break-all">{conflict.name}</dd>
            <dt className="text-muted-foreground">{t('identity.apps')}</dt>
            <dd>{conflict.apps}</dd>
            <dt className="text-muted-foreground">{t('identity.tokens')}</dt>
            <dd>{conflict.tokens}</dd>
            <dt className="text-muted-foreground">{t('identity.signing')}</dt>
            <dd>{conflict.signing}</dd>
          </dl>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{t('identity.later')}</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={confirm}>
              {t(`identity.${conflict.kind}.action`)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      )}
    </AlertDialog>
  );
}
