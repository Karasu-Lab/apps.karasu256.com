'use client';

import type { Fingerprint } from 'contract';
import { useT } from 'next-i18next/client';
import { type FormEvent, useState } from 'react';
import { BsThreeDots } from 'react-icons/bs';
import { ConfirmDelete } from '@/components/confirm-delete';
import { SigningForm } from '@/components/signing-form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

type FingerprintMenuProps = {
  packageName: string;
  fingerprint: Fingerprint;
  busy: boolean;
  onUpdate: (event: FormEvent<HTMLFormElement>) => Promise<boolean>;
  onDelete: () => void;
};

export function FingerprintMenu({ packageName, fingerprint, busy, onUpdate, onDelete }: FingerprintMenuProps) {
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
            {t('actions.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('actions.edit')}</DialogTitle>
          </DialogHeader>
          <SigningForm
            busy={busy}
            packageName={packageName}
            fingerprint={fingerprint}
            onSubmit={async (event) => (await onUpdate(event)) && setEditing(false)}
          />
        </DialogContent>
      </Dialog>
      <ConfirmDelete open={confirming} onOpenChange={setConfirming} onConfirm={onDelete} />
    </>
  );
}
