'use client';

import { AppState } from 'access';
import { useT } from 'next-i18next/client';
import { AppCard, AppList } from '@/components/app-list';
import { ConfirmDelete } from '@/components/confirm-delete';
import { LinkButton } from '@/components/link-button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useAppListActions } from '@/hooks/use-apps';

export function PublishedApps() {
  const { t } = useT('common');
  const { data, failed, busy, setPublished, remove } = useAppListActions();
  if (failed) return null;
  return (
    <AppList
      apps={data?.filter((app) => new AppState(app.statuses).isListedAsPublished)}
      emptyLabel={t('published.empty')}
      renderItem={(app, key) => (
        <AppCard
          key={key}
          app={app}
          actions={
            <>
              <Label>
                <Switch
                  disabled={busy}
                  checked={app !== undefined && new AppState(app.statuses).isPublished}
                  onCheckedChange={(checked) => app && void setPublished(app.id, checked)}
                />
                {t('app.visibility')}
              </Label>
              <LinkButton href={app && `/drafts/${app.id}/edit`}>{t('actions.edit')}</LinkButton>
              <ConfirmDelete disabled={busy} onConfirm={() => app && void remove(app.id)} />
            </>
          }
        />
      )}
    />
  );
}
