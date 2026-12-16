'use client';

import { useT } from 'next-i18next/client';
import { type ReactNode, useState } from 'react';
import { BsThreeDots } from 'react-icons/bs';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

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
    <li>
      <ContextMenu>
        <ContextMenuTrigger className="relative flex h-full flex-col items-center gap-1 rounded-lg border p-2 text-center text-sm hover:bg-muted">
          <div className="absolute top-1 right-1">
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
          </div>
          <div className="mt-7 flex size-14 items-center justify-center">{icon}</div>
          <span className="break-all">{label}</span>
          <span className="text-xs text-muted-foreground">{size.toLocaleString('en-US')} B</span>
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
    </li>
  );
}
