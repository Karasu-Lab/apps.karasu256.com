'use client';

import { AppState } from 'access';
import type { AppSummary } from 'contract';
import Link from 'next/link';
import { useT } from 'next-i18next/client';
import { useState } from 'react';
import { BsLockFill, BsThreeDots, BsUnlockFill } from 'react-icons/bs';
import { AppCard } from '@/components/app-list';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { ContextMenu, ContextMenuCheckboxItem, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

type PublishedAppItemProps = { app: AppSummary; busy: boolean; onVisibilityChange: (published: boolean) => void; onDelete: () => void };

export function PublishedAppItem({ app, busy, onVisibilityChange, onDelete }: PublishedAppItemProps) {
  const { t } = useT('common');
  const [confirming, setConfirming] = useState(false);
  const editHref = `/drafts/${app.id}/edit`;
  const published = new AppState(app.statuses).isPublished;

  const actions = (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('app.visibility')}
        aria-pressed={published}
        disabled={busy}
        onClick={() => onVisibilityChange(!published)}
      >
        {published ? <BsUnlockFill /> : <BsLockFill />}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t('menu')} />}>
          <BsThreeDots />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem render={<Link href={editHref} />}>{t('actions.edit')}</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" disabled={busy} onClick={() => setConfirming(true)}>
            {t('actions.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger
          render={
            <AppCard className="relative hover:bg-muted" app={app} href={published ? `/published/${app.packageName}` : undefined} actions={actions} />
          }
        />
        <ContextMenuContent>
          <ContextMenuCheckboxItem disabled={busy} checked={published} onCheckedChange={onVisibilityChange}>
            {t('app.visibility')}
          </ContextMenuCheckboxItem>
          <ContextMenuItem variant="destructive" disabled={busy} onClick={() => setConfirming(true)}>
            {t('actions.delete')}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <ConfirmDelete open={confirming} onOpenChange={setConfirming} onConfirm={onDelete} />
    </>
  );
}
