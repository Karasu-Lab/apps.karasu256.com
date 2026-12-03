'use client';

import { AppState } from 'access';
import { useT } from 'next-i18next/client';
import { AppList } from '@/components/app-list';
import { ConfirmDelete } from '@/components/confirm-delete';
import { LinkButton } from '@/components/link-button';
import { Button } from '@/components/ui/button';
import { useAppListActions } from '@/hooks/use-apps';

export function DraftApps() {
  const { t } = useT('common');
  const { data, failed, busy, setPublished, remove } = useAppListActions();
  if (failed) return null;
  return (
    <AppList
      apps={data?.filter((app) => new AppState(app.statuses).isListedAsDraft)}
      emptyLabel={t('drafts.empty')}
      actions={(app) => (
        <>
          <LinkButton href={app && `/drafts/${app.id}/edit`}>{t('actions.edit')}</LinkButton>
          <LinkButton href={app && `/drafts/${app.id}/preview`}>{t('actions.preview')}</LinkButton>
          <Button size="sm" disabled={busy || !app || !new AppState(app.statuses).isDraft} onClick={() => app && void setPublished(app.id, true)}>
            {t('actions.publish')}
          </Button>
          <ConfirmDelete disabled={busy} onConfirm={() => app && void remove(app.id)} />
        </>
      )}
    />
  );
}
