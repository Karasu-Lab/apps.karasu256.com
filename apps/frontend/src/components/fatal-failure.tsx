'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId } from 'react';
import type { Reply } from '@/lib/reply';
import { useFatalError } from '@/providers/error-dialog';

export function FatalFailure({ reply }: { reply: Reply }) {
  const id = useId();
  const router = useRouter();
  const showFatal = useFatalError();

  useEffect(() => {
    showFatal({ id, reply, retry: () => router.refresh() });
  }, [id, reply, router, showFatal]);

  return null;
}
