'use client';

import { useT } from 'next-i18next/client';
import { AppList } from '@/components/app-list';
import { ConfirmDelete } from '@/components/confirm-delete';
import { LinkButton } from '@/components/link-button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useApps } from '@/providers/resources';
import { deleteApp, setVisibility } from '@/server/actions';

export function PublishedApps() {
  const { t } = useT('common');
  const { data, busy, mutate } = useApps();
  return (
    <AppList
      apps={data?.filter((app) => app.statuses.includes('PUBLISHED') || app.statuses.join() === 'PRIVATE')}
      emptyLabel={t('published.empty')}
      actions={(app) => (
        <>
          <Label>
            <Switch
              disabled={busy}
              checked={app?.statuses.includes('PUBLISHED') ?? false}
              onCheckedChange={(checked) => app && void mutate(() => setVisibility(app.id, checked))}
            />
            {t('app.visibility')}
          </Label>
          <LinkButton href={app && `/drafts/${app.id}/edit`}>{t('actions.edit')}</LinkButton>
          <ConfirmDelete disabled={busy} onConfirm={() => app && void mutate(() => deleteApp(app.id))} />
        </>
      )}
    />
  );
}
