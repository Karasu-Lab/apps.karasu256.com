'use client';

import type { DeployToken } from 'contract';
import { TokenForm, type TokenInput } from '@/components/token-form';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type TokenDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  token?: DeployToken;
  busy: boolean;
  onSubmit: (input: TokenInput) => Promise<boolean>;
};

export function TokenDialog({ open, onOpenChange, title, token, busy, onSubmit }: TokenDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <TokenForm token={token} busy={busy} onSubmit={async (input) => (await onSubmit(input)) && onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
