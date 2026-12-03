'use client';

import Link from 'next/link';
import { useT } from 'next-i18next/client';
import { useState } from 'react';
import { BsThreeDots } from 'react-icons/bs';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function AppRegistrationMenu({ packageName, busy, onDelete }: { packageName: string; busy: boolean; onDelete: () => void }) {
  const { t } = useT('common');
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t('menu')} />}>
          <BsThreeDots />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem render={<Link href={`/apps/${packageName}/info`} />}>{t('actions.info')}</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" disabled={busy} onClick={() => setConfirming(true)}>
            {t('actions.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDelete open={confirming} onOpenChange={setConfirming} onConfirm={onDelete} />
    </>
  );
}
