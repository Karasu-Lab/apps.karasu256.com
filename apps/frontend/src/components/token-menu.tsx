'use client';

import type { DeployToken } from 'contract';
import { useT } from 'next-i18next/client';
import { useState } from 'react';
import { BsThreeDots } from 'react-icons/bs';
import { ConfirmDelete } from '@/components/confirm-delete';
import { TokenDialog } from '@/components/token-dialog';
import type { TokenInput } from '@/components/token-form';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

type TokenMenuProps = {
  token: DeployToken;
  busy: boolean;
  onUpdate: (input: TokenInput) => Promise<boolean>;
  onRevoke: () => void;
};

export function TokenMenu({ token, busy, onUpdate, onRevoke }: TokenMenuProps) {
  const { t } = useT('common');
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t('menu')} />}>
          <BsThreeDots />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled={busy} onClick={() => setEditing(true)}>
            {t('actions.edit')}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" disabled={busy} onClick={() => setConfirming(true)}>
            {t('actions.revoke')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <TokenDialog open={editing} onOpenChange={setEditing} title={t('actions.edit')} token={token} busy={busy} onSubmit={onUpdate} />
      <ConfirmDelete label={t('actions.revoke')} open={confirming} onOpenChange={setConfirming} onConfirm={onRevoke} />
    </>
  );
}
