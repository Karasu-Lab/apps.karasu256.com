import type { ReactNode } from 'react';
import { RequireSession } from '@/components/require-session';
import { SettingsLayout } from '@/components/settings-layout';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <RequireSession>
      <SettingsLayout>{children}</SettingsLayout>
    </RequireSession>
  );
}
