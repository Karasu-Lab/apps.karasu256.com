'use client';

import { useT } from 'next-i18next/client';
import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useErrorMessage } from '@/hooks/use-error-message';

const FatalContext = createContext<((code: number) => void) | null>(null);

export function ErrorDialogProvider({ children }: { children: ReactNode }) {
  const { t } = useT('common');
  const describe = useErrorMessage();
  const [code, setCode] = useState<number>();
  const show = useCallback((next: number) => setCode((current) => current ?? next), []);

  return (
    <FatalContext.Provider value={show}>
      {children}
      <AlertDialog open={code !== undefined} onOpenChange={(open) => !open && setCode(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('errors.title')}</AlertDialogTitle>
            <AlertDialogDescription>{code !== undefined && describe(code)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('actions.close')}</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </FatalContext.Provider>
  );
}

export function useFatalError() {
  const show = useContext(FatalContext);
  if (!show) throw new Error('The error dialog provider is missing');
  return show;
}
