'use client';

import { AppState } from 'access';
import { useT } from 'next-i18next/client';
import { DraftAppItem } from '@/components/draft-app-item';
import { AppCard, AppList } from '@/components/app-list';
import { useAppListActions } from '@/hooks/use-apps';

export function DraftApps() {
  const { t } = useT('common');
  const { data, failed, busy, setPublished, remove } = useAppListActions();
  if (failed) return null;
  return (
    <AppList
      apps={data?.filter((app) => new AppState(app.statuses).isListedAsDraft)}
      emptyLabel={t('drafts.empty')}
      renderItem={(app, key) =>
        app ? (
          <DraftAppItem key={key} app={app} busy={busy} onPublish={() => void setPublished(app.id, true)} onDelete={() => void remove(app.id)} />
        ) : (
          <AppCard key={key} app={undefined} actions={null} />
        )
      }
    />
  );
}
