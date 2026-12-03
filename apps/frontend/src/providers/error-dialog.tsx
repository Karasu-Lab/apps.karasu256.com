'use client';

import { useT } from 'next-i18next/client';
import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useErrorMessage } from '@/hooks/use-error-message';
import type { Reply } from '@/lib/reply';

type Fatal = { id: string; reply: Reply; retry: () => void };

const FatalContext = createContext<((fatal: Fatal) => void) | null>(null);

export function ErrorDialogProvider({ children }: { children: ReactNode }) {
  const { t } = useT('common');
  const describe = useErrorMessage();
  const [failures, setFailures] = useState<Fatal[]>([]);
  const show = useCallback((fatal: Fatal) => setFailures((current) => [...current.filter((item) => item.id !== fatal.id), fatal]), []);
  const shown = failures[0] && describe(failures[0].reply);

  return (
    <FatalContext.Provider value={show}>
      {children}
      <AlertDialog open={failures.length > 0}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('errors.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {shown?.message}
              {shown?.reference && <span className="block break-all">{shown.reference}</span>}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => {
                setFailures([]);
                for (const failure of failures) failure.retry();
              }}
            >
              {t('errors.retry')}
            </AlertDialogAction>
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
