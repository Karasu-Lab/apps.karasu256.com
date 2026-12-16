'use client';

import { useT } from 'next-i18next/client';
import { type ReactNode, useState } from 'react';
import { BsThreeDots } from 'react-icons/bs';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';

type AppFileItemProps = {
  icon: ReactNode;
  label: string;
  size: number;
  busy: boolean;
  onDownload: () => void;
  onDelete: () => void;
};

export function AppFileItem({ icon, label, size, busy, onDownload, onDelete }: AppFileItemProps) {
  const { t } = useT('common');
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger render={<Item variant="outline" role="listitem" className="flex-nowrap hover:bg-muted" title={label} />}>
          <ItemMedia>{icon}</ItemMedia>
          <ItemContent className="min-w-0">
            <ItemTitle>{label}</ItemTitle>
            <ItemDescription>{size.toLocaleString('en-US')} B</ItemDescription>
          </ItemContent>
          <ItemActions>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t('menu')} />}>
                <BsThreeDots />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem disabled={busy} onClick={onDownload}>
                  {t('actions.download')}
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" disabled={busy} onClick={() => setConfirming(true)}>
                  {t('actions.delete')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </ItemActions>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem disabled={busy} onClick={onDownload}>
            {t('actions.download')}
          </ContextMenuItem>
          <ContextMenuItem variant="destructive" disabled={busy} onClick={() => setConfirming(true)}>
            {t('actions.delete')}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <ConfirmDelete open={confirming} onOpenChange={setConfirming} onConfirm={onDelete} />
    </>
  );
}
