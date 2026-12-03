'use client';

import { useT } from 'next-i18next/client';
import { AppList } from '@/components/app-list';
import { ConfirmDelete } from '@/components/confirm-delete';
import { LinkButton } from '@/components/link-button';
import { Button } from '@/components/ui/button';
import { useApps } from '@/providers/resources';
import { deleteApp, setVisibility } from '@/server/actions';

export function DraftApps() {
  const { t } = useT('common');
  const { data, busy, mutate } = useApps();
  return (
    <AppList
      apps={data?.filter((app) => app.statuses.includes('DRAFT'))}
      emptyLabel={t('drafts.empty')}
      actions={(app) => (
        <>
          <LinkButton href={app && `/drafts/${app.id}/edit`}>{t('actions.edit')}</LinkButton>
          <LinkButton href={app && `/drafts/${app.id}/preview`}>{t('actions.preview')}</LinkButton>
          <Button size="sm" disabled={busy} onClick={() => app && void mutate(() => setVisibility(app.id, true))}>
            {t('actions.publish')}
          </Button>
          <ConfirmDelete disabled={busy} onConfirm={() => app && void mutate(() => deleteApp(app.id))} />
        </>
      )}
    />
  );
}
