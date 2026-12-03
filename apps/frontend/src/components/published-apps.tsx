'use client';

import { AppState } from 'access';
import { useT } from 'next-i18next/client';
import { AppCard, AppList } from '@/components/app-list';
import { PublishedAppItem } from '@/components/published-app-item';
import { useAppListActions } from '@/hooks/use-apps';

export function PublishedApps({ readOnly }: { readOnly: boolean }) {
  const { t } = useT('common');
  const { data, failed, busy, setPublished, remove } = useAppListActions();
  if (failed) return null;
  return (
    <AppList
      apps={data?.filter((app) => new AppState(app.statuses).isListedAsPublished)}
      emptyLabel={t('published.empty')}
      renderItem={(app, key) =>
        app && !readOnly ? (
          <PublishedAppItem
            key={key}
            app={app}
            busy={busy}
            onVisibilityChange={(published) => void setPublished(app.id, published)}
            onDelete={() => void remove(app.id)}
          />
        ) : (
          <AppCard key={key} className="relative" app={app} href={app && `/published/${app.packageName}`} actions={null} />
        )
      }
    />
  );
}
