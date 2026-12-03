'use client';

import { useEffect } from 'react';
import { useFatalError } from '@/providers/error-dialog';

export function FatalFailure({ code }: { code: number }) {
  const showFatal = useFatalError();

  useEffect(() => {
    showFatal(code);
  }, [code, showFatal]);

  return null;
}
