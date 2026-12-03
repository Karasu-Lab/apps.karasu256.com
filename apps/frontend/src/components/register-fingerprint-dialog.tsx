'use client';

import { useT } from 'next-i18next/client';
import { type FormEvent, useState } from 'react';
import { SigningForm } from '@/components/signing-form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

type RegisterFingerprintDialogProps = {
  packageName: string;
  busy: boolean;
  register: (event: FormEvent<HTMLFormElement>) => Promise<boolean>;
};

export function RegisterFingerprintDialog({ packageName, busy, register }: RegisterFingerprintDialogProps) {
  const { t } = useT('common');
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>{t('registeredApps.register')}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('registeredApps.register')}</DialogTitle>
          <DialogDescription>{t('signing.description')}</DialogDescription>
        </DialogHeader>
        <SigningForm busy={busy} packageName={packageName} onSubmit={async (event) => (await register(event)) && setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
