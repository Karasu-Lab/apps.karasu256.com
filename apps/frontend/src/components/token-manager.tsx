'use client';

import { useT } from 'next-i18next/client';
import { useState } from 'react';
import { TokenDialog } from '@/components/token-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CopyButton } from '@/components/ui/copy-button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useTokenActions } from '@/hooks/use-settings';

export function TokenManager() {
  const { t } = useT('common');
  const { busy, secret, create, dismissSecret } = useTokenActions();
  const [creating, setCreating] = useState(false);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t('settings.tokens')}</CardTitle>
          <CardDescription>{t('settings.methodsHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button disabled={busy} onClick={() => setCreating(true)}>
            {t('settings.tokens')}
          </Button>
          <TokenDialog open={creating} onOpenChange={setCreating} title={t('settings.tokens')} busy={busy} onSubmit={create} />
        </CardContent>
      </Card>
      <Dialog open={secret !== undefined} onOpenChange={(open) => !open && dismissSecret()}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('settings.secretTitle')}</DialogTitle>
            <DialogDescription>{t('settings.secretDescription')}</DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <Input className="min-w-0 font-mono" readOnly value={secret ?? ''} aria-label={t('settings.apiKeys')} />
            <CopyButton aria-label={t('actions.copy')} content={secret ?? ''} size="icon" variant="outline" />
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t('actions.close')}</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
