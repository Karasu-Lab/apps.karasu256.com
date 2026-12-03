'use client';

import { useT } from 'next-i18next/client';
import { useState } from 'react';
import { TokenDialog } from '@/components/token-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('settings.secretTitle')}</DialogTitle>
            <DialogDescription>{t('settings.secretDescription')}</DialogDescription>
          </DialogHeader>
          <code className="break-all select-all">{secret}</code>
        </DialogContent>
      </Dialog>
    </>
  );
}
