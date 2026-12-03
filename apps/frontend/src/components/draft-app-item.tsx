'use client';

import { AppState } from 'access';
import type { AppSummary } from 'contract';
import Link from 'next/link';
import { useT } from 'next-i18next/client';
import { useState } from 'react';
import { BsThreeDots } from 'react-icons/bs';
import { AppCard } from '@/components/app-list';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

type DraftAppItemProps = { app: AppSummary; busy: boolean; onPublish: () => void; onDelete: () => void };

export function DraftAppItem({ app, busy, onPublish, onDelete }: DraftAppItemProps) {
  const { t } = useT('common');
  const [confirming, setConfirming] = useState(false);
  const editHref = `/drafts/${app.id}/edit`;
  const previewHref = `/drafts/${app.id}/preview`;

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t('menu')} />}>
        <BsThreeDots />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem render={<Link href={editHref} />}>{t('actions.edit')}</DropdownMenuItem>
        <DropdownMenuItem render={<Link href={previewHref} />}>{t('actions.preview')}</DropdownMenuItem>
        <DropdownMenuItem disabled={busy || !new AppState(app.statuses).isDraft} onClick={onPublish}>
          {t('actions.publish')}
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" disabled={busy} onClick={() => setConfirming(true)}>
          {t('actions.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger render={<AppCard className="relative hover:bg-muted" app={app} href={editHref} actions={menu} />} />
        <ContextMenuContent>
          <ContextMenuItem render={<Link href={previewHref} />}>{t('actions.preview')}</ContextMenuItem>
          <ContextMenuItem variant="destructive" disabled={busy} onClick={() => setConfirming(true)}>
            {t('actions.delete')}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <ConfirmDelete open={confirming} onOpenChange={setConfirming} onConfirm={onDelete} />
    </>
  );
}
