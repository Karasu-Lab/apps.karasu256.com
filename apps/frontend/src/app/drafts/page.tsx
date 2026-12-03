'use client';

import Link from 'next/link';
import { useT } from 'next-i18next/client';
import { AppList, SigningPrompt } from '@/components/app-list';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Button, buttonVariants } from '@/components/ui/button';
import { useAction, useApi } from '@/lib/api';

export default function DraftsPage() {
  const { t } = useT('common');
  const api = useApi();
  const run = useAction();

  return (
    <>
      <SigningPrompt />
      <AppList
        emptyLabel={t('drafts.empty')}
        filter={(app) => app.statuses.includes('DRAFT')}
        actions={(app, reload) => (
          <>
            <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} href={`/drafts/${app.id}/edit`}>
              {t('actions.edit')}
            </Link>
            <Link className={buttonVariants({ variant: 'outline', size: 'sm' })} href={`/drafts/${app.id}/preview`}>
              {t('actions.preview')}
            </Link>
            <Button
              size="sm"
              onClick={async () => {
                await run(() => api(`/api/apps/${app.id}/publish`, { method: 'POST' }));
                await reload();
              }}
            >
              {t('actions.publish')}
            </Button>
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
