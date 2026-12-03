'use client';

import type { ReactNode } from 'react';
import { SettingsMenu } from '@/components/settings-menu';
import { useMobile } from '@/hooks/use-mobile';

export function SettingsLayout({ children }: { children: ReactNode }) {
  const mobile = useMobile();

  return (
    <div className="flex items-start gap-6">
      {!mobile && <SettingsMenu className="flex w-2/5 shrink-0 flex-col gap-1" />}
      <div className="flex min-w-0 flex-1 flex-col gap-4">{children}</div>
    </div>
  );
}
